/* ====== routes/account.js — changer de pseudo et de mot de passe ======
 * Branchement : dans routes/auth.js, juste avant `module.exports = router;` ajoute UNE ligne :
 *     require("./account")(router);
 * (le fichier account.js se place dans le même dossier routes/ que auth.js)
 * Routes ajoutées (session obligatoire) :
 *   POST /api/auth/rename    { username }
 *   POST /api/auth/password  { current, next }
 */
const bcrypt = require("bcryptjs");
const pool = require("../db");

module.exports = function (router) {
  function uid(req, res) {
    const id = req.session && req.session.userId;
    if (!id) { res.status(401).json({ error: "Connexion requise." }); return null; }
    return id;
  }

  router.post("/rename", async (req, res) => {
    const id = uid(req, res); if (!id) return;
    const username = String((req.body && req.body.username) || "").trim();
    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(username)) {
      return res.status(400).json({ error: "Pseudo invalide : 3 à 30 caractères (lettres, chiffres, _ ou -)." });
    }
    try {
      const dup = await pool.query("SELECT id FROM users WHERE LOWER(username) = LOWER($1) AND id <> $2", [username, id]);
      if (dup.rows.length) return res.status(409).json({ error: "Ce pseudo est déjà pris." });
      const r = await pool.query("UPDATE users SET username = $1 WHERE id = $2 RETURNING id, username", [username, id]);
      if (!r.rows.length) return res.status(404).json({ error: "Compte introuvable." });
      return res.json({ user: { id: r.rows[0].id, username: r.rows[0].username } });
    } catch (e) {
      if (e && e.code === "23505") return res.status(409).json({ error: "Ce pseudo est déjà pris." });
      console.error("rename:", e);
      return res.status(500).json({ error: "Impossible de changer le pseudo." });
    }
  });

  router.post("/password", async (req, res) => {
    const id = uid(req, res); if (!id) return;
    const cur = String((req.body && req.body.current) || "");
    const next = String((req.body && req.body.next) || "");
    if (next.length < 10 || Buffer.byteLength(next, "utf8") > 72) {
      return res.status(400).json({ error: "Nouveau mot de passe : au moins 10 caractères (72 octets maximum)." });
    }
    try {
      const r = await pool.query("SELECT password_hash FROM users WHERE id = $1", [id]);
      if (!r.rows.length) return res.status(404).json({ error: "Compte introuvable." });
      const ok = await bcrypt.compare(cur, r.rows[0].password_hash);
      if (!ok) return res.status(403).json({ error: "Mot de passe actuel incorrect." });
      const hash = await bcrypt.hash(next, 12);
      await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, id]);
      return res.json({ message: "Mot de passe modifié." });
    } catch (e) {
      console.error("password:", e);
      return res.status(500).json({ error: "Impossible de changer le mot de passe." });
    }
  });
};
