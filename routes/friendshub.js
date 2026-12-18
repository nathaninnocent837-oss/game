/* ============================================================
   TRUGO — Amis+ (serveur) : liste enrichie, activité, favoris, code ami,
   messages privés, appels privés et spectateur vidéo (signalisation WebRTC),
   demandes d'amis en notification, création d'un groupe avec des amis.

   NOUVEAU FICHIER — monté par UNE ligne ajoutée à routes/friends.js :
       router.use("/hub", require("./friendshub"));
   Routes : /api/friends/hub/...   Tables (préfixe fh_) créées au 1er appel.
   ============================================================ */
const express = require("express");
const pool = require("../db");
const router = express.Router();

const ONLINE_S = 90;       // joueur « en ligne »
const STATUS_S = 45;       // activité considérée comme fraîche
const SIGNAL_TTL = 60000;
const ACTIVITIES = ["lobby", "fight", "box", "team", "group", "call"];
const MODES = ["frappe", "couronne", "maxitrone", "laser"];

function wrap(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (e) { console.error("Erreur amis+ :", e.message); if (!res.headersSent) res.status(500).json({ error: "Erreur serveur." }); }
  };
}
function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}
const isId = (v) => /^[0-9a-f-]{1,40}$/i.test(String(v || ""));

/* ---------- schéma ---------- */
let schemaP = null;
async function ensureSchema() {
  const t = await pool.query(`SELECT data_type FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'id' LIMIT 1`);
  const idType = { integer: "INTEGER", bigint: "BIGINT", smallint: "SMALLINT", uuid: "UUID" }[t.rows[0] ? t.rows[0].data_type : "integer"] || "TEXT";
  const q = (s) => pool.query(s);
  await q(`CREATE TABLE IF NOT EXISTS fh_settings (user_id ${idType} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, allow_private BOOLEAN NOT NULL DEFAULT FALSE, allow_spectate BOOLEAN NOT NULL DEFAULT FALSE)`);
  await q(`CREATE TABLE IF NOT EXISTS fh_codes (user_id ${idType} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE)`);
  await q(`CREATE TABLE IF NOT EXISTS fh_favs (user_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, friend_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (user_id, friend_id))`);
  await q(`CREATE TABLE IF NOT EXISTS fh_status (user_id ${idType} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, activity TEXT NOT NULL DEFAULT 'lobby', mode TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await q(`CREATE TABLE IF NOT EXISTS fh_dm (id SERIAL PRIMARY KEY, from_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, to_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await q(`CREATE INDEX IF NOT EXISTS fh_dm_pair_idx ON fh_dm (from_id, to_id, id)`);
  await q(`CREATE TABLE IF NOT EXISTS fh_dm_read (user_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, friend_id ${idType} NOT NULL REFERENCES users(id) ON DELETE CASCADE, last_id BIGINT NOT NULL DEFAULT 0, PRIMARY KEY (user_id, friend_id))`);
}
router.use((req, res, next) => {
  if (!schemaP) schemaP = ensureSchema().catch((e) => { schemaP = null; throw e; });
  schemaP.then(() => next()).catch((e) => { console.error("Erreur schéma amis+ :", e.message); res.status(500).json({ error: "Base de données indisponible." }); });
});

/* ---------- connexion ---------- */
router.use(async (req, res, next) => {
  if (!req.session || !req.session.userId) return res.status(401).json({ error: "Tu dois être connecté." });
  try {
    const r = await pool.query(`SELECT id, username FROM users WHERE id = $1`, [req.session.userId]);
    if (!r.rowCount) return res.status(401).json({ error: "Session invalide." });
    req.me = { id: r.rows[0].id, username: r.rows[0].username };
    next();
  } catch (e) { res.status(500).json({ error: "Erreur serveur." }); }
});

async function areFriends(a, b) {
  const r = await pool.query(
    `SELECT 1 FROM friend_requests WHERE status = 'accepted' AND ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)) LIMIT 1`, [a, b]);
  return r.rowCount > 0;
}
async function userById(id) {
  if (!isId(id)) return null;
  const r = await pool.query(`SELECT id, username FROM users WHERE id::text = $1`, [String(id)]);
  return r.rows[0] || null;
}
async function settingsOf(id) {
  const r = await pool.query(`SELECT allow_private, allow_spectate FROM fh_settings WHERE user_id = $1`, [id]);
  return { allowPrivate: !!(r.rows[0] && r.rows[0].allow_private), allowSpectate: !!(r.rows[0] && r.rows[0].allow_spectate) };
}
async function freshStatus(id) {
  const r = await pool.query(`SELECT activity, mode FROM fh_status WHERE user_id = $1 AND updated_at > NOW() - INTERVAL '${STATUS_S} seconds'`, [id]);
  return r.rows[0] || null;
}

/* ---------- mon profil social : code ami + réglages ---------- */
async function myCode(uid) {
  const got = await pool.query(`SELECT code FROM fh_codes WHERE user_id = $1`, [uid]);
  if (got.rowCount) return got.rows[0].code;
  for (let i = 0; i < 25; i++) {
    let c = ""; for (let k = 0; k < 8; k++) c += Math.floor(Math.random() * 10);
    try {
      await pool.query(`INSERT INTO fh_codes (user_id, code) VALUES ($1, $2)`, [uid, c]);
      return c;
    } catch (e) {
      const again = await pool.query(`SELECT code FROM fh_codes WHERE user_id = $1`, [uid]);
      if (again.rowCount) return again.rows[0].code;
    }
  }
  throw new Error("code");
}
router.get("/me", wrap(async (req, res) => {
  res.json({ username: req.me.username, code: await myCode(req.me.id), ...(await settingsOf(req.me.id)) });
}));
router.post("/settings", wrap(async (req, res) => {
  const b = req.body || {};
  await pool.query(
    `INSERT INTO fh_settings (user_id, allow_private, allow_spectate) VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET allow_private = EXCLUDED.allow_private, allow_spectate = EXCLUDED.allow_spectate`,
    [req.me.id, !!b.allowPrivate, !!b.allowSpectate]);
  res.json({ ok: true, ...(await settingsOf(req.me.id)) });
}));

/* ---------- activité ---------- */
router.post("/status", wrap(async (req, res) => {
  const b = req.body || {};
  const activity = ACTIVITIES.includes(b.activity) ? b.activity : "lobby";
  const mode = activity === "fight" && MODES.includes(b.mode) ? b.mode : null;
  await pool.query(
    `INSERT INTO fh_status (user_id, activity, mode, updated_at) VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET activity = EXCLUDED.activity, mode = EXCLUDED.mode, updated_at = NOW()`,
    [req.me.id, activity, mode]);
  await pool.query(`UPDATE player_stats SET last_seen = NOW() WHERE user_id = $1`, [req.me.id]).catch(() => {});
  res.json({ ok: true });
}));

/* ---------- liste d'amis ---------- */
router.get("/list", wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT fr.id AS fid, u.id, u.username,
            COALESCE(ps.points, 0) AS points, COALESCE(ps.league, 0) AS league,
            (ps.last_seen IS NOT NULL AND ps.last_seen > NOW() - INTERVAL '${ONLINE_S} seconds') AS online,
            COALESCE(s.allow_private, FALSE) AS allow_private, COALESCE(s.allow_spectate, FALSE) AS allow_spectate,
            st.activity, st.mode, (st.updated_at IS NOT NULL AND st.updated_at > NOW() - INTERVAL '${STATUS_S} seconds') AS st_fresh,
            (f.friend_id IS NOT NULL) AS fav,
            (SELECT COUNT(*) FROM fh_dm d WHERE d.from_id = u.id AND d.to_id = $1
               AND d.id > COALESCE((SELECT last_id FROM fh_dm_read x WHERE x.user_id = $1 AND x.friend_id = u.id), 0)) AS unread
     FROM friend_requests fr
     JOIN users u ON u.id = CASE WHEN fr.sender_id = $1 THEN fr.receiver_id ELSE fr.sender_id END
     LEFT JOIN player_stats ps ON ps.user_id = u.id
     LEFT JOIN fh_settings s ON s.user_id = u.id
     LEFT JOIN fh_status st ON st.user_id = u.id
     LEFT JOIN fh_favs f ON f.user_id = $1 AND f.friend_id = u.id
     WHERE (fr.sender_id = $1 OR fr.receiver_id = $1) AND fr.status = 'accepted'
     ORDER BY LOWER(u.username)`, [req.me.id]);
  res.json({
    friends: r.rows.map((x) => {
      const fresh = !!x.st_fresh;
      const activity = fresh ? x.activity : x.online ? "lobby" : "offline";
      return {
        id: String(x.id), friendshipId: x.fid, username: x.username,
        medals: Number(x.points) || 0, league: Number(x.league) || 0,
        online: fresh || !!x.online, activity, mode: fresh && x.activity === "fight" ? x.mode : null,
        fav: !!x.fav, allowPrivate: !!x.allow_private,
        allowSpectate: !!x.allow_spectate && activity === "fight",
        unread: Number(x.unread) || 0
      };
    })
  });
}));

/* ---------- demandes reçues (notification de jeu) + ajout par code ---------- */
router.get("/requests", wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT fr.id, u.id AS uid, u.username FROM friend_requests fr JOIN users u ON u.id = fr.sender_id
     WHERE fr.receiver_id = $1 AND fr.status = 'pending' ORDER BY fr.id DESC LIMIT 30`, [req.me.id]);
  res.json({ requests: r.rows.map((x) => ({ id: x.id, userId: String(x.uid), username: x.username })) });
}));
router.post("/add-code", wrap(async (req, res) => {
  const code = clean(req.body && req.body.code, 8);
  if (!/^\d{8}$/.test(code)) return res.status(400).json({ error: "Le code ami doit contenir 8 chiffres." });
  const f = await pool.query(`SELECT c.user_id, u.username FROM fh_codes c JOIN users u ON u.id = c.user_id WHERE c.code = $1`, [code]);
  if (!f.rowCount) return res.status(404).json({ error: "Aucun joueur avec ce code." });
  const target = f.rows[0];
  if (String(target.user_id) === String(req.me.id)) return res.status(400).json({ error: "C'est ton propre code !" });
  const ex = await pool.query(
    `SELECT id, status, sender_id FROM friend_requests WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1) LIMIT 1`,
    [req.me.id, target.user_id]);
  if (ex.rowCount) {
    const e = ex.rows[0];
    if (e.status === "accepted") return res.status(409).json({ error: "Vous êtes déjà amis." });
    if (String(e.sender_id) !== String(req.me.id)) {          // il m'avait déjà ajouté : j'accepte directement
      await pool.query(`UPDATE friend_requests SET status = 'accepted' WHERE id = $1`, [e.id]);
      return res.json({ message: "Vous êtes maintenant amis avec " + target.username + " !", username: target.username, accepted: true });
    }
    return res.status(409).json({ error: "Demande déjà envoyée." });
  }
  await pool.query(`INSERT INTO friend_requests (sender_id, receiver_id, status) VALUES ($1, $2, 'pending')`, [req.me.id, target.user_id]);
  res.json({ message: "Demande envoyée à " + target.username + ".", username: target.username });
}));

/* ---------- favoris ---------- */
router.post("/fav", wrap(async (req, res) => {
  const fid = String((req.body && req.body.friendId) || "");
  const u = await userById(fid);
  if (!u || !(await areFriends(req.me.id, u.id))) return res.status(404).json({ error: "Ami introuvable." });
  if (req.body.on) await pool.query(`INSERT INTO fh_favs (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [req.me.id, u.id]);
  else await pool.query(`DELETE FROM fh_favs WHERE user_id = $1 AND friend_id = $2`, [req.me.id, u.id]);
  res.json({ ok: true });
}));

/* ---------- messages privés ---------- */
const dmTimes = new Map();
router.get("/dm/:fid", wrap(async (req, res) => {
  const u = await userById(req.params.fid);
  if (!u || !(await areFriends(req.me.id, u.id))) return res.status(404).json({ error: "Ami introuvable." });
  const after = /^\d{1,12}$/.test(String(req.query.after || "")) ? Number(req.query.after) : 0;
  const r = after
    ? await pool.query(`SELECT id, from_id, body, created_at FROM fh_dm WHERE ((from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1)) AND id > $3 ORDER BY id ASC LIMIT 100`, [req.me.id, u.id, after])
    : await pool.query(`SELECT * FROM (SELECT id, from_id, body, created_at FROM fh_dm WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1) ORDER BY id DESC LIMIT 60) x ORDER BY id ASC`, [req.me.id, u.id]);
  const last = r.rows.length ? Number(r.rows[r.rows.length - 1].id) : 0;
  if (last) await pool.query(
    `INSERT INTO fh_dm_read (user_id, friend_id, last_id) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, friend_id) DO UPDATE SET last_id = GREATEST(fh_dm_read.last_id, EXCLUDED.last_id)`, [req.me.id, u.id, last]);
  const st = await settingsOf(u.id);
  res.json({ allowPrivate: st.allowPrivate, messages: r.rows.map((m) => ({ id: Number(m.id), mine: String(m.from_id) === String(req.me.id), text: m.body, at: m.created_at })) });
}));
router.post("/dm/:fid", wrap(async (req, res) => {
  const u = await userById(req.params.fid);
  if (!u || !(await areFriends(req.me.id, u.id))) return res.status(404).json({ error: "Ami introuvable." });
  const st = await settingsOf(u.id);
  if (!st.allowPrivate) return res.status(403).json({ error: u.username + " n'a pas autorisé les messages privés.", code: "not_allowed" });
  const text = clean(req.body && req.body.text, 500);
  if (!text) return res.status(400).json({ error: "Message vide." });
  const now = Date.now(), k = String(req.me.id), list = (dmTimes.get(k) || []).filter((t) => now - t < 20000);
  if (list.length >= 12) return res.status(429).json({ error: "Doucement, tu écris trop vite." });
  list.push(now); dmTimes.set(k, list);
  const r = await pool.query(`INSERT INTO fh_dm (from_id, to_id, body) VALUES ($1, $2, $3) RETURNING id`, [req.me.id, u.id, text]);
  pool.query(
    `DELETE FROM fh_dm WHERE ((from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1))
       AND id < COALESCE((SELECT id FROM fh_dm WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1) ORDER BY id DESC OFFSET 200 LIMIT 1), 0)`,
    [req.me.id, u.id]).catch(() => {});
  res.json({ id: Number(r.rows[0].id) });
}));

/* ---------- groupe avec des amis ---------- */
router.post("/group", wrap(async (req, res) => {
  const ids = (Array.isArray(req.body && req.body.friendIds) ? req.body.friendIds : []).map(String).filter(isId).slice(0, 20);
  if (!ids.length) return res.status(400).json({ error: "Choisis au moins un ami." });
  const name = clean(req.body && req.body.name, 28) || "Groupe d'amis";
  if (name.length < 2) return res.status(400).json({ error: "Le nom doit faire au moins 2 caractères." });
  const has = await pool.query(`SELECT to_regclass('grp_groups') AS t`);
  if (!has.rows[0] || !has.rows[0].t) return res.status(409).json({ error: "Ouvre une fois l'onglet Groupes, puis réessaie." });
  const friends = [];
  for (const id of ids) {
    const u = await userById(id);
    if (!u || !(await areFriends(req.me.id, u.id))) return res.status(403).json({ error: "Tu ne peux ajouter que tes amis." });
    friends.push(u);
  }
  let code = "";
  for (let i = 0; i < 25; i++) {
    code = ""; for (let k = 0; k < 8; k++) code += Math.floor(Math.random() * 10);
    if (!(await pool.query(`SELECT 1 FROM grp_groups WHERE code = $1`, [code])).rowCount) break;
  }
  const g = await pool.query(`INSERT INTO grp_groups (name, code, owner_id) VALUES ($1, $2, $3) RETURNING id`, [name, code, req.me.id]);
  const gid = g.rows[0].id;
  await pool.query(`INSERT INTO grp_members (group_id, user_id) VALUES ($1, $2)`, [gid, req.me.id]);
  for (const u of friends) {
    await pool.query(`INSERT INTO grp_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [gid, u.id]);
    push(u.id, { kind: "toast", ctx: "group", from: String(req.me.id), fromName: req.me.username, data: { text: req.me.username + " t'a ajouté au groupe « " + name + " »" } });
  }
  res.json({ id: Number(gid), name, code });
}));

/* ---------- signalisation (appels privés + spectateur vidéo) ---------- */
const mail = new Map();     // userId -> [signaux]
const busy = new Map();     // userId -> partenaire d'appel
let seq = 0;
function push(to, sig) {
  const k = String(to), list = mail.get(k) || [];
  list.push(Object.assign({ id: ++seq, at: Date.now() }, sig));
  if (list.length > 120) list.splice(0, list.length - 120);
  mail.set(k, list);
}
const KINDS = ["ring", "ring-cancel", "accept", "decline", "offer", "answer", "ice", "hangup", "watch", "unwatch", "watch-deny"];
router.post("/signal", wrap(async (req, res) => {
  const b = req.body || {};
  const kind = String(b.kind || ""), ctx = b.ctx === "watch" ? "watch" : "call";
  if (!KINDS.includes(kind)) return res.status(400).json({ error: "Signal invalide." });
  const u = await userById(b.to);
  if (!u || String(u.id) === String(req.me.id) || !(await areFriends(req.me.id, u.id))) return res.status(404).json({ error: "Ami introuvable." });
  const st = await settingsOf(u.id);
  if (kind === "ring") {
    if (!st.allowPrivate) return res.status(403).json({ error: u.username + " n'a pas activé les appels privés.", code: "not_allowed" });
    if (busy.has(String(u.id)) || busy.has(String(req.me.id))) return res.status(409).json({ error: u.username + " est déjà en appel." });
  }
  if (kind === "watch") {
    const s = await freshStatus(u.id);
    if (!st.allowSpectate) return res.status(403).json({ error: u.username + " n'autorise pas les spectateurs.", code: "not_allowed" });
    if (!s || s.activity !== "fight") return res.status(409).json({ error: u.username + " n'est pas en combat." });
  }
  if (kind === "accept" && ctx === "call") { busy.set(String(u.id), String(req.me.id)); busy.set(String(req.me.id), String(u.id)); }
  if (kind === "hangup" || kind === "decline" || kind === "ring-cancel") {
    if (ctx === "call") { busy.delete(String(u.id)); busy.delete(String(req.me.id)); }
  }
  const data = b.data && JSON.stringify(b.data).length < 20000 ? b.data : null;
  push(u.id, { kind, ctx, from: String(req.me.id), fromName: req.me.username, data });
  res.json({ ok: true });
}));

router.get("/ice", (req, res) => {
  const list = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  if (process.env.TURN_URL) list.push({ urls: process.env.TURN_URL.split(","), username: process.env.TURN_USER || "", credential: process.env.TURN_PASS || "" });
  res.json({ iceServers: list });
});

/* ---------- poll : tout ce qui est nouveau pour moi ---------- */
router.get("/poll", wrap(async (req, res) => {
  const k = String(req.me.id), now = Date.now();
  const sigs = (mail.get(k) || []).filter((s) => now - s.at < SIGNAL_TTL);
  mail.delete(k);
  const out = { signals: sigs };
  if (req.query.full === "1") {
    const rq = await pool.query(`SELECT fr.id, u.username FROM friend_requests fr JOIN users u ON u.id = fr.sender_id WHERE fr.receiver_id = $1 AND fr.status = 'pending' ORDER BY fr.id DESC LIMIT 20`, [req.me.id]);
    out.requests = rq.rows.map((x) => ({ id: x.id, username: x.username }));
    const un = await pool.query(
      `SELECT u.id, u.username, COUNT(*) AS n FROM fh_dm d JOIN users u ON u.id = d.from_id
       WHERE d.to_id = $1 AND d.id > COALESCE((SELECT last_id FROM fh_dm_read x WHERE x.user_id = $1 AND x.friend_id = d.from_id), 0)
       GROUP BY u.id, u.username`, [req.me.id]);
    out.unread = un.rows.map((x) => ({ friendId: String(x.id), username: x.username, n: Number(x.n) }));
  }
  res.json(out);
}));

setInterval(() => {                       // nettoyage mémoire
  const now = Date.now();
  for (const [k, l] of mail) { const f = l.filter((s) => now - s.at < SIGNAL_TTL); if (f.length) mail.set(k, f); else mail.delete(k); }
}, 30000).unref();

module.exports = router;
