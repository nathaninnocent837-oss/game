/* ====== routes/support.js — « mot de passe / identifiant oublié » + outils admin ======
 * Branchement : dans routes/auth.js, juste avant `module.exports = router;` ajoute :
 *     require("./support")(router);
 * (à côté de la ligne require("./account")(router); déjà ajoutée)
 *
 * Routes (toutes sous /api/auth) :
 *   POST /forgot                    (sans connexion) { kind:"password"|"username", name, contact, message }
 *   GET  /grants                    (connecté)       -> { plus:boolean, until }
 *   GET  /admin/support             (admin)          -> messages reçus
 *   POST /admin/support/:id/resolve (admin)
 *   POST /admin/grant-plus          (admin) { username, until? }   donne le Trugo+
 *   POST /admin/revoke-plus         (admin) { username }
 *   POST /admin/reset-password      (admin) { username }           -> mot de passe TEMPORAIRE (affiché une fois)
 *
 * Les mots de passe sont chiffrés (bcrypt) : personne ne peut les lire, pas même l'admin.
 * L'admin peut seulement en générer un nouveau temporaire.
 */
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const pool = require("../db");

const ADMIN_USERNAME = "trusy";                       // même admin que groups.js / profile.js
const DEFAULT_PLUS_UNTIL = "2027-02-03T00:00:00+01:00"; // fin de la saison 2

function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}

let schemaP = null;
function ensureSchema() {
  if (schemaP) return schemaP;
  schemaP = (async () => {
    const t = await pool.query(`SELECT data_type FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'id' LIMIT 1`);
    const idType = { integer: "INTEGER", bigint: "BIGINT", smallint: "SMALLINT", uuid: "UUID" }[t.rows[0] ? t.rows[0].data_type : "integer"] || "TEXT";
    await pool.query(`CREATE TABLE IF NOT EXISTS support_requests (
      id SERIAL PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), resolved BOOLEAN NOT NULL DEFAULT false)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS plus_grants (
      user_id ${idType} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, until TIMESTAMPTZ NOT NULL,
      granted_by TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  })().catch((e) => { schemaP = null; throw e; });
  return schemaP;
}

const hits = new Map();
function tooMany(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((x) => now - x < 15 * 60 * 1000);
  if (list.length >= 4) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list); return false;
}

module.exports = function (router) {
  const wrap = (fn) => async (req, res) => {
    try { await ensureSchema(); await fn(req, res); }
    catch (e) { console.error("support:", e.message); if (!res.headersSent) res.status(500).json({ error: "Erreur serveur." }); }
  };
  async function adminOnly(req, res, next) {
    const id = req.session && req.session.userId;
    if (!id) return res.status(401).json({ error: "Connexion requise." });
    try {
      const r = await pool.query("SELECT username, role FROM users WHERE id = $1", [id]);
      const u = r.rows[0];
      if (!u || !(String(u.username).toLowerCase() === ADMIN_USERNAME || u.role === "admin")) return res.status(403).json({ error: "Réservé à l'admin." });
      req.adminName = u.username; next();
    } catch (e) { return res.status(500).json({ error: "Erreur serveur." }); }
  }
  async function findUser(name) {
    const r = await pool.query("SELECT id, username FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1", [clean(name, 30)]);
    return r.rows[0] || null;
  }

  router.post("/forgot", wrap(async (req, res) => {
    const kind = req.body && req.body.kind === "username" ? "username" : "password";
    const name = clean(req.body && req.body.name, 60), contact = clean(req.body && req.body.contact, 120), message = clean(req.body && req.body.message, 800);
    if (!contact && !name) return res.status(400).json({ error: "Indique ton pseudo ou un moyen de te répondre." });
    if (tooMany(req.ip || "?")) return res.status(429).json({ error: "Trop de demandes. Réessaie dans quelques minutes." });
    const c = await pool.query("SELECT COUNT(*)::int AS n FROM support_requests WHERE resolved = false");
    if (c.rows[0].n > 500) return res.status(503).json({ error: "Boîte de l'admin pleine, réessaie plus tard." });
    await pool.query("INSERT INTO support_requests (kind, name, contact, message) VALUES ($1,$2,$3,$4)", [kind, name, contact, message]);
    res.json({ message: "Message envoyé à l'admin." });
  }));

  router.get("/grants", wrap(async (req, res) => {
    const id = req.session && req.session.userId;
    if (!id) return res.status(401).json({ error: "Connexion requise." });
    const r = await pool.query("SELECT until FROM plus_grants WHERE user_id = $1 AND until > now()", [id]);
    res.json({ plus: r.rows.length > 0, until: r.rows[0] ? r.rows[0].until : null });
  }));

  router.get("/admin/support", adminOnly, wrap(async (req, res) => {
    const r = await pool.query("SELECT id, kind, name, contact, message, created_at, resolved FROM support_requests ORDER BY resolved ASC, id DESC LIMIT 100");
    res.json({ items: r.rows });
  }));
  router.post("/admin/support/:id/resolve", adminOnly, wrap(async (req, res) => {
    await pool.query("UPDATE support_requests SET resolved = true WHERE id = $1", [parseInt(req.params.id, 10) || 0]);
    res.json({ ok: true });
  }));

  router.post("/admin/grant-plus", adminOnly, wrap(async (req, res) => {
    const u = await findUser(req.body && req.body.username);
    if (!u) return res.status(404).json({ error: "Joueur introuvable." });
    let until = req.body && req.body.until ? new Date(req.body.until) : new Date(DEFAULT_PLUS_UNTIL);
    if (isNaN(until) || until <= new Date()) until = new Date(Date.now() + 30 * 864e5);
    await pool.query(`INSERT INTO plus_grants (user_id, until, granted_by) VALUES ($1,$2,$3)
      ON CONFLICT (user_id) DO UPDATE SET until = EXCLUDED.until, granted_by = EXCLUDED.granted_by`, [u.id, until, req.adminName]);
    res.json({ message: "Trugo+ donné à " + u.username + ".", until });
  }));
  router.post("/admin/revoke-plus", adminOnly, wrap(async (req, res) => {
    const u = await findUser(req.body && req.body.username);
    if (!u) return res.status(404).json({ error: "Joueur introuvable." });
    await pool.query("DELETE FROM plus_grants WHERE user_id = $1", [u.id]);
    res.json({ message: "Trugo+ offert retiré à " + u.username + "." });
  }));

  router.post("/admin/reset-password", adminOnly, wrap(async (req, res) => {
    const u = await findUser(req.body && req.body.username);
    if (!u) return res.status(404).json({ error: "Joueur introuvable." });
    const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.randomBytes(12); let tmp = "";
    for (let i = 0; i < 12; i++) tmp += alphabet[bytes[i] % alphabet.length];
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [await bcrypt.hash(tmp, 12), u.id]);
    try { await pool.query(`DELETE FROM "session" WHERE (sess->>'userId') = $1`, [String(u.id)]); } catch (_) {}   // déconnecte ses appareils (si table session)
    res.json({ username: u.username, temporary: tmp, message: "Mot de passe temporaire créé. Donne-le au joueur : il pourra le changer dans Paramètres." });
  }));
};
