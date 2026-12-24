/* ====== routes/tournaments.js — mode « Tournois » ======
 * Branchement : dans routes/auth.js, juste avant `module.exports = router;` ajoute :
 *     require("./tournaments")(router);
 * (à côté de require("./account")(router); et require("./support")(router);)
 *
 * Routes (toutes sous /api/auth/trn, connexion requise) :
 *   GET  /trn/list?q=             liste des tournois (recherche par nom, code ou hôte)
 *   POST /trn/create              { name, mode, prep:10|30, max, bots, banned[], rewards:{p1,p2,p3:{boxes,coins}}, plus }
 *   POST /trn/join                { code } ou { id }                      (phase de préparation)
 *   POST /trn/leave               { id }                                  (phase de préparation)
 *   GET  /trn/:id                 détail + classement
 *   POST /trn/:id/report          { kills, rank, equip:[...] }            (phase d'attaque, après chaque combat)
 *   POST /trn/:id/finish          { paid:{p1,p2,p3} }  (hôte, phase finale) valide le tournoi et distribue
 *   POST /trn/:id/cancel          (hôte, phase de préparation)
 *   GET  /trn/:id/stats           stats globales + stats de chaque joueur
 *   GET  /trn/rewards/mine        récompenses à récupérer
 *   POST /trn/rewards/:id/claim
 *
 * Phases : préparation (10 ou 30 min, choisi par l'hôte) → attaque (1 h, les kills font le classement)
 *          → finale (classement affiché, l'hôte clique sur OK pour valider et distribuer les récompenses).
 */
const crypto = require("crypto");
const pool = require("../db");

const ATTACK_MS = 60 * 60 * 1000;
const MODES = ["random", "frappe", "couronne", "maxitrone"];
const EQUIP = ["ice", "fog", "heal", "cow", "bolt", "mortar", "dancing", "nightark", "bluwer", "animo", "archi", "conceric", "invisible"];
const BOT_NAMES = ["Zeus", "Kiko", "Vega", "Orion", "Lynx", "Nova", "Rocky", "Titan", "Jade", "Blitz", "Maya", "Draco", "Sparky", "Flash", "Rex", "Luna", "Hugo", "Axel", "Mira", "Bolt"];

function clean(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max); }
function int(v, lo, hi, d) { v = parseInt(v, 10); if (isNaN(v)) v = d; return Math.max(lo, Math.min(hi, v)); }

let schemaP = null;
function ensureSchema() {
  if (schemaP) return schemaP;
  schemaP = (async () => {
    const t = await pool.query(`SELECT data_type FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'id' LIMIT 1`);
    const idType = { integer: "INTEGER", bigint: "BIGINT", smallint: "SMALLINT", uuid: "UUID" }[t.rows[0] ? t.rows[0].data_type : "integer"] || "TEXT";
    await pool.query(`CREATE TABLE IF NOT EXISTS trn_tournaments (
      id SERIAL PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, host_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      host_name TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'frappe', max_players INTEGER NOT NULL DEFAULT 20, bots INTEGER NOT NULL DEFAULT 0,
      banned JSONB NOT NULL DEFAULT '[]', rewards JSONB NOT NULL DEFAULT '{}', give_plus BOOLEAN NOT NULL DEFAULT false, seed INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), prep_ends_at TIMESTAMPTZ NOT NULL, attack_ends_at TIMESTAMPTZ NOT NULL,
      done BOOLEAN NOT NULL DEFAULT false, finished_at TIMESTAMPTZ, final_board JSONB)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS trn_players (
      tournament_id INTEGER NOT NULL REFERENCES trn_tournaments(id) ON DELETE CASCADE, user_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      username TEXT NOT NULL, kills INTEGER NOT NULL DEFAULT 0, matches INTEGER NOT NULL DEFAULT 0, best_rank INTEGER, equip JSONB NOT NULL DEFAULT '{}',
      last_report TIMESTAMPTZ, joined_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (tournament_id, user_id))`);
    await pool.query(`CREATE TABLE IF NOT EXISTS trn_rewards (
      id SERIAL PRIMARY KEY, tournament_id INTEGER NOT NULL REFERENCES trn_tournaments(id) ON DELETE CASCADE, user_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      place INTEGER NOT NULL, boxes INTEGER NOT NULL DEFAULT 0, coins INTEGER NOT NULL DEFAULT 0, plus BOOLEAN NOT NULL DEFAULT false, claimed BOOLEAN NOT NULL DEFAULT false,
      UNIQUE (tournament_id, user_id))`);
    await pool.query(`CREATE TABLE IF NOT EXISTS plus_grants (
      user_id ${idType} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, until TIMESTAMPTZ NOT NULL,
      granted_by TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  })().catch((e) => { schemaP = null; throw e; });
  return schemaP;
}

function phaseOf(t, now) {
  now = now || Date.now();
  if (t.done) return "done";
  if (now < new Date(t.prep_ends_at).getTime()) return "prep";
  if (now < new Date(t.attack_ends_at).getTime()) return "attack";
  return "final";
}
/* score des bots : déterministe (graine du tournoi + numéro du bot + minute écoulée), donc identique pour tout le monde */
function hash(n) { let x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function botBoard(t, now) {
  const out = [], elapsed = Math.max(0, Math.min(now, new Date(t.attack_ends_at).getTime()) - new Date(t.prep_ends_at).getTime()) / 60000;
  for (let i = 0; i < t.bots; i++) {
    const rate = 0.12 + hash(t.seed * 31 + i * 7) * 0.62;           // kills / minute
    const wob = 0.85 + 0.3 * hash(t.seed + i * 13 + Math.floor(elapsed));
    const kills = Math.floor(rate * elapsed * wob);
    out.push({ bot: true, username: "🤖 " + BOT_NAMES[(i + t.seed) % BOT_NAMES.length] + (i >= BOT_NAMES.length ? " " + (Math.floor(i / BOT_NAMES.length) + 1) : ""), kills, matches: Math.floor(elapsed / 3), avg: elapsed > 0 ? +(kills / Math.max(1, Math.floor(elapsed / 3))).toFixed(1) : 0 });
  }
  return out;
}
function genCode() { return crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase(); }

module.exports = function (router) {
  const wrap = (fn) => async (req, res) => {
    try { await ensureSchema(); await fn(req, res); }
    catch (e) { console.error("tournaments:", e.message); if (!res.headersSent) res.status(500).json({ error: "Erreur serveur." }); }
  };
  async function me(req, res, next) {
    const id = req.session && req.session.userId;
    if (!id) return res.status(401).json({ error: "Connexion requise." });
    try {
      await ensureSchema();
      const r = await pool.query("SELECT id, username FROM users WHERE id = $1", [id]);
      if (!r.rows[0]) return res.status(401).json({ error: "Connexion requise." });
      req.me = r.rows[0]; next();
    } catch (e) { res.status(500).json({ error: "Erreur serveur." }); }
  }
  const lim = new Map();
  function tooFast(key, n, ms) { const now = Date.now(), l = (lim.get(key) || []).filter((x) => now - x < ms); if (l.length >= n) { lim.set(key, l); return true; } l.push(now); lim.set(key, l); return false; }

  async function summary(t, uid) {
    const pc = await pool.query("SELECT COUNT(*)::int AS n FROM trn_players WHERE tournament_id = $1", [t.id]);
    const mine = uid ? await pool.query("SELECT 1 FROM trn_players WHERE tournament_id = $1 AND user_id = $2", [t.id, uid]) : { rows: [] };
    const now = Date.now(), ph = phaseOf(t, now);
    return {
      id: t.id, code: t.code, name: t.name, host: t.host_name, mode: t.mode, phase: ph, players: pc.rows[0].n + t.bots, real: pc.rows[0].n, bots: t.bots, max: t.max_players,
      banned: t.banned, rewards: t.rewards, plus: t.give_plus, joined: mine.rows.length > 0, isHost: String(t.host_id) === String(uid),
      prepEndsAt: t.prep_ends_at, attackEndsAt: t.attack_ends_at, createdAt: t.created_at, now: new Date(now).toISOString()
    };
  }
  async function board(t) {
    const r = await pool.query("SELECT user_id, username, kills, matches, best_rank, equip FROM trn_players WHERE tournament_id = $1", [t.id]);
    const real = r.rows.map((p) => ({ uid: p.user_id, username: p.username, kills: p.kills, matches: p.matches, bestRank: p.best_rank, avg: p.matches ? +(p.kills / p.matches).toFixed(1) : 0, equip: p.equip }));
    let all;
    if (t.done && t.final_board) all = t.final_board; else all = real.concat(botBoard(t, Date.now()));
    all.sort((a, b) => b.kills - a.kills || (a.matches || 0) - (b.matches || 0) || String(a.username).localeCompare(String(b.username)));
    all.forEach((p, i) => { p.rank = i + 1; });
    return all;
  }

  router.get("/trn/list", me, wrap(async (req, res) => {
    const q = clean(req.query.q, 40).toLowerCase();
    const r = await pool.query(`SELECT * FROM trn_tournaments WHERE (done = false OR finished_at > now() - interval '24 hours') ORDER BY created_at DESC LIMIT 120`);
    let list = [];
    for (const t of r.rows) {
      if (q && !(t.name.toLowerCase().includes(q) || t.code.toLowerCase() === q || t.host_name.toLowerCase().includes(q))) continue;
      list.push(await summary(t, req.me.id));
    }
    res.json({ tournaments: list });
  }));

  router.post("/trn/create", me, wrap(async (req, res) => {
    if (tooFast("c" + req.me.id, 3, 3600 * 1000)) return res.status(429).json({ error: "Trop de tournois créés. Réessaie plus tard." });
    const b = req.body || {};
    const name = clean(b.name, 32); if (name.length < 3) return res.status(400).json({ error: "Donne un nom d'au moins 3 caractères." });
    const mode = MODES.includes(b.mode) ? b.mode : "frappe";
    const prep = Number(b.prep) === 30 ? 30 : 10;
    const max = int(b.max, 2, 100, 20), bots = int(b.bots, 0, max - 1, 0);
    const banned = Array.isArray(b.banned) ? [...new Set(b.banned.filter((x) => EQUIP.includes(x)))] : [];
    const rw = (x) => ({ boxes: int(x && x.boxes, 0, 50, 0), coins: int(x && x.coins, 0, 100000, 0) });
    const rewards = { p1: rw(b.rewards && b.rewards.p1), p2: rw(b.rewards && b.rewards.p2), p3: rw(b.rewards && b.rewards.p3) };
    let plus = !!b.plus;                                              // le Trugo+ de l'hôte est connu du jeu (client) : l'hôte l'atteste
    if (plus && tooFast("p" + req.me.id, 1, 24 * 3600 * 1000)) plus = false;   // 1 tournoi « Trugo+ » par jour et par hôte
    const open = await pool.query("SELECT COUNT(*)::int AS n FROM trn_tournaments WHERE host_id = $1 AND done = false", [req.me.id]);
    if (open.rows[0].n >= 3) return res.status(400).json({ error: "Tu as déjà 3 tournois en cours." });
    const now = Date.now();
    for (let i = 0; i < 5; i++) {
      try {
        const r = await pool.query(`INSERT INTO trn_tournaments (code, name, host_id, host_name, mode, max_players, bots, banned, rewards, give_plus, seed, prep_ends_at, attack_ends_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
          [genCode(), name, req.me.id, req.me.username, mode, max, bots, JSON.stringify(banned), JSON.stringify(rewards), plus, 1 + Math.floor(Math.random() * 99999),
            new Date(now + prep * 60000), new Date(now + prep * 60000 + ATTACK_MS)]);
        const t = r.rows[0];
        await pool.query("INSERT INTO trn_players (tournament_id, user_id, username) VALUES ($1,$2,$3)", [t.id, req.me.id, req.me.username]);
        return res.json({ tournament: await summary(t, req.me.id) });
      } catch (e) { if (!/unique|duplicate/i.test(e.message)) throw e; }
    }
    res.status(500).json({ error: "Impossible de générer un code." });
  }));

  router.post("/trn/join", me, wrap(async (req, res) => {
    const b = req.body || {};
    const r = b.code ? await pool.query("SELECT * FROM trn_tournaments WHERE code = $1", [clean(b.code, 10).toUpperCase()]) : await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(b.id, 1, 2147483647, 0)]);
    const t = r.rows[0]; if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    if (phaseOf(t) !== "prep") return res.status(400).json({ error: "Les inscriptions sont terminées." });
    const c = await pool.query("SELECT COUNT(*)::int AS n FROM trn_players WHERE tournament_id = $1", [t.id]);
    const already = await pool.query("SELECT 1 FROM trn_players WHERE tournament_id = $1 AND user_id = $2", [t.id, req.me.id]);
    if (!already.rows.length) {
      if (c.rows[0].n + t.bots >= t.max_players) return res.status(400).json({ error: "Tournoi complet." });
      await pool.query("INSERT INTO trn_players (tournament_id, user_id, username) VALUES ($1,$2,$3)", [t.id, req.me.id, req.me.username]);
    }
    res.json({ tournament: await summary(t, req.me.id) });
  }));
  router.post("/trn/leave", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.body && req.body.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    if (String(t.host_id) === String(req.me.id)) return res.status(400).json({ error: "L'hôte ne peut pas quitter (annule le tournoi)." });
    if (phaseOf(t) !== "prep") return res.status(400).json({ error: "Trop tard pour quitter." });
    await pool.query("DELETE FROM trn_players WHERE tournament_id = $1 AND user_id = $2", [t.id, req.me.id]);
    res.json({ ok: true });
  }));

  router.get("/trn/rewards/mine", me, wrap(async (req, res) => {
    const r = await pool.query(`SELECT w.id, w.place, w.boxes, w.coins, w.plus, t.name FROM trn_rewards w JOIN trn_tournaments t ON t.id = w.tournament_id WHERE w.user_id = $1 AND w.claimed = false ORDER BY w.id`, [req.me.id]);
    res.json({ rewards: r.rows });
  }));
  router.post("/trn/rewards/:id/claim", me, wrap(async (req, res) => {
    const r = await pool.query("UPDATE trn_rewards SET claimed = true WHERE id = $1 AND user_id = $2 AND claimed = false RETURNING boxes, coins, plus, place", [int(req.params.id, 1, 2147483647, 0), req.me.id]);
    if (!r.rows[0]) return res.status(404).json({ error: "Récompense déjà récupérée." });
    res.json({ reward: r.rows[0] });
  }));

  router.get("/trn/:id", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.params.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    const s = await summary(t, req.me.id), bd = await board(t), mine = bd.find((p) => !p.bot && String(p.uid) === String(req.me.id));
    res.json({ tournament: s, board: bd.slice(0, 100).map((p) => ({ rank: p.rank, username: p.username, kills: p.kills, matches: p.matches || 0, bot: !!p.bot, me: !!(mine && p.rank === mine.rank && !p.bot) })), me: mine ? { rank: mine.rank, kills: mine.kills, matches: mine.matches } : null });
  }));

  router.post("/trn/:id/report", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.params.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    if (phaseOf(t) !== "attack") return res.status(400).json({ error: "La phase d'attaque n'est pas en cours." });
    const p = await pool.query("SELECT last_report FROM trn_players WHERE tournament_id = $1 AND user_id = $2", [t.id, req.me.id]);
    if (!p.rows[0]) return res.status(403).json({ error: "Tu n'es pas inscrit." });
    if (p.rows[0].last_report && Date.now() - new Date(p.rows[0].last_report).getTime() < 25000) return res.status(429).json({ error: "Rapport trop rapproché." });
    const kills = int(req.body && req.body.kills, 0, 25, 0), rank = int(req.body && req.body.rank, 1, 99, 99);
    const eq = {}; (Array.isArray(req.body && req.body.equip) ? req.body.equip : []).slice(0, 60).forEach((x) => { if (EQUIP.includes(x) && !t.banned.includes(x)) eq[x] = (eq[x] || 0) + 1; });
    const cur = (await pool.query("SELECT equip FROM trn_players WHERE tournament_id = $1 AND user_id = $2", [t.id, req.me.id])).rows[0].equip || {};
    Object.keys(eq).forEach((k) => { cur[k] = (parseInt(cur[k], 10) || 0) + eq[k]; });
    await pool.query(`UPDATE trn_players SET kills = kills + $3, matches = matches + 1, best_rank = LEAST(COALESCE(best_rank, 99), $4), last_report = now(), equip = $5 WHERE tournament_id = $1 AND user_id = $2`,
      [t.id, req.me.id, kills, rank, JSON.stringify(cur)]);
    res.json({ ok: true });
  }));

  router.post("/trn/:id/finish", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.params.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    if (String(t.host_id) !== String(req.me.id)) return res.status(403).json({ error: "Réservé à l'hôte." });
    if (phaseOf(t) !== "final") return res.status(400).json({ error: "Le tournoi n'est pas en phase finale." });
    const bd = await board(t), paid = req.body && req.body.paid || {};
    const real = bd.filter((p) => !p.bot).length;
    const places = ["p1", "p2", "p3"];
    for (let i = 0; i < 3; i++) {
      const w = bd[i]; if (!w || w.bot) continue;
      const decl = t.rewards[places[i]] || { boxes: 0, coins: 0 }, pd = paid[places[i]] || { boxes: 0, coins: 0 };
      const boxes = Math.min(int(pd.boxes, 0, 50, 0), decl.boxes || 0), coins = Math.min(int(pd.coins, 0, 100000, 0), decl.coins || 0);
      const plus = !!t.give_plus && real >= 4;
      if (boxes || coins || plus) await pool.query(`INSERT INTO trn_rewards (tournament_id, user_id, place, boxes, coins, plus) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, [t.id, w.uid, i + 1, boxes, coins, plus]);
      if (plus) await pool.query(`INSERT INTO plus_grants (user_id, until, granted_by) VALUES ($1, now() + interval '7 days', $2)
        ON CONFLICT (user_id) DO UPDATE SET until = GREATEST(plus_grants.until, EXCLUDED.until)`, [w.uid, "tournoi " + t.code]);
    }
    const frozen = bd.map((p) => ({ username: p.username, kills: p.kills, matches: p.matches || 0, bot: !!p.bot, uid: p.uid || null, avg: p.avg || 0, equip: p.equip || {}, bestRank: p.bestRank || null, rank: p.rank }));
    await pool.query("UPDATE trn_tournaments SET done = true, finished_at = now(), final_board = $2 WHERE id = $1", [t.id, JSON.stringify(frozen)]);
    res.json({ message: "Tournoi validé.", winners: frozen.slice(0, 3).map((p) => p.username) });
  }));

  router.post("/trn/:id/cancel", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.params.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    if (String(t.host_id) !== String(req.me.id)) return res.status(403).json({ error: "Réservé à l'hôte." });
    if (phaseOf(t) !== "prep") return res.status(400).json({ error: "Seule la préparation peut être annulée." });
    await pool.query("DELETE FROM trn_tournaments WHERE id = $1", [t.id]);
    res.json({ ok: true });
  }));

  router.get("/trn/:id/stats", me, wrap(async (req, res) => {
    const r = await pool.query("SELECT * FROM trn_tournaments WHERE id = $1", [int(req.params.id, 1, 2147483647, 0)]); const t = r.rows[0];
    if (!t) return res.status(404).json({ error: "Tournoi introuvable." });
    const bd = await board(t), eq = {}; let kills = 0, matches = 0;
    bd.forEach((p) => { kills += p.kills; matches += p.matches || 0; Object.keys(p.equip || {}).forEach((k) => { eq[k] = (eq[k] || 0) + p.equip[k]; }); });
    res.json({
      global: { players: bd.length, kills, matches, avgKills: matches ? +(kills / matches).toFixed(2) : 0, equip: Object.keys(eq).map((k) => ({ item: k, n: eq[k] })).sort((a, b) => b.n - a.n) },
      players: bd.map((p) => ({ rank: p.rank, username: p.username, bot: !!p.bot, kills: p.kills, matches: p.matches || 0, avg: p.avg || 0, bestRank: p.bestRank || null, equip: Object.keys(p.equip || {}).map((k) => ({ item: k, n: p.equip[k] })).sort((a, b) => b.n - a.n).slice(0, 3) }))
    });
  }));
};
