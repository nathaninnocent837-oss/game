/* ============ TRUGO — Tournois + classement podium (trn.js) ============
 * Chargé automatiquement par lobby-extras.js. Serveur : routes/tournaments.js (/api/auth/trn/*).
 *  - onglet ⭐ Tournois du rail : liste + recherche + code, création, détail (3 phases), stats
 *  - un tournoi où l'on est inscrit devient un mode de jeu (carte dans le panneau des modes)
 *  - pendant un combat de tournoi : animations de kill et de montée de rang, équipements bannis
 *  - onglet 🏆 Classement du rail + classement médailles / ligues amélioré (podium)
 */
(function () {
  'use strict';
  if (window.TrugoTrn) return;
  var API = '/api/auth/trn';
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, r) { return (r || document).querySelector(s); };
  var QA = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function user() { try { return String(APP.username || ''); } catch (_) { return ''; } }
  function toast(t) { try { Shop.toast(t); } catch (_) {} }
  function bal() { try { return Shop.bal(); } catch (_) { return { coins: 0, boxes: 0 }; } }
  function api(path, body) {
    return fetch(API + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Erreur serveur'); return j; }); });
  }
  var EQ = [['ice', '❄️', 'Glace'], ['fog', '🌫️', 'Brouillard'], ['heal', '💚', 'Soin'], ['cow', '🐄', 'Vache'], ['bolt', '⚡', 'Foudre'], ['mortar', '🎯', 'Mortier'], ['dancing', '💃', 'Dancing'], ['nightark', '🌙', 'Nightark'], ['bluwer', '🔵', 'Bluwer'], ['animo', '🐆', 'Animo'], ['archi', '🧨', 'Archi bombé'], ['conceric', '🎤', 'Conceric'], ['invisible', '👻', 'Invisible']];
  var EQI = {}; EQ.forEach(function (e) { EQI[e[0]] = e; });
  var MODE = { random: ['🎲', 'Aléatoire'], frappe: ['⚔️', 'Frappe Dolling'], couronne: ['👑', 'Couronne Hunter'], maxitrone: ['🏰', 'Maxitrone'] };
  var PH = { prep: ['🟢', 'Inscriptions', '#35e07a'], attack: ['🔥', 'Combats', '#ff7a2d'], final: ['🏁', 'Finale', '#ffd23f'], done: ['✅', 'Terminé', '#9aa7c7'] };
  var skew = 0;
  function nowMs() { return Date.now() + skew; }
  function fmt(ms) { ms = Math.max(0, Math.floor(ms / 1000)); var h = Math.floor(ms / 3600), m = Math.floor(ms % 3600 / 60), s = ms % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function rwText(r) { var o = []; if (r && r.boxes) o.push('📦' + r.boxes); if (r && r.coins) o.push('🪙' + r.coins); return o.join(' ') || '—'; }
  function setSkew(t) { if (t && t.now) skew = Date.parse(t.now) - Date.now(); }

  /* ======================= état partagé ======================= */
  var S = { list: [], mine: [], selKey: function () { return 'trugo_trn_sel_' + user(); } };
  function sel() { try { return localStorage.getItem(S.selKey()) || null; } catch (_) { return null; } }
  function setSel(id) { try { if (id) localStorage.setItem(S.selKey(), String(id)); else localStorage.removeItem(S.selKey()); } catch (_) {} }
  function selected() { var id = sel(); if (!id) return null; return S.mine.filter(function (t) { return String(t.id) === id; })[0] || null; }
  function refreshMine() {
    if (!user()) return Promise.resolve();
    return api('/list').then(function (d) { if (d.tournaments[0]) setSkew(d.tournaments[0]); S.list = d.tournaments; S.mine = d.tournaments.filter(function (t) { return t.joined && t.phase !== 'done'; }); if (sel() && !selected()) setSel(null); }).catch(function () {});
  }
  setInterval(refreshMine, 30000); setTimeout(refreshMine, 4000);

  /* ======================= page Tournois ======================= */
  var page = null, view = 'hub', cur = null, timer = 0, pollT = 0;
  function close() { if (!page) return; clearInterval(timer); clearInterval(pollT); var p = page; page = null; p.classList.add('out'); setTimeout(function () { p.remove(); }, 250); }
  function open() {
    if (page) return;
    try { TrugoLobby2.closeAllPanels(); } catch (_) {}
    page = document.createElement('div'); page.id = 'tn';
    page.innerHTML = '<div class="tn-bg"><i></i><i></i><i></i></div><div class="tn-top"><button type="button" class="tn-x" aria-label="Fermer">✕</button><div class="tn-title"><span class="tn-star">⭐</span><b>TOURNOIS</b></div><nav class="tn-nav"><button data-v="hub" class="on">🏟️ Tournois</button><button data-v="create">➕ Créer</button></nav></div><div class="tn-body" id="tn-body"></div>';
    document.body.appendChild(page);
    Q('.tn-x', page).addEventListener('click', close);
    Q('.tn-nav', page).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; go(b.dataset.v); });
    timer = setInterval(tick, 1000);
    requestAnimationFrame(function () { page.classList.add('in'); });
    go('hub');
  }
  function go(v, arg) {
    view = v; if (!page) return; clearInterval(pollT);
    QA('.tn-nav button', page).forEach(function (b) { b.classList.toggle('on', b.dataset.v === v || (v === 'detail' && b.dataset.v === 'hub') || (v === 'stats' && b.dataset.v === 'hub')); });
    if (v === 'hub') hub(); else if (v === 'create') create(); else if (v === 'detail') detail(arg); else if (v === 'stats') stats(arg);
    var b = $('tn-body'); if (b) b.scrollTop = 0;
  }
  function tick() {
    QA('[data-cd]', page || document).forEach(function (e) { var t = Date.parse(e.dataset.cd) - nowMs(); e.textContent = fmt(t); });
    if (view === 'detail' && cur) {   /* changement de phase automatique */
      var ph = phaseNow(cur); if (ph !== cur.phase && !tick._r) { tick._r = 1; detail(cur.id, true); setTimeout(function () { tick._r = 0; }, 1500); }
    }
  }
  function phaseNow(t) { if (t.phase === 'done') return 'done'; var n = nowMs(); if (n < Date.parse(t.prepEndsAt)) return 'prep'; if (n < Date.parse(t.attackEndsAt)) return 'attack'; return 'final'; }
  function body() { return $('tn-body'); }
  function badge(t) { var p = PH[phaseNow(t)] || PH.done; return '<span class="tn-badge" style="--c:' + p[2] + '">' + p[0] + ' ' + p[1] + '</span>'; }
  function cdOf(t) { var ph = phaseNow(t); if (ph === 'prep') return 'Début dans <b data-cd="' + t.prepEndsAt + '"></b>'; if (ph === 'attack') return 'Fin dans <b data-cd="' + t.attackEndsAt + '"></b>'; if (ph === 'final') return 'En attente de l’hôte'; return 'Terminé'; }

  /* ---- hub : récompenses, code, recherche, liste ---- */
  function hub() {
    body().innerHTML = '<div id="tn-rew"></div><div class="tn-bar"><div class="tn-search"><span>🔎</span><input id="tn-q" placeholder="Rechercher un tournoi, un hôte…" maxlength="40"></div><div class="tn-code"><input id="tn-c" placeholder="CODE" maxlength="8"><button type="button" id="tn-cj">Rejoindre</button></div></div><div id="tn-list" class="tn-list"><div class="tn-empty">Chargement…</div></div>';
    var q = $('tn-q'), t0;
    function load() { api('/list?q=' + encodeURIComponent(q.value.trim())).then(function (d) { if (d.tournaments[0]) setSkew(d.tournaments[0]); renderList(d.tournaments); if (!q.value.trim()) { S.list = d.tournaments; S.mine = d.tournaments.filter(function (t) { return t.joined && t.phase !== 'done'; }); } }).catch(function (e) { $('tn-list').innerHTML = '<div class="tn-empty">' + esc(e.message) + '</div>'; }); }
    q.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(load, 250); });
    $('tn-cj').addEventListener('click', function () { var c = $('tn-c').value.trim(); if (!c) return; api('/join', { code: c }).then(function (d) { toast('⭐ Inscrit à ' + d.tournament.name); refreshMine(); go('detail', d.tournament.id); }).catch(function (e) { toast('⚠️ ' + e.message); }); });
    load(); pollT = setInterval(load, 12000); rewards();
  }
  function renderList(list) {
    var el = $('tn-list'); if (!el) return;
    if (!list.length) { el.innerHTML = '<div class="tn-empty">🏟️<br>Aucun tournoi pour le moment.<br><small>Crée le premier avec « ➕ Créer ».</small></div>'; return; }
    el.innerHTML = list.map(function (t) {
      var m = MODE[t.mode] || MODE.frappe, ph = phaseNow(t);
      return '<article class="tn-card" data-id="' + t.id + '" style="--c:' + (PH[ph] || PH.done)[2] + '"><div class="tn-card-h"><span class="tn-ico">' + m[0] + '</span><div><h3>' + esc(t.name) + '</h3><small>par ' + esc(t.host) + ' · ' + m[1] + '</small></div>' + badge(t) + '</div>' +
        '<div class="tn-card-m"><span>👥 ' + t.players + '/' + t.max + '</span><span>🥇 ' + rwText(t.rewards.p1) + '</span>' + (t.plus ? '<span class="pl">✨ Trugo+</span>' : '') + (t.banned.length ? '<span>🚫 ' + t.banned.length + '</span>' : '') + '<span class="cd">' + cdOf(t) + '</span></div>' +
        '<div class="tn-card-b">' + (t.joined ? '<em>✓ Inscrit</em>' : '') + '<button type="button" class="tn-btn">' + (t.joined ? 'Ouvrir' : (ph === 'prep' ? 'Voir / S’inscrire' : 'Voir')) + '</button></div></article>';
    }).join('');
    QA('.tn-card', el).forEach(function (c) { c.addEventListener('click', function () { go('detail', +c.dataset.id); }); });
  }
  function rewards() {
    api('/rewards/mine').then(function (d) {
      var el = $('tn-rew'); if (!el || !d.rewards.length) return;
      el.innerHTML = d.rewards.map(function (r) { return '<div class="tn-win"><span>🏆</span><div><b>Récompense — ' + esc(r.name) + '</b><small>' + ['', '🥇 1re place', '🥈 2e place', '🥉 3e place'][r.place] + ' : ' + rwText(r) + (r.plus ? ' · ✨ Trugo+ 1 semaine' : '') + '</small></div><button type="button" class="tn-btn gold" data-id="' + r.id + '">Récupérer</button></div>'; }).join('');
      QA('.tn-btn', el).forEach(function (b) { b.addEventListener('click', function () { api('/rewards/' + b.dataset.id + '/claim', {}).then(function (d) { var r = d.reward; try { if (r.boxes) Shop.addBoxes(r.boxes); if (r.coins) Shop.addCoins(r.coins); Shop.sfx('fanfare'); Shop.burst(innerWidth / 2, innerHeight / 3, ['🏆', '⭐', '🪙', '📦'], 26); } catch (_) {} toast('🏆 Récompense récupérée : ' + rwText(r) + (r.plus ? ' · Trugo+ activé sous peu' : '')); rewards(); try { if (r.plus) TrugoLobby2.grantPoll && TrugoLobby2.grantPoll(); } catch (_) {} }).catch(function (e) { toast('⚠️ ' + e.message); }); }); });
      if (!d.rewards.length) el.innerHTML = '';
    }).catch(function () {});
  }

  /* ---- création ---- */
  function create() {
    var b = bal(), plusOk = false; try { plusOk = Shop.hasPlus(); } catch (_) {}
    var f = { mode: 'frappe', prep: 10, max: 20, bots: 0, banned: {}, r: { p1: { boxes: 0, coins: 0 }, p2: { boxes: 0, coins: 0 }, p3: { boxes: 0, coins: 0 } }, plus: false };
    body().innerHTML = '<div class="tn-form"><div class="tn-fs"><h4>1 · Nom</h4><input id="tf-name" maxlength="32" placeholder="Ex. Coupe des champions"></div>' +
      '<div class="tn-fs"><h4>2 · Mode de jeu</h4><div class="tn-chips" id="tf-mode">' + Object.keys(MODE).map(function (k) { return '<button type="button" data-v="' + k + '"' + (k === f.mode ? ' class="on"' : '') + '>' + MODE[k][0] + ' ' + MODE[k][1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="tn-fs"><h4>3 · Temps</h4><div class="tn-chips" id="tf-prep"><button type="button" data-v="10" class="on">⏱️ Préparation 10 min</button><button type="button" data-v="30">⏱️ Préparation 30 min</button></div><small>Puis phase d’attaque d’<b>1 heure</b> (les kills font le classement), puis finale.</small></div>' +
      '<div class="tn-fs"><h4>4 · Joueurs : <b id="tf-maxv">20</b></h4><input type="range" id="tf-max" min="2" max="100" value="20"><h4>Bots : <b id="tf-botv">0</b></h4><input type="range" id="tf-bots" min="0" max="19" value="0"><small>Les bots comptent dans le nombre de joueurs (ils remplissent le tableau).</small></div>' +
      '<div class="tn-fs"><h4>5 · Récompenses <small class="av">Tu as 📦 ' + b.boxes + ' · 🪙 ' + b.coins + ' (déduits à la validation)</small></h4><div id="tf-rw"></div>' +
      '<label class="tn-sw' + (plusOk ? '' : ' off') + '"><input type="checkbox" id="tf-plus"' + (plusOk ? '' : ' disabled') + '><span>✨ Offrir <b>Trugo+ pendant 1 semaine</b> aux 3 premiers</span><small>' + (plusOk ? 'Il faut au moins 4 joueurs réels. 1 tournoi de ce type par jour.' : 'Réservé aux hôtes qui ont le Trugo+.') + '</small></label></div>' +
      '<div class="tn-fs"><h4>6 · Équipements bannis <small class="av" id="tf-bn">aucun</small></h4><div class="tn-chips eq" id="tf-ban">' + EQ.map(function (e) { return '<button type="button" data-v="' + e[0] + '" title="' + e[2] + '"><span>' + e[1] + '</span><i>' + e[2] + '</i></button>'; }).join('') + '</div></div>' +
      '<button type="button" class="tn-big" id="tf-go">⭐ CRÉER LE TOURNOI</button></div>';
    function single(id, key) { $(id).addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; QA('button', $(id)).forEach(function (y) { y.classList.toggle('on', y === x); }); f[key] = key === 'prep' ? +x.dataset.v : x.dataset.v; }); }
    single('tf-mode', 'mode'); single('tf-prep', 'prep');
    var mx = $('tf-max'), bt = $('tf-bots');
    mx.addEventListener('input', function () { f.max = +mx.value; $('tf-maxv').textContent = f.max; bt.max = Math.max(0, f.max - 1); if (+bt.value > +bt.max) bt.value = bt.max; f.bots = +bt.value; $('tf-botv').textContent = f.bots; });
    bt.addEventListener('input', function () { f.bots = +bt.value; $('tf-botv').textContent = f.bots; });
    $('tf-ban').addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; var k = x.dataset.v; f.banned[k] = !f.banned[k]; x.classList.toggle('on', !!f.banned[k]); var n = Object.keys(f.banned).filter(function (k2) { return f.banned[k2]; }); $('tf-bn').textContent = n.length ? n.length + ' banni(s)' : 'aucun'; });
    function used(key) { return ['p1', 'p2', 'p3'].reduce(function (a, p) { return a + f.r[p][key]; }, 0); }
    function drawRw() {
      $('tf-rw').innerHTML = [['p1', '🥇', '1re place'], ['p2', '🥈', '2e place'], ['p3', '🥉', '3e place']].map(function (p) {
        return '<div class="tn-rw"><span class="m">' + p[1] + '</span><em>' + p[2] + '</em><div class="st" data-p="' + p[0] + '" data-k="boxes"><button type="button" data-d="-1">−</button><b>📦 ' + f.r[p[0]].boxes + '</b><button type="button" data-d="1">+</button></div><div class="st" data-p="' + p[0] + '" data-k="coins"><button type="button" data-d="-1">−</button><b>🪙 ' + f.r[p[0]].coins + '</b><button type="button" data-d="1">+</button></div></div>';
      }).join('');
      QA('#tf-rw .st').forEach(function (st) { st.addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; var p = st.dataset.p, k = st.dataset.k, step = k === 'boxes' ? 1 : 50, d = +x.dataset.d * step, nv = f.r[p][k] + d; if (nv < 0) return; if (used(k) + d > (k === 'boxes' ? b.boxes : b.coins)) { toast('⚠️ Tu n’as pas assez de ' + (k === 'boxes' ? 'boîtes' : 'pièces') + '.'); return; } f.r[p][k] = nv; drawRw(); }); });
    }
    drawRw();
    $('tf-go').addEventListener('click', function () {
      var name = $('tf-name').value.trim(); if (name.length < 3) { toast('⚠️ Donne un nom d’au moins 3 caractères.'); $('tf-name').focus(); return; }
      var banned = Object.keys(f.banned).filter(function (k) { return f.banned[k]; }), btn = this; btn.disabled = true;
      api('/create', { name: name, mode: f.mode, prep: f.prep, max: f.max, bots: f.bots, banned: banned, rewards: f.r, plus: plusOk && $('tf-plus').checked }).then(function (d) {
        try { Shop.sfx('fanfare'); Shop.burst(innerWidth / 2, innerHeight / 3, ['⭐', '🏆', '🎉'], 24); } catch (_) {}
        toast('⭐ Tournoi créé ! Code : ' + d.tournament.code); refreshMine(); go('detail', d.tournament.id);
      }).catch(function (e) { btn.disabled = false; toast('⚠️ ' + e.message); });
    });
  }

  /* ---- détail ---- */
  function detail(id, quiet) {
    if (!quiet) body().innerHTML = '<div class="tn-empty">Chargement…</div>';
    api('/' + id).then(function (d) {
      setSkew(d.tournament); cur = d.tournament; var t = cur, ph = phaseNow(t), m = MODE[t.mode] || MODE.frappe;
      var steps = ['prep', 'attack', 'final'].map(function (k, i) { var st = ph === 'done' || ['prep', 'attack', 'final'].indexOf(ph) > i ? 'ok' : (ph === k ? 'now' : ''); return '<li class="' + st + '"><i>' + (i + 1) + '</i><b>' + ['Préparation', 'Attaque', 'Finale'][i] + '</b><small>' + ['Inscriptions', 'Les kills font le classement', 'Classement & récompenses'][i] + '</small></li>'; }).join('');
      var top = d.board.slice(0, 3), pod = '';
      if (top.length) pod = '<div class="tn-pod">' + [1, 0, 2].map(function (i) { var p = top[i]; if (!p) return '<div></div>'; return '<div class="pp p' + (i + 1) + (p.me ? ' me' : '') + '"><span class="av">' + ['🥇', '🥈', '🥉'][i] + '</span><b>' + esc(p.username) + '</b><small>' + p.kills + ' kills</small><div class="bar"></div></div>'; }).join('') + '</div>';
      var rows = d.board.map(function (p) { return '<li class="' + (p.me ? 'me' : '') + (p.bot ? ' bot' : '') + '"><span class="r">#' + p.rank + '</span><span class="n">' + esc(p.username) + '</span><span class="k">⚔️ ' + p.kills + '</span></li>'; }).join('');
      var acts = '';
      if (ph === 'prep') acts = t.joined ? (t.isHost ? '<button class="tn-btn red" id="ta-cancel">Annuler le tournoi</button>' : '<button class="tn-btn red" id="ta-leave">Quitter</button>') : '<button class="tn-btn gold" id="ta-join">⭐ S’inscrire</button>';
      if (ph === 'attack' && t.joined) acts = '<button class="tn-btn gold" id="ta-play">▶ JOUER CE TOURNOI</button>';
      if (ph === 'final' && t.isHost) acts = '<button class="tn-btn gold big" id="ta-ok">✔ OK — valider le tournoi</button>';
      if (ph === 'final' && !t.isHost) acts = '<span class="tn-note">⏳ L’hôte doit valider le tournoi…</span>';
      body().innerHTML = '<div class="tn-det"><aside><div class="tn-head"><span class="tn-ico big">' + m[0] + '</span><div><h2>' + esc(t.name) + '</h2><small>par ' + esc(t.host) + ' · ' + m[1] + '</small></div></div>' +
        '<div class="tn-codebox"><small>CODE</small><b id="tn-code">' + esc(t.code) + '</b><button type="button" id="tn-copy">Copier</button></div><div class="tn-cdbig">' + badge(t) + '<span class="cdv">' + cdOf(t) + '</span></div><ol class="tn-steps">' + steps + '</ol>' +
        '<div class="tn-info"><span>👥 ' + t.players + '/' + t.max + (t.bots ? ' (dont ' + t.bots + ' bots)' : '') + '</span><span>🥇 ' + rwText(t.rewards.p1) + '</span><span>🥈 ' + rwText(t.rewards.p2) + '</span><span>🥉 ' + rwText(t.rewards.p3) + '</span>' + (t.plus ? '<span class="pl">✨ Trugo+ 1 semaine (top 3)</span>' : '') + '</div>' +
        (t.banned.length ? '<div class="tn-ban">🚫 Bannis : ' + t.banned.map(function (k) { return (EQI[k] || [0, '❔'])[1] + ' ' + (EQI[k] || [0, 0, k])[2]; }).join(' · ') + '</div>' : '') +
        '<div class="tn-acts">' + acts + '<button type="button" class="tn-btn" id="ta-stats">📊 Stats</button></div></aside>' +
        '<section><div class="tn-lbh"><h3>🏁 Classement</h3>' + (d.me ? '<span class="mine">Toi : <b>#' + d.me.rank + '</b> · ' + d.me.kills + ' kills</span>' : '') + '</div>' + pod + '<ol class="tn-lb">' + rows + '</ol></section></div>';
      var bk = Q('.tn-det section'); void bk;
      function on(i, fn) { var e = $(i); if (e) e.addEventListener('click', fn); }
      on('tn-copy', function () { try { navigator.clipboard.writeText(t.code); toast('📋 Code copié : ' + t.code); } catch (_) { toast('Code : ' + t.code); } });
      on('ta-join', function () { api('/join', { id: t.id }).then(function () { toast('⭐ Inscrit !'); refreshMine(); detail(t.id); }).catch(function (e) { toast('⚠️ ' + e.message); }); });
      on('ta-leave', function () { api('/leave', { id: t.id }).then(function () { toast('Tu as quitté le tournoi.'); if (sel() === String(t.id)) setSel(null); refreshMine(); go('hub'); }).catch(function (e) { toast('⚠️ ' + e.message); }); });
      on('ta-cancel', function () { if (!confirm('Annuler ce tournoi ?')) return; api('/' + t.id + '/cancel', {}).then(function () { toast('Tournoi annulé.'); refreshMine(); go('hub'); }).catch(function (e) { toast('⚠️ ' + e.message); }); });
      on('ta-stats', function () { go('stats', t.id); });
      on('ta-play', function () { setSel(t.id); toast('⭐ Mode tournoi sélectionné : appuie sur JOUER'); close(); });
      on('ta-ok', function () { validate(t, d); });
      if (ph === 'attack' || ph === 'prep') { clearInterval(pollT); pollT = setInterval(function () { if (view === 'detail') detail(t.id, true); }, 8000); }
    }).catch(function (e) { body().innerHTML = '<div class="tn-empty">' + esc(e.message) + '</div>'; });
  }
  function validate(t, d) {
    var b = bal(), left = { boxes: b.boxes, coins: b.coins }, paid = {}, lines = [], names = d.board.slice(0, 3);
    ['p1', 'p2', 'p3'].forEach(function (p, i) {
      var w = names[i], r = t.rewards[p] || { boxes: 0, coins: 0 }, bx = Math.min(r.boxes, left.boxes), cn = Math.min(r.coins, left.coins);
      if (!w || w.bot) { paid[p] = { boxes: 0, coins: 0 }; lines.push(['🥇', '🥈', '🥉'][i] + ' ' + (w ? esc(w.username) : '—') + ' : pas de récompense (bot)'); return; }
      left.boxes -= bx; left.coins -= cn; paid[p] = { boxes: bx, coins: cn };
      lines.push(['🥇', '🥈', '🥉'][i] + ' <b>' + esc(w.username) + '</b> : ' + rwText(paid[p]) + (bx < r.boxes || cn < r.coins ? ' <em>(réduit : pas assez dans ton inventaire)</em>' : '') + (t.plus ? ' · ✨' : ''));
    });
    var o = document.createElement('div'); o.className = 'tn-modal';
    o.innerHTML = '<div class="tn-mbox"><h3>🏆 Valider le tournoi</h3><p>Les récompenses suivantes seront <b>déduites de ton inventaire</b> :</p><ul>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul><div class="row"><button class="tn-btn" id="tm-c">Retour</button><button class="tn-btn gold" id="tm-ok">OK — valider</button></div></div>';
    document.body.appendChild(o);
    $('tm-c').addEventListener('click', function () { o.remove(); });
    $('tm-ok').addEventListener('click', function () {
      this.disabled = true;
      api('/' + t.id + '/finish', { paid: paid }).then(function (r) {
        var pb = 0, pc = 0; ['p1', 'p2', 'p3'].forEach(function (p) { pb += paid[p].boxes; pc += paid[p].coins; });
        try { if (pb) Shop.addBoxes(-pb); if (pc) Shop.addCoins(-pc); Shop.sfx('fanfare'); Shop.burst(innerWidth / 2, innerHeight / 3, ['🏆', '🎉', '⭐'], 30); } catch (_) {}
        o.remove(); toast('🏆 Tournoi validé — vainqueurs : ' + r.winners.join(', ')); if (sel() === String(t.id)) setSel(null); refreshMine(); detail(t.id);
      }).catch(function (e) { o.remove(); toast('⚠️ ' + e.message); });
    });
  }

  /* ---- stats globales + par joueur ---- */
  function stats(id) {
    body().innerHTML = '<div class="tn-empty">Chargement…</div>';
    api('/' + id + '/stats').then(function (d) {
      var g = d.global, mx = g.equip.length ? g.equip[0].n : 1;
      body().innerHTML = '<div class="tn-st"><button type="button" class="tn-btn" id="ts-back">‹ Retour</button><h3>📊 Stats du tournoi</h3>' +
        '<div class="tn-tiles"><div><b>' + g.players + '</b><small>Joueurs</small></div><div><b>' + g.kills + '</b><small>Éliminations</small></div><div><b>' + g.matches + '</b><small>Combats</small></div><div><b>' + g.avgKills + '</b><small>Kills / combat</small></div></div>' +
        '<h4>🎒 Équipements les plus utilisés</h4><div class="tn-eqb">' + (g.equip.length ? g.equip.map(function (e) { var q = EQI[e.item] || [0, '❔', e.item]; return '<div><span>' + q[1] + ' ' + q[2] + '</span><u><i style="width:' + Math.round(e.n / mx * 100) + '%"></i></u><b>' + e.n + '</b></div>'; }).join('') : '<small>Aucune donnée pour l’instant.</small>') + '</div>' +
        '<h4>👤 Stats des joueurs</h4><div class="tn-tw"><table><thead><tr><th>#</th><th>Joueur</th><th>Kills</th><th>Combats</th><th>Moy.</th><th>Meilleur rang</th><th>Équipements</th></tr></thead><tbody>' +
        d.players.map(function (p) { return '<tr class="' + (p.bot ? 'bot' : '') + '"><td>' + p.rank + '</td><td>' + esc(p.username) + '</td><td>' + p.kills + '</td><td>' + p.matches + '</td><td>' + p.avg + '</td><td>' + (p.bestRank ? '#' + p.bestRank : '—') + '</td><td>' + (p.equip.map(function (e) { return (EQI[e.item] || [0, '❔'])[1] + '×' + e.n; }).join(' ') || '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      $('ts-back').addEventListener('click', function () { go('detail', id); });
    }).catch(function (e) { body().innerHTML = '<div class="tn-empty">' + esc(e.message) + '</div>'; });
  }

  /* ======================= pendant un combat de tournoi ======================= */
  var M = null, board = { others: [], mine: 0, t: 0 }, fx = null;
  function playClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('#lv2-play, #btn-play, #btn-ranked') : null; if (!b) return;
    var t = selected(); M = null; if (!t) return;
    var ph = phaseNow(t);
    if (ph !== 'attack') { e.stopImmediatePropagation(); e.preventDefault(); toast(ph === 'prep' ? '⭐ ' + t.name + ' : début dans ' + fmt(Date.parse(t.prepEndsAt) - nowMs()) : '⭐ ' + t.name + ' : les combats sont terminés'); return; }
    M = { id: t.id, name: t.name, banned: t.banned || [], equip: [], last: 0, kills: 0, rank: 0 };
    board = { others: [], mine: 0, t: 0 }; fetchBoard();
  }
  document.addEventListener('click', playClick, true);
  function fetchBoard() { if (!M) return; api('/' + M.id).then(function (d) { if (!M) return; board.others = d.board.filter(function (p) { return !p.me; }).map(function (p) { return p.kills; }); board.mine = d.me ? d.me.kills : 0; board.t = Date.now(); }).catch(function () {}); }
  function liveRank() { var tot = board.mine + (M ? M.kills : 0), r = 1; board.others.forEach(function (k) { if (k > tot) r++; }); return r; }
  (function wrapUse() { var o = window.TrugoUse; window.TrugoUse = function (t) { try { if (o) o(t); if (M) M.equip.push(t); } catch (_) {} }; })();
  function wrapEv() {
    if (!window.TrugoEv || TrugoEv._trn) return; var o = TrugoEv.retired; TrugoEv._trn = 1;
    TrugoEv.retired = function (t) { return !!(M && M.banned.indexOf(t) >= 0) || o(t); };
  }
  setTimeout(function () { try { var qo = Quests.onMatch; Quests.onMatch = function (rank, info) { try { report(rank, info); } catch (_) {} return qo.apply(this, arguments); }; } catch (e) { console.warn('trn', e); } }, 3000);
  function report(rank, info) {
    if (!M) return; var m = M; M = null; hideHud();
    api('/' + m.id + '/report', { kills: (info && info.kills) || 0, rank: rank || 99, equip: m.equip }).then(function () { toast('⭐ ' + m.name + ' : ' + ((info && info.kills) || 0) + ' kill(s) enregistré(s)'); refreshMine(); }).catch(function (e) { toast('⚠️ Tournoi : ' + e.message); });
  }
  var hud = null;
  function showHud() { if (!hud) { hud = document.createElement('div'); hud.id = 'tn-hud'; document.body.appendChild(hud); } hud.classList.add('on'); }
  function hideHud() { if (hud) hud.classList.remove('on'); QA('#tn-hud .ban').forEach(function (e) { e.remove(); }); }
  function sfx(kind) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; fx = fx || new AC(); if (fx.state === 'suspended') fx.resume();
      var t = fx.currentTime, seq = kind === 'rank' ? [523, 659, 784, 1047] : [880, 1320];
      seq.forEach(function (f, i) { var o = fx.createOscillator(), g = fx.createGain(); o.type = kind === 'rank' ? 'triangle' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.08); g.gain.exponentialRampToValueAtTime(0.11, t + i * 0.08 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.22); o.connect(g); g.connect(fx.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.25); });
    } catch (_) {}
  }
  function banner(cls, html, ms) {
    var e = document.createElement('div'); e.className = 'tn-fx ' + cls; e.innerHTML = html; document.body.appendChild(e);
    setTimeout(function () { e.classList.add('out'); setTimeout(function () { e.remove(); }, 400); }, ms || 1400);
  }
  setInterval(function () {
    try {
      var sm = $('screen-match'), on = M && sm && sm.classList.contains('active');
      if (!M) return;
      if (!on) { if (M.started && !(sm && sm.classList.contains('active')) && Date.now() - M.started > 4000 && ($('screen-lobby') || {}).classList && $('screen-lobby').classList.contains('active')) { M = null; hideHud(); } return; }
      wrapEv(); M.started = M.started || Date.now(); showHud();
      var ev = Match.ev(), pf = ev && ev.fighters ? ev.fighters.find(function (f) { return f.isPlayer; }) : null; if (!pf) return;
      var before = liveRank();
      if (pf.kills > M.kills) {
        var d = pf.kills - M.kills; M.kills = pf.kills; sfx('kill');
        banner('kill', '<b>💥 KILL !</b><span>+' + d + ' · ' + (board.mine + M.kills) + ' au tournoi</span>', 1300);
        var after = liveRank(); if (after < before) { setTimeout(function () { sfx('rank'); banner('rank', '<b>▲ RANG #' + after + '</b><span>tu passes devant ' + (before - after) + ' joueur' + (before - after > 1 ? 's' : '') + '</span>', 1800); try { Shop.burst(innerWidth / 2, innerHeight / 3, ['⭐', '🏆', '✨'], 18); } catch (_) {} }, 550); }
      }
      M.rank = liveRank();
      hud.innerHTML = '<span class="st">⭐</span><b>' + esc(M.name) + '</b><span class="rk">#' + M.rank + '</span><span class="kl">⚔️ ' + (board.mine + M.kills) + '</span>' + (M.banned.length ? '<span class="bn">🚫 ' + M.banned.length + '</span>' : '');
      if (Date.now() - board.t > 6000) { board.t = Date.now(); fetchBoard(); }
    } catch (_) {}
  }, 180);

  /* ======================= mode de jeu « tournoi » ======================= */
  function modeCards() {
    return S.mine.map(function (t) {
      var m = MODE[t.mode] || MODE.frappe, ph = phaseNow(t);
      return { id: 'trn:' + t.id, ico: '⭐', name: t.name, tag: 'Tournoi · ' + m[1], c: '#2ecc71', c2: '#ffb300', q: false, trn: true, d: ph === 'prep' ? 'Inscriptions en cours : début dans ' + fmt(Date.parse(t.prepEndsAt) - nowMs()) + '.' : (ph === 'attack' ? 'Phase d’attaque : chaque kill compte au classement du tournoi.' : 'En attente de la finale.') + (t.banned.length ? ' ' + t.banned.length + ' équipement(s) banni(s).' : ''), phase: ph };
    });
  }

  /* ======================= classement : podium ======================= */
  function decorateRank() {
    var p = $('panel-rankings'), list = $('ranking-list'); if (!p || !list) return;
    p.classList.add('rk2');
    var rows = QA('li', list); if (!rows.length) return;
    var data = rows.slice(0, 3).map(function (li) { var n = Q('.ranking-player-name', li), s = Q('.ranking-player-stats', li); return { name: n ? n.textContent.replace(/^[^#]*#\d+\s*/, '') : '', stats: s ? s.textContent : '', me: li.classList.contains('me'), col: s ? s.style.getPropertyValue('--rank-league-color') : '' }; });
    var old = Q('.rk-pod', p); var sig = JSON.stringify(data); if (old && old.dataset.sig === sig) return; if (old) old.remove();
    var pod = document.createElement('div'); pod.className = 'rk-pod'; pod.dataset.sig = sig;
    pod.innerHTML = [1, 0, 2].map(function (i) { var d = data[i]; if (!d) return '<div></div>'; return '<div class="c c' + (i + 1) + (d.me ? ' me' : '') + '"><span class="m">' + ['🥇', '🥈', '🥉'][i] + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.stats) + '</small><div class="blk"><i>' + (i + 1) + '</i></div></div>'; }).join('');
    var wrap = Q('.ranking-board-wrap', p); if (wrap) wrap.parentNode.insertBefore(pod, wrap);
    rows.forEach(function (li, i) { li.classList.toggle('top3', i < 3); li.style.setProperty('--i', i); });
  }
  setInterval(function () { try { var p = $('panel-rankings'); if (p && p.classList.contains('open')) decorateRank(); } catch (_) {} }, 400);
  function openRank() { try { TrugoLobby2.closeAllPanels(); } catch (_) {} setTimeout(function () { try { openRankings('leagues'); } catch (_) { var b = $('btn-league-ranking'); if (b) b.click(); } }, 60); }

  window.TrugoTrn = { open: open, close: close, openRank: openRank, modeCards: modeCards, selected: selected, select: function (id) { setSel(id); }, refresh: refreshMine, mine: function () { return S.mine; } };
})();
