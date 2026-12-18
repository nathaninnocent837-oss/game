/* ============================================================
   TRUGO — Amis+ (client)
   Bouton « Amis » à gauche du bouton « Story » du groupe, liste d'amis avec
   activité, favoris, classement par médailles, profil, messages privés,
   appels privés (accord requis), regarder un combat en vidéo, ajout par code,
   notifications de demandes, création d'un groupe avec des amis.
   Fichier autonome : se charge tout seul depuis game.js.
   ============================================================ */
(function () {
  "use strict";
  if (window.TrugoFriends) return;

  var API = "/api/friends/hub";
  var MODE_ICON = { frappe: "🥊", couronne: "👑", maxitrone: "🏰", laser: "🔫" };
  var MODE_NAME = { frappe: "Frappe Dolling", couronne: "Couronne Hunter", maxitrone: "Maxitrone", laser: "Laser Game" };
  var ACT = {
    fight: ["⚔️", "En combat"], call: ["📞", "En appel"], box: ["🎁", "Ouvre une boîte"], team: ["🤝", "Fait équipe"],
    group: ["💬", "Parle dans le groupe"], lobby: ["🏠", "Dans le lobby"], offline: ["⚫", "Hors ligne"]
  };
  var ACT_ORDER = ["fight", "call", "box", "team", "group", "lobby", "offline"];
  var EQUIP = { ice: "🧊 Glace", fog: "🌫️ Brouillard", heal: "💚 Soin", cow: "🐄 Vache", bolt: "⚡ Éclair", mortar: "💣 Mortier" };

  var S = {
    friends: [], me: { code: "", allowPrivate: false, allowSpectate: false }, requests: [], unread: [],
    sort: "fav", tab: "friends", open: false, seen: {}, ice: null,
    call: null, watch: null, casts: {}, dm: null, forced: null, lastAct: "", lastActAt: 0, tickN: 0, loaded: false
  };
  var root, mainEl, sheetEl, badgeEls = [];

  /* ---------------- outils ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function $(sel, r) { return (r || document).querySelector(sel); }
  function api(path, opts) {
    opts = opts || {}; opts.credentials = "same-origin";
    if (opts.json !== undefined) { opts.method = opts.method || "POST"; opts.headers = { "Content-Type": "application/json" }; opts.body = JSON.stringify(opts.json); delete opts.json; }
    var base = path.indexOf("/api/") === 0 ? path : API + path;
    return fetch(base, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 404 && !d.error) { var e0 = new Error("Le serveur n'a pas les routes Amis+. Déploie routes/friendshub.js et routes/friends.js."); e0.code = "missing"; throw e0; }
        if (!r.ok) { var e = new Error(d.error || ("Erreur " + r.status)); e.code = d.code || ""; e.status = r.status; throw e; }
        return d;
      });
    });
  }
  function me() { return (typeof APP !== "undefined" && APP && APP.username) ? String(APP.username) : ""; }
  function loggedIn() { var a = $(".screen.active"); return !!me() && !(a && a.id === "screen-login"); }
  function fmtDur(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function fmtTime(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
  function initial(n) { return esc(String(n || "?").charAt(0).toUpperCase()); }
  function hue(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360; return h; }
  function avatar(f, big) {
    return '<span class="fh-av' + (big ? " big" : "") + '" style="--h:' + hue(f.username) + '">' + initial(f.username) +
      '<img alt="" src="/api/groups/avatar/' + esc(f.id) + '" onerror="this.remove()"></span>';
  }
  function byId(id) { for (var i = 0; i < S.friends.length; i++) if (S.friends[i].id === String(id)) return S.friends[i]; return null; }

  var ac;
  function beep(freq, dur, type, vol, when) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine"; o.frequency.value = freq; g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .02);
    } catch (e) {}
  }
  function sfxPing() { beep(880, .18, "sine", .08); beep(1318, .22, "sine", .07, .12); }
  var ringTimer = null;
  function ringStart() { ringStop(); var f = function () { beep(660, .25, "triangle", .1); beep(880, .25, "triangle", .1, .3); }; f(); ringTimer = setInterval(f, 1600); }
  function ringStop() { if (ringTimer) clearInterval(ringTimer); ringTimer = null; }

  /* ---------------- toasts ---------------- */
  function toast(html, o) {
    o = o || {};
    var box = $("#fh-toasts");
    if (!box) { box = document.createElement("div"); box.id = "fh-toasts"; document.body.appendChild(box); }
    var el = document.createElement("div"); el.className = "fh-toast" + (o.cls ? " " + o.cls : "");
    el.innerHTML = '<span class="ti">' + (o.icon || "👥") + '</span><div class="tx">' + html + '</div>' + (o.actions ? '<div class="ta"></div>' : "");
    if (o.actions) {
      var ta = $(".ta", el);
      o.actions.forEach(function (a) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; if (a[2]) b.className = a[2];
        b.onclick = function () { a[1](); el.classList.add("out"); setTimeout(function () { el.remove(); }, 250); };
        ta.appendChild(b);
      });
    }
    box.appendChild(el); if (o.sound !== false) sfxPing();
    setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 300); }, o.ms || 5200);
  }

  /* ---------------- bouton Amis (à gauche de « Story ») ---------------- */
  var BTN_CLS = "fh-open-btn";
  function findStory() {
    var cands = document.querySelectorAll("button, a, [role=button], div, span, li, label"), hits = [];
    for (var i = 0; i < cands.length; i++) {
      var el = cands[i];
      if (el.closest("#fh") || el.id === "fh-open" || el.classList.contains(BTN_CLS) || el.closest("#fh-toasts")) continue;
      var t = (el.textContent || "").trim();
      if (t.length && t.length <= 18 && /stor(y|ies)/i.test(t) && el.getClientRects().length) hits.push(el);
    }
    // on garde l'élément le plus profond (celui qui est vraiment le bouton), en préférant <button>/<a>
    var best = hits.filter(function (h) { return !hits.some(function (o) { return o !== h && h.contains(o); }); });
    var btn = best.filter(function (h) { return /^(BUTTON|A)$/.test(h.tagName) || h.getAttribute("role") === "button"; })[0];
    return btn || best[0] || null;
  }
  function placeButton() {
    var story = findStory(), btn = $("#fh-open");
    if (story && story.parentNode) {
      if (btn && btn.nextElementSibling === story) { hideFab(); return; }
      if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.id = "fh-open"; btn.addEventListener("click", function () { openPanel(); }); }
      btn.className = (story.className || "") + " " + BTN_CLS;
      btn.innerHTML = '<span class="fh-bi">👥</span><span class="fh-bt">Amis</span><b class="fh-bd" hidden></b>';
      story.parentNode.insertBefore(btn, story);
      hideFab(); updateBadge();
    } else if (btn && !document.body.contains(btn)) { btn.remove(); }
  }
  function ensureFab() {
    var a = $(".screen.active"), lobby = a && a.id === "screen-lobby", fab = $("#fh-fab"), has = !!$("#fh-open");
    if (!fab) {
      fab = document.createElement("button"); fab.type = "button"; fab.id = "fh-fab";
      fab.innerHTML = '<span>👥</span><b class="fh-bd" hidden></b>'; fab.title = "Amis";
      fab.addEventListener("click", function () { openPanel(); }); document.body.appendChild(fab);
    }
    fab.style.display = (!has && lobby && loggedIn()) ? "" : "none";
  }
  function hideFab() { var f = $("#fh-fab"); if (f) f.style.display = "none"; }
  function updateBadge() {
    var n = S.requests.length; S.unread.forEach(function (u) { n += u.n; });
    document.querySelectorAll(".fh-bd").forEach(function (b) { b.hidden = !n; b.textContent = n > 9 ? "9+" : n; });
  }

  /* ---------------- panneau ---------------- */
  function build() {
    if (root) return;
    root = document.createElement("div"); root.id = "fh";
    root.innerHTML =
      '<div class="fh-bg"></div><div class="fh-wrap">' +
      '<header class="fh-head"><button type="button" class="fh-x" id="fh-close" aria-label="Fermer">✕</button>' +
      '<h2>👥 Amis <small id="fh-sum"></small></h2>' +
      '<button type="button" class="fh-ico" id="fh-set" aria-label="Réglages">⚙️</button></header>' +
      '<nav class="fh-tabs"><button type="button" data-tab="friends" class="on">👥 Mes amis</button>' +
      '<button type="button" data-tab="add">➕ Ajouter</button><button type="button" data-tab="req">🔔 Demandes<b id="fh-reqn" hidden></b></button></nav>' +
      '<div class="fh-main" id="fh-main"></div></div><div class="fh-sheetbox" id="fh-sheetbox" hidden></div>';
    document.body.appendChild(root);
    mainEl = $("#fh-main"); sheetEl = $("#fh-sheetbox");
    $("#fh-close").onclick = closePanel;
    $("#fh-set").onclick = openSettings;
    root.querySelectorAll(".fh-tabs button").forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); }; });
    sheetEl.addEventListener("click", function (e) { if (e.target === sheetEl) closeSheet(); });
    mainEl.addEventListener("click", onMainClick);
  }
  function openPanel() {
    build(); S.open = true; root.classList.add("open"); setTab(S.tab || "friends"); refresh();
    try { if (typeof sfxClick === "function") sfxClick(); } catch (e) {}
  }
  function closePanel() { if (!root) return; closeSheet(); root.classList.remove("open"); S.open = false; stopDm(); }
  function setTab(t) {
    S.tab = t;
    root.querySelectorAll(".fh-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === t); });
    render();
  }
  function render() {
    if (!root || !S.open) return;
    var n = $("#fh-reqn"); if (n) { n.hidden = !S.requests.length; n.textContent = S.requests.length; }
    if (S.tab === "friends") renderList(); else if (S.tab === "add") renderAdd(); else renderReq();
    var on = S.friends.filter(function (f) { return f.online; }).length, fi = S.friends.filter(function (f) { return f.activity === "fight"; }).length;
    var sum = $("#fh-sum"); if (sum) sum.textContent = S.friends.length ? on + " en ligne" + (fi ? " · " + fi + " en combat" : "") : "";
  }

  /* ---------------- liste ---------------- */
  function sorted() {
    var l = S.friends.slice(), med = function (a, b) { return b.medals - a.medals || a.username.localeCompare(b.username); };
    if (S.sort === "rank") return l.sort(med);
    if (S.sort === "act") return l.sort(function (a, b) { return ACT_ORDER.indexOf(a.activity) - ACT_ORDER.indexOf(b.activity) || med(a, b); });
    return l.sort(function (a, b) { return (b.fav - a.fav) || (b.online - a.online) || med(a, b); });
  }
  function actChip(f) {
    var a = ACT[f.activity] || ACT.lobby, mode = f.activity === "fight" && f.mode ? '<span class="fh-mode" title="' + esc(MODE_NAME[f.mode] || "") + '">' + (MODE_ICON[f.mode] || "") + "</span>" : "";
    return '<span class="fh-act a-' + f.activity + '"><i>' + a[0] + "</i>" + a[1] + mode + "</span>";
  }
  function renderList() {
    var h = '<div class="fh-sorts"><button type="button" data-sort="fav" class="' + (S.sort === "fav" ? "on" : "") + '">⭐ Favoris</button>' +
      '<button type="button" data-sort="rank" class="' + (S.sort === "rank" ? "on" : "") + '">🏅 Classement</button>' +
      '<button type="button" data-sort="act" class="' + (S.sort === "act" ? "on" : "") + '">⚡ Activité</button></div>';
    if (!S.loaded) h += '<div class="fh-empty"><span>⏳</span>Chargement…</div>';
    else if (!S.friends.length) h += '<div class="fh-empty"><span>🫂</span>Tu n\'as pas encore d\'amis.<br>Ajoute-en avec un code ou un pseudo !<button type="button" class="fh-btn gold" data-go="add">➕ Ajouter un ami</button></div>';
    else {
      h += '<ul class="fh-list">';
      sorted().forEach(function (f, i) {
        var rank = S.sort === "rank" ? '<b class="fh-rank r' + (i < 3 ? i + 1 : 0) + '">' + (i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1) + "</b>" : "";
        h += '<li class="fh-row' + (f.online ? "" : " off") + (f.activity === "fight" ? " fighting" : "") + '" data-id="' + esc(f.id) + '" style="--i:' + Math.min(i, 14) + '">' + rank +
          '<span class="fh-avw">' + avatar(f) + '<i class="fh-dot ' + (f.online ? "on" : "") + '"></i></span>' +
          '<span class="fh-info"><b>' + esc(f.username) + (f.fav ? ' <em class="fh-star">⭐</em>' : "") + "</b>" + actChip(f) + "</span>" +
          '<span class="fh-meta"><span class="fh-med">🏅 ' + f.medals.toLocaleString("fr-FR") + "</span>" +
          (f.unread ? '<b class="fh-unread">' + f.unread + "</b>" : "") + "</span></li>";
      });
      h += "</ul>";
    }
    mainEl.innerHTML = h;
  }
  function onMainClick(e) {
    var s = e.target.closest("[data-sort]"); if (s) { S.sort = s.dataset.sort; try { localStorage.setItem("fh_sort", S.sort); } catch (x) {} return render(); }
    var g = e.target.closest("[data-go]"); if (g) return setTab(g.dataset.go);
    var row = e.target.closest(".fh-row"); if (row) return openFriend(row.dataset.id);
    var ac = e.target.closest("[data-accept]"); if (ac) return acceptRequest(ac.dataset.accept, ac);
    var ad = e.target.closest("[data-adduser]"); if (ad) return addByName(ad.dataset.adduser, ad);
    if (e.target.closest("#fh-copy")) return copyCode();
    if (e.target.closest("#fh-code-go")) return addByCode();
  }

  /* ---------------- ajouter ---------------- */
  function renderAdd() {
    mainEl.innerHTML =
      '<div class="fh-card code"><small>TON CODE AMI</small><div class="fh-code" id="fh-mycode">' + (esc(S.me.code) || "········") + '</div>' +
      '<button type="button" class="fh-btn" id="fh-copy">📋 Copier</button><p>Donne-le à un ami : il l\'entre ci-dessous pour t\'ajouter.</p></div>' +
      '<div class="fh-card"><h3>🔢 Ajouter avec un code</h3><div class="fh-form"><input id="fh-code-in" inputmode="numeric" maxlength="8" placeholder="Code à 8 chiffres" autocomplete="off">' +
      '<button type="button" class="fh-btn gold" id="fh-code-go">Ajouter</button></div><p class="fh-fb" id="fh-fb1"></p></div>' +
      '<div class="fh-card"><h3>🔎 Ajouter depuis un profil</h3><div class="fh-form"><input id="fh-q" maxlength="30" placeholder="Pseudo du joueur…" autocomplete="off"></div>' +
      '<ul class="fh-list sm" id="fh-res"><li class="fh-hint">Tape au moins 2 lettres.</li></ul></div>';
    var q = $("#fh-q"), tm;
    q.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () { search(q.value.trim()); }, 300); });
    $("#fh-code-in").addEventListener("keydown", function (e) { if (e.key === "Enter") addByCode(); });
  }
  function copyCode() {
    var c = S.me.code, done = function () { var b = $("#fh-copy"); if (b) b.textContent = "Copié ✓"; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(done, done); else done();
  }
  function fb(id, text, err) { var el = $("#" + id); if (el) { el.textContent = text || ""; el.className = "fh-fb" + (text ? (err ? " err" : " ok") : ""); } }
  function addByCode() {
    var v = ($("#fh-code-in").value || "").trim();
    if (!/^\d{8}$/.test(v)) return fb("fh-fb1", "Le code doit contenir 8 chiffres.", true);
    api("/add-code", { json: { code: v } }).then(function (d) { fb("fh-fb1", d.message, false); $("#fh-code-in").value = ""; refresh(); })
      .catch(function (e) { fb("fh-fb1", e.message, true); });
  }
  function search(q) {
    var ul = $("#fh-res"); if (!ul) return;
    if (q.length < 2) { ul.innerHTML = '<li class="fh-hint">Tape au moins 2 lettres.</li>'; return; }
    api("/api/friends/users?q=" + encodeURIComponent(q)).then(function (d) {
      if (!d.users.length) { ul.innerHTML = '<li class="fh-hint">Aucun joueur trouvé.</li>'; return; }
      ul.innerHTML = d.users.map(function (u) {
        var st = u.relationship, btn = st === "none" ? '<button type="button" class="fh-btn sm gold" data-adduser="' + esc(u.username) + '">Ajouter</button>'
          : st === "received" ? '<button type="button" class="fh-btn sm gold" data-adduser="' + esc(u.username) + '">Accepter</button>'
          : '<span class="fh-tag">' + (st === "friend" ? "Ami ✓" : "Envoyée") + "</span>";
        return '<li class="fh-row simple">' + avatar(u) + '<span class="fh-info"><b>' + esc(u.username) + "</b></span>" + btn + "</li>";
      }).join("");
    }).catch(function (e) { ul.innerHTML = '<li class="fh-hint">' + esc(e.message) + "</li>"; });
  }
  function addByName(name, btn) {
    btn.disabled = true;
    api("/api/friends/request", { json: { username: name } }).then(function () { btn.outerHTML = '<span class="fh-tag">Envoyée ✓</span>'; })
      .catch(function (e) { btn.disabled = false; toast(esc(e.message), { icon: "⚠️", sound: false }); });
  }

  /* ---------------- demandes ---------------- */
  function renderReq() {
    if (!S.requests.length) { mainEl.innerHTML = '<div class="fh-empty"><span>🔔</span>Aucune demande d\'ami en attente.</div>'; return; }
    mainEl.innerHTML = '<ul class="fh-list">' + S.requests.map(function (r, i) {
      return '<li class="fh-row simple" style="--i:' + i + '">' + avatar({ username: r.username, id: "" }) + '<span class="fh-info"><b>' + esc(r.username) + '</b><small>veut devenir ton ami</small></span>' +
        '<button type="button" class="fh-btn sm gold" data-accept="' + r.id + '">Accepter</button></li>';
    }).join("") + "</ul>";
  }
  function acceptRequest(id, btn) {
    btn.disabled = true;
    api("/api/friends/accept/" + id, { json: {} }).then(function () {
      S.requests = S.requests.filter(function (r) { return String(r.id) !== String(id); }); updateBadge(); refresh(); render(); toast("Nouvel ami ajouté ! 🎉", { icon: "✅" });
    }).catch(function (e) { btn.disabled = false; toast(esc(e.message), { icon: "⚠️", sound: false }); });
  }

  /* ---------------- feuilles (sheets) ---------------- */
  function sheet(html, cls) {
    sheetEl.hidden = false; sheetEl.innerHTML = '<div class="fh-sheet ' + (cls || "") + '">' + html + "</div>";
    requestAnimationFrame(function () { sheetEl.classList.add("show"); });
    return sheetEl.firstChild;
  }
  function closeSheet() { if (!sheetEl) return; sheetEl.classList.remove("show"); sheetEl.hidden = true; sheetEl.innerHTML = ""; stopDm(); }

  function openFriend(id) {
    var f = byId(id); if (!f) return;
    var canWatch = f.activity === "fight" && f.allowSpectate;
    var el = sheet(
      '<button type="button" class="fh-x s" data-close>✕</button>' +
      '<div class="fh-fhead">' + avatar(f, true) + '<div><h3>' + esc(f.username) + (f.fav ? " ⭐" : "") + '</h3>' + actChip(f) + '<div class="fh-med big">🏅 ' + f.medals.toLocaleString("fr-FR") + "</div></div></div>" +
      '<div class="fh-actions">' +
      '<button type="button" data-do="profile"><i>👤</i>Profil</button>' +
      '<button type="button" data-do="dm" class="' + (f.allowPrivate ? "" : "dim") + '"><i>💬</i>Message' + (f.unread ? '<b class="fh-unread">' + f.unread + "</b>" : "") + "</button>" +
      '<button type="button" data-do="call" class="' + (f.allowPrivate && f.online ? "" : "dim") + '"><i>📞</i>Appeler</button>' +
      '<button type="button" data-do="watch" class="' + (canWatch ? "live" : "dim") + '"><i>📺</i>Regarder' + (canWatch ? '<em>LIVE</em>' : "") + "</button>" +
      '<button type="button" data-do="group"><i>👥</i>Groupe</button>' +
      '<button type="button" data-do="fav"><i>' + (f.fav ? "💔" : "⭐") + "</i>" + (f.fav ? "Retirer" : "Favori") + "</button>" +
      '<button type="button" data-do="del" class="danger"><i>🗑️</i>Supprimer</button></div>' +
      (!f.allowPrivate ? '<p class="fh-note">🔒 ' + esc(f.username) + " n'a pas activé les messages et appels privés.</p>" : "") +
      (f.activity === "fight" && !f.allowSpectate ? '<p class="fh-note">👁️ ' + esc(f.username) + " n'autorise pas les spectateurs.</p>" : ""));
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) return closeSheet();
      var b = e.target.closest("[data-do]"); if (!b) return;
      var d = b.dataset["do"];
      if (d === "profile") return openProfile(f);
      if (d === "dm") return openDm(f);
      if (d === "call") { closeSheet(); return startCall(f); }
      if (d === "watch") { if (!canWatch) return toast(esc(f.username) + (f.activity === "fight" ? " n'autorise pas les spectateurs." : " n'est pas en combat."), { icon: "👁️", sound: false }); closeSheet(); closePanel(); return startWatch(f); }
      if (d === "group") return openGroup(f);
      if (d === "fav") return toggleFav(f);
      if (d === "del") return confirmDelete(f);
    });
  }
  function toggleFav(f) {
    api("/fav", { json: { friendId: f.id, on: !f.fav } }).then(function () { f.fav = !f.fav; closeSheet(); render(); toast(f.fav ? esc(f.username) + " ajouté aux favoris ⭐" : "Retiré des favoris", { icon: "⭐", sound: false }); })
      .catch(function (e) { toast(esc(e.message), { icon: "⚠️", sound: false }); });
  }
  function confirmDelete(f) {
    var el = sheet('<div class="fh-confirm"><span>🗑️</span><h3>Supprimer ' + esc(f.username) + " ?</h3><p>Vous ne serez plus amis. Tu pourras le rajouter plus tard.</p>" +
      '<div class="fh-row2"><button type="button" class="fh-btn" data-c="no">Annuler</button><button type="button" class="fh-btn danger" data-c="yes">Supprimer</button></div></div>', "small");
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-c]"); if (!b) return;
      if (b.dataset.c === "no") return openFriend(f.id);
      api("/api/friends/" + f.friendshipId, { method: "DELETE" }).then(function () { closeSheet(); S.friends = S.friends.filter(function (x) { return x.id !== f.id; }); render(); toast(esc(f.username) + " a été supprimé de tes amis.", { icon: "🗑️", sound: false }); })
        .catch(function (er) { toast(esc(er.message), { icon: "⚠️", sound: false }); });
    });
  }

  /* ---------------- profil ---------------- */
  function openProfile(f) {
    var el = sheet('<button type="button" class="fh-x s" data-close>✕</button><div class="fh-empty"><span>⏳</span>Chargement du profil…</div>', "wide");
    el.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) openFriend(f.id); });
    api("/api/profile/user/" + encodeURIComponent(f.username)).then(function (d) {
      var p = d.profile, L = (typeof LEAGUES !== "undefined" && LEAGUES[p.leagueIdx]) || { name: "—", color: "#aab" }, M = (typeof LEAGUES !== "undefined" && LEAGUES[p.maxLeagueIdx]) || L;
      var wr = p.gamesPlayed ? Math.round(p.gamesWon / p.gamesPlayed * 100) : 0;
      var fav = p.equipment && p.equipment.favorite ? EQUIP[p.equipment.favorite] || p.equipment.favorite : "—";
      var created = p.createdAt ? new Date(p.createdAt).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : "";
      el.innerHTML = '<button type="button" class="fh-x s" data-close>✕</button>' +
        '<div class="fh-pf"><div class="fh-pfhead">' + avatar(f, true) + '<div><h3>' + esc(p.username) + '</h3><span class="fh-league" style="--c:' + L.color + '">' + esc(L.name) + "</span>" +
        (p.inMatch ? '<span class="fh-act a-fight"><i>⚔️</i>En combat</span>' : "") + '<small>' + (created ? "Joueur depuis " + created : "") + "</small></div></div>" +
        '<div class="fh-stats">' + [["🏅", p.medals.toLocaleString("fr-FR"), "Médailles"], ["🏆", p.top1, "Top 1"], ["⚔️", p.gamesPlayed, "Combats"], ["📈", wr + "%", "Victoires"],
        ["👑", esc(M.name), "Meilleure ligue"], ["🎒", fav, "Équipement favori"]].map(function (s, i) {
          return '<div class="fh-stat" style="--i:' + i + '"><i>' + s[0] + "</i><b>" + s[1] + "</b><small>" + s[2] + "</small></div>";
        }).join("") + "</div></div>";
    }).catch(function (e) { el.innerHTML = '<button type="button" class="fh-x s" data-close>✕</button><div class="fh-empty"><span>⚠️</span>' + esc(e.message) + "</div>"; });
  }

  /* ---------------- messages privés ---------------- */
  function stopDm() { if (S.dm && S.dm.timer) clearInterval(S.dm.timer); S.dm = null; }
  function openDm(f) {
    stopDm();
    var el = sheet('<div class="fh-dmhead"><button type="button" class="fh-ico" data-back>‹</button>' + avatar(f) + '<div class="fh-dmt"><b>' + esc(f.username) + "</b>" + actChip(f) + "</div>" +
      '<button type="button" class="fh-ico" data-call title="Appeler">📞</button></div><div class="fh-msgs" id="fh-msgs"><div class="fh-empty"><span>⏳</span></div></div>' +
      '<div class="fh-lock" id="fh-lock" hidden>🔒 ' + esc(f.username) + " n'a pas autorisé les messages privés.</div>" +
      '<form class="fh-composer" id="fh-comp" autocomplete="off"><input id="fh-dm-in" maxlength="500" placeholder="Écrire un message…"><button type="submit" class="fh-send">➤</button></form>', "chat");
    S.dm = { fid: f.id, name: f.username, last: 0, timer: null, busy: false };
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-back]")) { stopDm(); return openFriend(f.id); }
      if (e.target.closest("[data-call]")) { closeSheet(); startCall(f); }
    });
    $("#fh-comp", el).addEventListener("submit", function (e) {
      e.preventDefault(); var inp = $("#fh-dm-in"), t = inp.value.trim(); if (!t) return; inp.value = "";
      api("/dm/" + f.id, { json: { text: t } }).then(function () { loadDm(false); }).catch(function (er) { inp.value = t; toast(esc(er.message), { icon: "🔒", sound: false }); if (er.code === "not_allowed") lockDm(true); });
    });
    loadDm(true); S.dm.timer = setInterval(function () { loadDm(false); }, 2500);
  }
  function lockDm(on) { var l = $("#fh-lock"), c = $("#fh-comp"); if (l) l.hidden = !on; if (c) c.classList.toggle("locked", on); var i = $("#fh-dm-in"); if (i) i.disabled = on; }
  function loadDm(first) {
    var d = S.dm; if (!d || d.busy) return; d.busy = true;
    api("/dm/" + d.fid + (d.last ? "?after=" + d.last : "")).then(function (r) {
      if (S.dm !== d) return; var box = $("#fh-msgs"); if (!box) return;
      lockDm(!r.allowPrivate);
      if (first) box.innerHTML = "";
      if (first && !r.messages.length) box.innerHTML = '<div class="fh-empty"><span>👋</span>Dis bonjour à ' + esc(d.name) + " !</div>";
      if (!r.messages.length) return;
      var emp = $(".fh-empty", box); if (emp) emp.remove();
      var near = first || box.scrollHeight - box.scrollTop - box.clientHeight < 90;
      r.messages.forEach(function (m) {
        if (m.id <= d.last) return; d.last = m.id;
        var b = document.createElement("div"); b.className = "fh-msg" + (m.mine ? " mine" : "");
        b.innerHTML = '<div class="fh-bub">' + esc(m.text) + "<small>" + fmtTime(m.at) + "</small></div>"; box.appendChild(b);
      });
      if (near) box.scrollTop = box.scrollHeight;
      if (!first) { var f = byId(d.fid); if (f) f.unread = 0; S.unread = S.unread.filter(function (u) { return u.friendId !== d.fid; }); updateBadge(); }
    }).catch(function () {}).then(function () { d.busy = false; });
  }

  /* ---------------- créer un groupe ---------------- */
  function openGroup(f) {
    var rows = S.friends.map(function (x) {
      return '<label class="fh-chk"><input type="checkbox" value="' + esc(x.id) + '"' + (x.id === f.id ? " checked" : "") + ">" + avatar(x) + "<span>" + esc(x.username) + "</span></label>";
    }).join("");
    var el = sheet('<button type="button" class="fh-x s" data-close>✕</button><h3 class="fh-h">👥 Créer un groupe</h3>' +
      '<input class="fh-in" id="fh-gname" maxlength="28" placeholder="Nom du groupe" value="Groupe de ' + esc(me() || "amis") + '">' +
      '<div class="fh-chks">' + rows + '</div><p class="fh-fb" id="fh-fb2"></p><button type="button" class="fh-btn gold full" id="fh-gcreate">✨ Créer le groupe</button>', "wide");
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) return openFriend(f.id);
      if (!e.target.closest("#fh-gcreate")) return;
      var ids = Array.prototype.map.call(el.querySelectorAll("input[type=checkbox]:checked"), function (c) { return c.value; });
      if (!ids.length) return fb("fh-fb2", "Choisis au moins un ami.", true);
      var btn = e.target.closest("#fh-gcreate"); btn.disabled = true;
      fetch("/api/groups", { credentials: "same-origin" }).catch(function () {}).then(function () {
        return api("/group", { json: { friendIds: ids, name: $("#fh-gname").value } });
      }).then(function (d) { closeSheet(); toast("Groupe « " + esc(d.name) + " » créé ! Code : <b>" + esc(d.code) + "</b>", { icon: "🎉", ms: 6500 }); })
        .catch(function (er) { btn.disabled = false; fb("fh-fb2", er.message, true); });
    });
  }

  /* ---------------- réglages ---------------- */
  function openSettings() {
    var el = sheet('<button type="button" class="fh-x s" data-close>✕</button><h3 class="fh-h">⚙️ Réglages des amis</h3>' +
      '<label class="fh-sw"><span><b>💬 Messages et appels privés</b><small>Mes amis peuvent m\'écrire et m\'appeler. Un appel te demande toujours d\'accepter.</small></span><input type="checkbox" id="fh-s1"' + (S.me.allowPrivate ? " checked" : "") + "><i></i></label>" +
      '<label class="fh-sw"><span><b>📺 Spectateurs de mes combats</b><small>Mes amis peuvent regarder mes combats en direct, en vidéo.</small></span><input type="checkbox" id="fh-s2"' + (S.me.allowSpectate ? " checked" : "") + "><i></i></label>" +
      '<div class="fh-card code mini"><small>TON CODE AMI</small><div class="fh-code">' + (esc(S.me.code) || "········") + "</div></div>", "wide");
    var save = function () {
      var v = { allowPrivate: $("#fh-s1").checked, allowSpectate: $("#fh-s2").checked };
      api("/settings", { json: v }).then(function (d) { S.me.allowPrivate = d.allowPrivate; S.me.allowSpectate = d.allowSpectate; toast("Réglages enregistrés", { icon: "✅", sound: false, ms: 1800 }); })
        .catch(function (e) { toast(esc(e.message), { icon: "⚠️", sound: false }); });
    };
    el.addEventListener("change", save);
    el.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeSheet(); });
  }

  /* ---------------- WebRTC commun ---------------- */
  function iceServers() {
    if (S.ice) return Promise.resolve(S.ice);
    return api("/ice").then(function (d) { S.ice = d.iceServers; return S.ice; }).catch(function () { return [{ urls: "stun:stun.l.google.com:19302" }]; });
  }
  function sendSig(to, kind, ctx, data) { return api("/signal", { json: { to: to, kind: kind, ctx: ctx, data: data || null } }); }
  function newPc(ctx, peerId) {
    return iceServers().then(function (servers) {
      var pc = new RTCPeerConnection({ iceServers: servers }), queue = [];
      pc._q = queue; pc._ready = false;
      pc.onicecandidate = function (e) { if (e.candidate) sendSig(peerId, "ice", ctx, e.candidate.toJSON ? e.candidate.toJSON() : e.candidate).catch(function () {}); };
      return pc;
    });
  }
  function addIce(pc, cand) { if (pc._ready) pc.addIceCandidate(cand).catch(function () {}); else pc._q.push(cand); }
  function flushIce(pc) { pc._ready = true; pc._q.splice(0).forEach(function (c) { pc.addIceCandidate(c).catch(function () {}); }); }

  /* ---------------- appels privés ---------------- */
  function callUi() {
    var c = S.call, el = $("#fh-call");
    if (!c) { if (el) el.remove(); ringStop(); return; }
    if (!el) { el = document.createElement("div"); el.id = "fh-call"; document.body.appendChild(el); }
    var f = byId(c.peer.id) || { username: c.peer.name, id: c.peer.id };
    var inc = c.state === "incoming";
    el.className = inc ? "incoming" : "live";
    el.innerHTML = (inc ? '<div class="fh-rings"><i></i><i></i><i></i></div>' : "") + avatar(f, true) +
      '<div class="fh-ci"><b>' + esc(c.peer.name) + "</b><small id=\"fh-cs\">" + (inc ? "t'appelle…" : c.state === "ringing" ? "Appel en cours… en attente de réponse" : c.state === "connecting" ? "Connexion…" : "En appel") + "</small></div>" +
      (inc ? '<div class="fh-cb"><button type="button" class="dec" data-c="dec" aria-label="Refuser">📵</button><button type="button" class="acc" data-c="acc" aria-label="Accepter">📞</button></div>'
        : '<div class="fh-cb">' + (c.state === "live" ? '<button type="button" class="mute' + (c.muted ? " on" : "") + '" data-c="mute" aria-label="Micro">' + (c.muted ? "🔇" : "🎤") + "</button>" : "") +
          '<button type="button" class="dec" data-c="end" aria-label="Raccrocher">📵</button></div>');
    el.onclick = function (e) {
      var b = e.target.closest("[data-c]"); if (!b) return; var k = b.dataset.c;
      if (k === "acc") acceptCall(); else if (k === "dec") declineCall(); else if (k === "end") endCall(true); else if (k === "mute") { c.muted = !c.muted; if (c.stream) c.stream.getAudioTracks().forEach(function (t) { t.enabled = !c.muted; }); callUi(); }
    };
  }
  function startCall(f) {
    if (S.call) return toast("Tu es déjà en appel.", { icon: "📞", sound: false });
    if (!f.online) return toast(esc(f.username) + " est hors ligne.", { icon: "⚫", sound: false });
    if (!f.allowPrivate) return toast(esc(f.username) + " n'a pas activé les appels privés.", { icon: "🔒", sound: false });
    if (!navigator.mediaDevices || !window.RTCPeerConnection) return toast("Ton navigateur ne gère pas les appels.", { icon: "⚠️", sound: false });
    sendSig(f.id, "ring", "call").then(function () {
      S.call = { peer: { id: f.id, name: f.username }, role: "caller", state: "ringing", muted: false, pc: null, stream: null, t0: 0, to: setTimeout(function () { if (S.call && S.call.state === "ringing") { sendSig(f.id, "ring-cancel", "call").catch(function () {}); toast(esc(f.username) + " n'a pas répondu.", { icon: "📞", sound: false }); cleanCall(); } }, 30000) };
      callUi();
    }).catch(function (e) { toast(esc(e.message), { icon: "🔒", sound: false }); });
  }
  function incomingCall(sig) {
    if (S.call || S.watch) { sendSig(sig.from, "decline", "call").catch(function () {}); return; }
    S.call = { peer: { id: sig.from, name: sig.fromName }, role: "callee", state: "incoming", muted: false, pc: null, stream: null, t0: 0, offerQ: null, to: setTimeout(function () { if (S.call && S.call.state === "incoming") declineCall(); }, 30000) };
    ringStart(); callUi();
  }
  function acceptCall() {
    var c = S.call; if (!c || c.state !== "incoming") return; ringStop(); c.state = "connecting"; callUi();
    getMic().then(function (stream) { c.stream = stream; return sendSig(c.peer.id, "accept", "call"); }).then(function () { if (c.offerQ) handleOffer(c, c.offerQ); })
      .catch(function (e) { toast("Micro refusé : autorise-le pour appeler.", { icon: "🎤", sound: false }); sendSig(c.peer.id, "decline", "call").catch(function () {}); cleanCall(); });
  }
  function declineCall() { var c = S.call; if (!c) return; sendSig(c.peer.id, "decline", "call").catch(function () {}); cleanCall(); }
  function getMic() { return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  function callerStart(c) {
    getMic().then(function (stream) {
      c.stream = stream; return newPc("call", c.peer.id);
    }).then(function (pc) {
      c.pc = pc; wireCallPc(c, pc); c.stream.getTracks().forEach(function (t) { pc.addTrack(t, c.stream); });
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o).then(function () { return sendSig(c.peer.id, "offer", "call", { type: o.type, sdp: o.sdp }); }); });
    }).catch(function () { toast("Micro refusé : autorise-le pour appeler.", { icon: "🎤", sound: false }); sendSig(c.peer.id, "hangup", "call").catch(function () {}); cleanCall(); });
  }
  function handleOffer(c, data) {
    newPc("call", c.peer.id).then(function (pc) {
      c.pc = pc; wireCallPc(c, pc); c.stream.getTracks().forEach(function (t) { pc.addTrack(t, c.stream); });
      return pc.setRemoteDescription(data).then(function () { flushIce(pc); return pc.createAnswer(); })
        .then(function (a) { return pc.setLocalDescription(a).then(function () { return sendSig(c.peer.id, "answer", "call", { type: a.type, sdp: a.sdp }); }); });
    }).catch(function () { endCall(true); });
  }
  function wireCallPc(c, pc) {
    pc.ontrack = function (e) {
      var a = $("#fh-audio"); if (!a) { a = document.createElement("audio"); a.id = "fh-audio"; a.autoplay = true; document.body.appendChild(a); }
      a.srcObject = e.streams[0]; a.play().catch(function () {});
    };
    pc.onconnectionstatechange = function () {
      if (!S.call || S.call.pc !== pc) return;
      if (pc.connectionState === "connected" && c.state !== "live") { c.state = "live"; c.t0 = Date.now(); callUi(); tickCallTimer(); }
      if (pc.connectionState === "failed" || pc.connectionState === "closed") { toast("Appel interrompu.", { icon: "📞", sound: false }); endCall(false); }
    };
  }
  function tickCallTimer() {
    var c = S.call; if (!c || c.state !== "live") return; var s = $("#fh-cs"); if (s) s.textContent = "En appel · " + fmtDur((Date.now() - c.t0) / 1000);
    setTimeout(tickCallTimer, 1000);
  }
  function endCall(notify) { var c = S.call; if (!c) return; if (notify) sendSig(c.peer.id, "hangup", "call").catch(function () {}); cleanCall(); }
  function cleanCall() {
    var c = S.call; if (!c) return; clearTimeout(c.to); ringStop();
    try { if (c.pc) c.pc.close(); } catch (e) {} try { if (c.stream) c.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    var a = $("#fh-audio"); if (a) a.remove(); S.call = null; callUi();
  }
  function onCallSignal(sig) {
    var c = S.call;
    if (sig.kind === "ring") return incomingCall(sig);
    if (!c || c.peer.id !== sig.from) return;
    if (sig.kind === "ring-cancel") { toast("Appel manqué de " + esc(c.peer.name), { icon: "📞", sound: false }); return cleanCall(); }
    if (sig.kind === "decline") { toast(esc(c.peer.name) + " a refusé l'appel.", { icon: "📵", sound: false }); return cleanCall(); }
    if (sig.kind === "hangup") { toast("Appel terminé.", { icon: "📞", sound: false }); return cleanCall(); }
    if (sig.kind === "accept" && c.role === "caller") { clearTimeout(c.to); c.state = "connecting"; callUi(); return callerStart(c); }
    if (sig.kind === "offer" && c.role === "callee") { if (c.stream) handleOffer(c, sig.data); else c.offerQ = sig.data; return; }
    if (sig.kind === "answer" && c.pc) { return c.pc.setRemoteDescription(sig.data).then(function () { flushIce(c.pc); }).catch(function () {}); }
    if (sig.kind === "ice" && sig.data) { if (c.pc) addIce(c.pc, sig.data); else (c.iceQ = c.iceQ || []).push(sig.data); }
  }

  /* ---------------- regarder un combat (vidéo en direct) ---------------- */
  function startWatch(f) {
    if (S.watch) return;
    if (!window.RTCPeerConnection) return toast("Ton navigateur ne gère pas la vidéo en direct.", { icon: "⚠️", sound: false });
    var w = S.watch = { peer: { id: f.id, name: f.username }, pc: null, to: null };
    watchUi("Connexion au combat de " + esc(f.username) + "…");
    sendSig(f.id, "watch", "watch").catch(function (e) { toast(esc(e.message), { icon: "📺", sound: false }); cleanWatch(); });
    w.to = setTimeout(function () { if (S.watch === w && !w.live) { toast("Impossible de se connecter au combat.", { icon: "📺", sound: false }); stopWatch(true); } }, 15000);
  }
  function watchUi(msg) {
    var el = $("#fh-watch"), w = S.watch;
    if (!w) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("div"); el.id = "fh-watch";
      el.innerHTML = '<div class="fh-wbar"><span class="fh-live">● LIVE</span><b id="fh-wname"></b><span class="fh-wsp"></span><button type="button" id="fh-wmute">🔇</button><button type="button" id="fh-wx">✕ Quitter</button></div>' +
        '<video id="fh-wvid" playsinline autoplay muted></video><div class="fh-wload" id="fh-wload"><div class="fh-spin"></div><span id="fh-wmsg"></span></div>';
      document.body.appendChild(el);
      $("#fh-wx").onclick = function () { stopWatch(true); };
      $("#fh-wmute").onclick = function () { var v = $("#fh-wvid"); v.muted = !v.muted; this.textContent = v.muted ? "🔇" : "🔊"; };
    }
    $("#fh-wname").textContent = w.peer.name; if (msg) { var m = $("#fh-wmsg"); if (m) m.textContent = msg; }
  }
  function onWatchSignalViewer(sig) {
    var w = S.watch; if (!w || w.peer.id !== sig.from) return;
    if (sig.kind === "watch-deny") { toast(esc(w.peer.name) + " ne peut pas être regardé.", { icon: "📺", sound: false }); return cleanWatch(); }
    if (sig.kind === "hangup") { toast("Le combat de " + esc(w.peer.name) + " est terminé.", { icon: "🏁", sound: false }); return cleanWatch(); }
    if (sig.kind === "offer") {
      newPc("watch", w.peer.id).then(function (pc) {
        w.pc = pc;
        pc.ontrack = function (e) {
          var v = $("#fh-wvid"); if (!v) return; v.srcObject = e.streams[0]; v.play().catch(function () {});
          w.live = true; var l = $("#fh-wload"); if (l) l.style.display = "none"; clearTimeout(w.to);
        };
        pc.onconnectionstatechange = function () { if (S.watch === w && (pc.connectionState === "failed" || pc.connectionState === "closed")) { toast("Le direct s'est arrêté.", { icon: "📺", sound: false }); cleanWatch(); } };
        return pc.setRemoteDescription(sig.data).then(function () { flushIce(pc); return pc.createAnswer(); })
          .then(function (a) { return pc.setLocalDescription(a).then(function () { return sendSig(w.peer.id, "answer", "watch", { type: a.type, sdp: a.sdp }); }); });
      }).catch(function () { cleanWatch(); });
    } else if (sig.kind === "ice" && w.pc) addIce(w.pc, sig.data);
  }
  function stopWatch(notify) { var w = S.watch; if (!w) return; if (notify) sendSig(w.peer.id, "unwatch", "watch").catch(function () {}); cleanWatch(); }
  function cleanWatch() {
    var w = S.watch; if (!w) return; clearTimeout(w.to); try { if (w.pc) w.pc.close(); } catch (e) {} S.watch = null; watchUi();
  }

  /* ----- côté combattant : diffuse le canvas aux amis qui regardent ----- */
  function matchCanvas() { return $(".screen.active canvas"); }
  function startCast(sig) {
    var id = sig.from;
    if (S.casts[id]) return;
    var canvas = matchCanvas(), n = Object.keys(S.casts).length;
    if (computeActivity() !== "fight" || !canvas || !canvas.captureStream || n >= 3 || !S.me.allowSpectate) return sendSig(id, "watch-deny", "watch").catch(function () {});
    var cast = S.casts[id] = { name: sig.fromName, pc: null };
    newPc("watch", id).then(function (pc) {
      cast.pc = pc; var stream = canvas.captureStream(24);
      stream.getTracks().forEach(function (t) { var s = pc.addTrack(t, stream); try { var p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; p.encodings[0].maxBitrate = 1500000; p.encodings[0].scaleResolutionDownBy = Math.max(1, canvas.width / 960); s.setParameters(p).catch(function () {}); } catch (e) {} });
      pc.onconnectionstatechange = function () { if (pc.connectionState === "failed" || pc.connectionState === "closed") dropCast(id, false); };
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o).then(function () { return sendSig(id, "offer", "watch", { type: o.type, sdp: o.sdp }); }); });
    }).catch(function () { dropCast(id, true); });
  }
  function dropCast(id, notify) { var c = S.casts[id]; if (!c) return; try { if (c.pc) c.pc.close(); } catch (e) {} delete S.casts[id]; if (notify) sendSig(id, "hangup", "watch").catch(function () {}); }
  function onWatchSignalHost(sig) {
    if (sig.kind === "watch") { startCast(sig); toast("📺 <b>" + esc(sig.fromName) + "</b> regarde ton combat", { icon: "👁️", sound: false, ms: 2600 }); return; }
    var c = S.casts[sig.from]; if (!c) return;
    if (sig.kind === "unwatch" || sig.kind === "hangup") return dropCast(sig.from, false);
    if (sig.kind === "answer" && c.pc) return c.pc.setRemoteDescription(sig.data).then(function () { flushIce(c.pc); }).catch(function () {});
    if (sig.kind === "ice" && c.pc) addIce(c.pc, sig.data);
  }

  /* ---------------- activité ---------------- */
  function computeActivity() {
    if (S.forced) return S.forced;
    var a = $(".screen.active"), id = a ? a.id : "";
    if (id === "screen-match" || id === "screen-laser-match") return "fight";
    if (S.call && S.call.state !== "incoming") return "call";
    var bm = $("#box-modal.show"); if (bm) return "box";
    var gp = document.querySelector("#panel-teams.open, [id*='group'].open, [id*='groupe'].open"); if (gp) return "group";
    return "lobby";
  }
  function currentMode() {
    var a = $(".screen.active"); if (a && a.id === "screen-laser-match") return "laser";
    var m = typeof APP !== "undefined" && APP.matchMode; return MODE_ICON[m] ? m : "frappe";
  }
  function reportActivity(force) {
    if (!loggedIn()) return;
    var act = computeActivity(), mode = act === "fight" ? currentMode() : "", key = act + ":" + mode, now = Date.now();
    if (!force && key === S.lastAct && now - S.lastActAt < 12000) return;
    S.lastAct = key; S.lastActAt = now;
    api("/status", { json: { activity: act, mode: mode } }).catch(function () {});
    if (act !== "fight") Object.keys(S.casts).forEach(function (id) { dropCast(id, true); });
  }

  /* ---------------- boucle principale ---------------- */
  function handleSignals(list) {
    list.forEach(function (sig) {
      if (sig.kind === "toast") return toast(esc((sig.data && sig.data.text) || ""), { icon: "👥", ms: 6000 });
      if (sig.ctx === "watch") {
        var k = sig.kind, asViewer = S.watch && S.watch.peer.id === sig.from, asHost = !!S.casts[sig.from];
        if (k === "watch" || k === "unwatch" || k === "answer") return onWatchSignalHost(sig);
        if (k === "offer" || k === "watch-deny") return onWatchSignalViewer(sig);
        return asViewer ? onWatchSignalViewer(sig) : asHost ? onWatchSignalHost(sig) : null;
      }
      onCallSignal(sig);
    });
  }
  function poll(full) {
    if (!loggedIn()) return;
    api("/poll" + (full ? "?full=1" : "")).then(function (d) {
      if (d.requests) {
        var fresh = d.requests.filter(function (r) { return !S.seen[r.id]; });
        d.requests.forEach(function (r) { S.seen[r.id] = 1; });
        if (S.loaded && fresh.length) fresh.slice(0, 3).forEach(function (r) {
          toast("<b>" + esc(r.username) + "</b> t'a ajouté en ami !", { icon: "👥", ms: 9000, actions: [["Accepter", function () { api("/api/friends/accept/" + r.id, { json: {} }).then(function () { refresh(); toast("Nouvel ami ajouté ! 🎉", { icon: "✅" }); }).catch(function (e) { toast(esc(e.message), { icon: "⚠️", sound: false }); }); }, "gold"], ["Voir", function () { openPanel(); setTab("req"); }]] });
        });
        try { localStorage.setItem("fh_seen", JSON.stringify(Object.keys(S.seen).slice(-60))); } catch (e) {}
        S.requests = d.requests;
      }
      if (d.unread) {
        d.unread.forEach(function (u) {
          var old = S.unread.filter(function (x) { return x.friendId === u.friendId; })[0];
          if (S.loaded && (!old || u.n > old.n) && !(S.dm && S.dm.fid === u.friendId)) toast("💬 <b>" + esc(u.username) + "</b> t'a écrit", { icon: "💬", ms: 4200, actions: [["Répondre", function () { openPanel(); var f = byId(u.friendId); if (f) openDm(f); }, "gold"]] });
        });
        S.unread = d.unread;
      }
      updateBadge(); if (S.open) { var n = $("#fh-reqn"); if (n) { n.hidden = !S.requests.length; n.textContent = S.requests.length; } if (S.tab === "req") renderReq(); }
      if (d.signals && d.signals.length) handleSignals(d.signals);
    }).catch(function () {});
  }
  function refresh() {
    if (!loggedIn()) return Promise.resolve();
    return Promise.all([api("/list"), api("/me")]).then(function (r) {
      S.friends = r[0].friends; S.me = { code: r[1].code, allowPrivate: r[1].allowPrivate, allowSpectate: r[1].allowSpectate }; S.loaded = true;
      var un = {}; S.friends.forEach(function (f) { if (f.unread) un[f.id] = f.unread; }); S.unread = S.unread.length ? S.unread : S.friends.filter(function (f) { return f.unread; }).map(function (f) { return { friendId: f.id, username: f.username, n: f.unread }; });
      if (S.open && sheetEl && sheetEl.hidden) render(); updateBadge();
    }).catch(function (e) {
      S.loaded = true; if (S.open && mainEl) mainEl.innerHTML = '<div class="fh-empty"><span>⚠️</span>' + esc(e.message) + "</div>";
    });
  }
  function tick() {
    S.tickN++;
    placeButton(); ensureFab();
    if (!loggedIn()) return;
    var fast = !!(S.call || S.watch || Object.keys(S.casts).length);
    var hidden = document.hidden;
    if (fast || (S.tickN % (hidden ? 10 : 4) === 0)) poll(S.tickN % 4 === 0);
    if (S.tickN % 2 === 0) reportActivity(false);
    if (S.open && S.tickN % 8 === 0 && sheetEl && sheetEl.hidden) refresh();
    if (S.tickN % 30 === 0 && !S.open) refresh();
  }

  /* ---------------- démarrage ---------------- */
  function init() {
    try { S.sort = localStorage.getItem("fh_sort") || "fav"; (JSON.parse(localStorage.getItem("fh_seen") || "[]") || []).forEach(function (id) { S.seen[id] = 1; }); } catch (e) {}
    new MutationObserver(function () { placeButton(); }).observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 1000);
    setTimeout(function () { if (loggedIn()) { refresh().then(function () { poll(true); reportActivity(true); }); } }, 1500);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.open) { if (sheetEl && !sheetEl.hidden) closeSheet(); else closePanel(); } });
  }
  window.TrugoFriends = {
    open: openPanel, close: closePanel, refresh: refresh,
    setActivity: function (a) { S.forced = a || null; reportActivity(true); },   // ex. TrugoFriends.setActivity('team')
    _state: S
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
