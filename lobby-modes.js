/* ============ TRUGO — modes de jeu (lobby-modes.js) ============
 * Chargé automatiquement par lobby-extras.js.
 *  1. Panneau plein écran des modes : on glisse de gauche à droite, dessin par mode, logo quêtes,
 *     mode « le plus joué » et mode actif.
 *  2. Écran de recherche de joueurs : plans de la map en fond (plans qui se dessinent en continu).
 *  3. Animation d'annonce du mode (remplace les vidéos dès le 23/12/2026) : néons, lettres qui s'allument,
 *     applaudissements — version cinéma.
 */
(function () {
  'use strict';
  if (window.TrugoModes) return;
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, r) { return (r || document).querySelector(s); };
  var QA = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function user() { try { return String(APP.username || ''); } catch (_) { return ''; } }
  function toast(t) { try { Shop.toast(t); } catch (_) {} }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; }

  /* ===================== 1. PANNEAU DES MODES ===================== */
  var MODES = [
    { id: 'random', ico: '🎲', name: 'Aléatoire', tag: 'Surprise', c: '#9b5cff', c2: '#2de2ff', q: true, d: 'Un mode tiré au sort à chaque partie : Frappe Dolling, Couronne Hunter ou Maxitrone.' },
    { id: 'frappe', ico: '⚔️', name: 'Frappe Dolling', tag: 'Éliminations', c: '#ff5c3a', c2: '#ffb648', q: true, d: 'Frappe tout ce qui bouge. Le plus d’éliminations gagne la partie.' },
    { id: 'couronne', ico: '👑', name: 'Couronne Hunter', tag: 'Garde la couronne', c: '#ffcf3a', c2: '#ff8a3a', q: true, d: 'Prends la couronne dans le coffre et garde-la le plus longtemps possible.' },
    { id: 'maxitrone', ico: '🏰', name: 'Maxitrone', tag: 'Défends ton trône', c: '#2de2ff', c2: '#7a5cff', q: true, d: 'Protège ton trône, détruis ceux des autres. Pas de combat la première minute.' },
    { id: 'laser', ico: '🔦', name: 'Laser Game', tag: '3 minutes', c: '#ff2d95', c2: '#27f3ff', q: false, d: 'Tout le monde joue Barbara. Vise, tire, marque des points néon pendant 3 minutes.' },
    { id: 'ranked', ico: '🏆', name: 'Classé', tag: 'Monte en ligue', c: '#ffd23f', c2: '#ff5c8a', q: true, d: 'Combats classés : gagne des médailles et grimpe de ligue.' }
  ];
  function pcol(x, y, s, col, item) {   // petit personnage « dessin »
    var o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="62" rx="22" ry="5" fill="#0006"/>' +
      '<rect x="-14" y="22" width="11" height="40" rx="5" fill="#26304a"/><rect x="3" y="22" width="11" height="40" rx="5" fill="#26304a"/>' +
      '<rect x="-19" y="-14" width="38" height="46" rx="13" fill="' + col + '"/><circle cx="0" cy="-28" r="17" fill="#f1c9a0"/><path d="M-17 -30 Q-16 -48 0 -48 Q16 -48 17 -30 Q8 -40 0 -39 Q-8 -40 -17 -30Z" fill="#2a1a12"/>' +
      '<circle cx="-6" cy="-27" r="2" fill="#1b1430"/><circle cx="6" cy="-27" r="2" fill="#1b1430"/>';
    if (item === 'sword') o += '<g transform="rotate(32 24 0)"><rect x="19" y="-62" width="6" height="64" rx="2" fill="#e6f1ff"/><rect x="11" y="0" width="22" height="6" rx="2" fill="#ffb648"/></g>';
    if (item === 'gun') o += '<g transform="rotate(-80 22 0)"><rect x="16" y="-6" width="14" height="34" rx="4" fill="#1b1430"/><rect x="20" y="-2" width="4" height="26" fill="#27f3ff"/></g>';
    return o + '</g>';
  }
  function scene(id) {
    var W = '<svg viewBox="0 0 320 220" class="mq-art" aria-hidden="true">';
    var bg = '<rect width="320" height="220" rx="18" fill="url(#g' + id + ')"/>';
    var def = function (a, b) { return '<defs><linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs>'; };
    var floor = '<path d="M0 160 H320 V220 H0Z" fill="#0004"/>';
    if (id.indexOf('trn') === 0) return W + def('#0c4a2a', '#06210f') + bg + '<g stroke="#ffffff55" stroke-width="2" fill="none"><rect x="20" y="130" width="280" height="80" rx="6"/><path d="M160 130 V210"/><circle cx="160" cy="170" r="22"/></g>' +
      '<g transform="translate(160 66)"><path d="M-30 -34 H30 V-4 Q30 24 0 30 Q-30 24 -30 -4Z" fill="#ffd23f" stroke="#fff3b0" stroke-width="4"/><path d="M-30 -26 Q-52 -26 -46 -4 Q-42 10 -26 8" fill="none" stroke="#ffd23f" stroke-width="6"/><path d="M30 -26 Q52 -26 46 -4 Q42 10 26 8" fill="none" stroke="#ffd23f" stroke-width="6"/><rect x="-9" y="30" width="18" height="16" fill="#d9a21f"/><rect x="-26" y="44" width="52" height="11" rx="4" fill="#b8791b"/><path d="M0 -22 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#fff6c9"/></g>' +
      '<g fill="#fff"><path d="M30 20 l4 -10 4 10z"/><path d="M286 24 l4 -10 4 10z"/></g></svg>';
    if (id === 'beauty' && window.TrugoBeauty) return TrugoBeauty.scene(W, def, bg);
    if (id === 'random') return W + def('#2a1760', '#0d0a2c') + bg + floor +
      '<g transform="translate(160 106) rotate(-14)"><rect x="-44" y="-44" width="88" height="88" rx="16" fill="#fff" stroke="#9b5cff" stroke-width="5"/><g fill="#2b1a5e"><circle cx="-22" cy="-22" r="7"/><circle cx="22" cy="-22" r="7"/><circle cx="0" cy="0" r="7"/><circle cx="-22" cy="22" r="7"/><circle cx="22" cy="22" r="7"/></g></g>' +
      '<g font-size="30" text-anchor="middle"><text x="60" y="70" class="fl">⚔️</text><text x="262" y="60" class="fl f2">👑</text><text x="52" y="170" class="fl f3">🏰</text><text x="268" y="168" class="fl">❓</text></g></svg>';
    if (id === 'frappe') return W + def('#4a1220', '#1a0710') + bg + floor +
      pcol(105, 112, 1.25, '#e0452e', 'sword') + '<g transform="translate(215 112) scale(-1 1)">' + pcol(0, 0, 1.25, '#3a7be0', 'sword') + '</g>' +
      '<g class="spark"><path d="M160 62 L168 84 L190 78 L174 94 L186 112 L164 104 L150 120 L152 98 L130 90 L152 84Z" fill="#ffd23f"/></g><text x="160" y="40" text-anchor="middle" font-size="26" font-weight="900" fill="#fff" stroke="#ff5c3a" stroke-width="1">KO !</text></svg>';
    if (id === 'couronne') return W + def('#3a2a08', '#120c04') + bg + floor +
      '<rect x="120" y="116" width="80" height="50" rx="8" fill="#6b4a14" stroke="#ffcf3a" stroke-width="3"/><rect x="150" y="128" width="20" height="20" rx="3" fill="#ffcf3a"/>' +
      '<g transform="translate(160 62)"><path d="M-34 34 L-34 0 L-17 18 L0 -10 L17 18 L34 0 L34 34Z" fill="#ffcf3a" stroke="#fff3b0" stroke-width="3"/><circle cx="-34" cy="-2" r="5" fill="#ff5c8a"/><circle cx="0" cy="-14" r="5" fill="#2de2ff"/><circle cx="34" cy="-2" r="5" fill="#ff5c8a"/></g>' +
      pcol(60, 120, 0.9, '#e0452e', 'sword') + '<g transform="translate(262 120) scale(-1 1)">' + pcol(0, 0, 0.9, '#3a7be0', 'sword') + '</g></svg>';
    if (id === 'maxitrone') return W + def('#0c2a4a', '#070d1e') + bg + floor +
      '<g fill="#38507a" stroke="#2de2ff" stroke-width="2.5"><rect x="118" y="70" width="84" height="94"/><rect x="104" y="52" width="26" height="112"/><rect x="190" y="52" width="26" height="112"/><path d="M104 52 L117 28 L130 52Z"/><path d="M190 52 L203 28 L216 52Z"/><path d="M146 164 V132 Q160 112 174 132 V164Z" fill="#0b1328"/></g>' +
      '<g fill="#2de2ff"><rect x="150" y="84" width="20" height="8" rx="3"/></g><text x="160" y="22" text-anchor="middle" font-size="22">👑</text>' +
      pcol(48, 124, 0.8, '#e0452e', 'sword') + '<g transform="translate(272 124) scale(-1 1)">' + pcol(0, 0, 0.8, '#7a5cff', 'sword') + '</g></svg>';
    if (id === 'laser') return W + def('#1a0630', '#05010d') + bg +
      '<g stroke-width="3" stroke-linecap="round" style="filter:drop-shadow(0 0 5px #27f3ff)"><path d="M70 120 L268 64" stroke="#27f3ff"/><path d="M70 120 L276 110" stroke="#ff2d95"/><path d="M70 120 L250 168" stroke="#27f3ff"/></g>' +
      '<g stroke="#ff2d9555" stroke-width="1"><path d="M0 170 H320 M0 190 H320 M60 160 L-20 220 M160 160 V220 M260 160 L340 220"/></g>' + pcol(62, 112, 1.1, '#ff4fb8', 'gun') +
      '<g fill="#ffd23f"><circle cx="268" cy="64" r="8"/><circle cx="276" cy="110" r="8"/><circle cx="250" cy="168" r="8"/></g><text x="160" y="30" text-anchor="middle" font-size="22" font-weight="900" fill="#27f3ff" style="filter:drop-shadow(0 0 6px #27f3ff)">+145</text></svg>';
    return W + def('#3a2a08', '#100b04') + bg + floor +
      '<g transform="translate(160 84)"><path d="M-34 -40 H34 V-6 Q34 28 0 34 Q-34 28 -34 -6Z" fill="#ffd23f" stroke="#fff3b0" stroke-width="4"/><path d="M-34 -30 Q-58 -30 -52 -6 Q-48 10 -30 8" fill="none" stroke="#ffd23f" stroke-width="6"/><path d="M34 -30 Q58 -30 52 -6 Q48 10 30 8" fill="none" stroke="#ffd23f" stroke-width="6"/><rect x="-10" y="34" width="20" height="22" fill="#d9a21f"/><rect x="-30" y="54" width="60" height="12" rx="4" fill="#b8791b"/><text y="6" text-anchor="middle" font-size="40" font-weight="900" fill="#fff6c9">1</text></g>' +
      '<g font-size="22" text-anchor="middle"><text x="50" y="176">🥉</text><text x="104" y="176">🥈</text><text x="216" y="176">🥇</text><text x="270" y="176">💎</text></g></svg>';
  }
  function counts() { try { return JSON.parse(ls('trugo_modecount_' + user()) || '{}') || {}; } catch (_) { return {}; } }
  function bump(id) { var c = counts(); c[id] = (c[id] || 0) + 1; ls('trugo_modecount_' + user(), JSON.stringify(c)); }
  function curMode() {
    try { if (window.TrugoBeauty && TrugoBeauty.selected()) return 'beauty'; } catch (_) {}
    try { if (window.TrugoTrn && TrugoTrn.selected()) return 'trn:' + TrugoTrn.selected().id; } catch (_) {}
    try { if (ls('trugo_lv2_ranked') === '1') return 'ranked'; } catch (_) {}
    var m = ls('trugo_mode_choice'); return MODES.some(function (x) { return x.id === m; }) ? m : 'random';
  }
  function pendingQuests() {
    try { var d = JSON.parse(ls('trugo_quests_' + user()) || 'null'); if (!d || !d.list) return 0; return d.list.filter(function (q) { return !q.claimed && q.progress < q.goal; }).length; } catch (_) { return 0; }
  }
  var panelOpen = false;
  function choose(id) {
    var sel;
    try { if (window.TrugoBeauty) TrugoBeauty.select(id === 'beauty'); } catch (_) {}
    if (id === 'beauty') {
      if (window.TrugoTrn && TrugoTrn.selected()) TrugoTrn.select(null);
      var fr = Q('#mode-panel .mp-mode[data-mode="frappe"]'); if (fr) { try { fr.click(); } catch (_) {} }
      try { TrugoBeauty.select(true); } catch (_) {}
      toast('🎆 Mode : 2026 Beauty'); return;
    }
    if (id.indexOf('trn:') === 0) {
      var tt = window.TrugoTrn ? TrugoTrn.mine().filter(function (x) { return 'trn:' + x.id === id; })[0] : null;
      if (!tt) return; TrugoTrn.select(tt.id);
      var rm = Q('#mode-panel .mp-mode[data-mode="' + (tt.mode === 'random' ? 'random' : tt.mode) + '"]'); if (rm) { try { rm.click(); } catch (_) {} }
      toast('⭐ Tournoi : ' + tt.name); return;
    }
    if (window.TrugoTrn && TrugoTrn.selected()) TrugoTrn.select(null);
    if (id === 'ranked') sel = Q('#mode-panel [data-lv2="ranked"]'); else sel = Q('#mode-panel .mp-mode[data-mode="' + id + '"]');
    if (sel) { try { sel.click(); } catch (_) {} } else { ls('trugo_mode_choice', id); if (id === 'ranked') ls('trugo_lv2_ranked', '1'); }
    var m = MODES.filter(function (x) { return x.id === id; })[0]; if (m) toast(m.ico + ' Mode : ' + m.name);
  }
  function openPanel() {
    if (panelOpen) return; panelOpen = true;
    var list = MODES.concat(window.TrugoBeauty ? TrugoBeauty.modeCards() : [], window.TrugoTrn ? TrugoTrn.modeCards() : []);
    var cnt = counts(), best = null, bn = 0; Object.keys(cnt).forEach(function (k) { if (cnt[k] > bn) { bn = cnt[k]; best = k; } });
    var cur = curMode(), pq = pendingQuests();
    var o = document.createElement('div'); o.id = 'mq'; o.style.setProperty('--a', '#ff5c3a');
    o.innerHTML = '<div class="mq-bg"></div><button type="button" class="mq-x" aria-label="Fermer">✕</button><div class="mq-top"><b>CHOISIS TON MODE</b><small>Glisse de gauche à droite</small></div>' +
      '<button type="button" class="mq-arr l" aria-label="Précédent">‹</button><button type="button" class="mq-arr r" aria-label="Suivant">›</button>' +
      '<div class="mq-track" id="mq-track">' + list.map(function (m) {
        var badges = '';
        if (m.trn) badges += '<span class="bt">⭐ Tournoi</span><span class="bq no">' + (m.phase === 'attack' ? '🔥 Combats en cours' : (m.phase === 'prep' ? '🟢 Inscriptions' : '🏁 Finale')) + '</span>'; else if (m.q) badges += '<span class="bq">📜 Quêtes' + (pq ? ' · ' + pq + ' en cours' : '') + '</span>'; else badges += '<span class="bq no">📜 Pas de quêtes</span>';
        if (best === m.id) badges += '<span class="bh">🔥 Le plus joué</span>';
        if (cur === m.id) badges += '<span class="ba">● Actif</span>';
        return '<section class="mq-card" data-id="' + m.id + '" style="--c:' + m.c + ';--c2:' + m.c2 + '"><div class="mq-stage">' + scene(m.id) + '</div>' +
          '<div class="mq-info"><small>' + esc(m.tag) + '</small><h2>' + m.ico + ' ' + esc(m.name) + '</h2><p>' + esc(m.d) + '</p><div class="mq-b">' + badges + '</div>' +
          '<button type="button" class="mq-pick" data-id="' + m.id + '"></button></div></section>';
      }).join('') + '</div><div class="mq-dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div>';
    document.body.appendChild(o);
    var tr = $('mq-track'), cards = QA('.mq-card', o), dots = QA('.mq-dots i', o), picks = QA('.mq-pick', o);
    function idx() { return Math.max(0, Math.min(list.length - 1, Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)))); }
    function paint() {
      var i = idx(), c = curMode();
      cards.forEach(function (k, n) { k.classList.toggle('act', n === i); }); dots.forEach(function (d, n) { d.classList.toggle('on', n === i); });
      o.style.setProperty('--a', list[i].c); o.style.setProperty('--a2', list[i].c2);
      picks.forEach(function (b) { var on = b.dataset.id === c; b.classList.toggle('eq', on); b.textContent = on ? '✓ MODE ACTIF' : 'CHOISIR CE MODE'; });
      QA('.mq-arr', o)[0].style.visibility = i === 0 ? 'hidden' : 'visible'; QA('.mq-arr', o)[1].style.visibility = i === list.length - 1 ? 'hidden' : 'visible';
    }
    tr.addEventListener('scroll', paint, { passive: true });
    QA('.mq-arr', o)[0].addEventListener('click', function () { tr.scrollBy({ left: -tr.clientWidth, behavior: 'smooth' }); });
    QA('.mq-arr', o)[1].addEventListener('click', function () { tr.scrollBy({ left: tr.clientWidth, behavior: 'smooth' }); });
    function close() { panelOpen = false; o.classList.add('out'); setTimeout(function () { o.remove(); }, 260); }
    Q('.mq-x', o).addEventListener('click', close);
    picks.forEach(function (b) { b.addEventListener('click', function () { choose(b.dataset.id); paint(); setTimeout(close, 320); }); });
    var start = list.findIndex(function (m) { return m.id === cur; }); tr.scrollLeft = Math.max(0, start) * tr.clientWidth; paint();
    requestAnimationFrame(function () { o.classList.add('in'); });
  }
  /* le panneau d'origine reste caché : on l'intercepte à l'ouverture */
  var warm = false;
  function watchOrig() {
    var p = $('mode-panel'); if (!p || p._mq) return; p._mq = 1;
    new MutationObserver(function () { if (p.classList.contains('open') && !warm) { p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); openPanel(); } }).observe(p, { attributes: true, attributeFilter: ['class'] });
  }
  function boot() {
    if (!$('mode-panel')) { warm = true; try { ModePanel.open(); setTimeout(function () { ModePanel.close(); setTimeout(function () { warm = false; }, 400); }, 30); } catch (_) { warm = false; } }
    watchOrig();
  }
  /* compte des parties lancées par mode */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#lv2-play, #btn-play, #btn-ranked') : null; if (b) { try { bump(curMode()); } catch (_) {} }
  }, true);
  setInterval(function () { try { if (!$('mode-panel')) boot(); else watchOrig(); } catch (_) {} }, 1200);
  setTimeout(boot, 2500);

  /* ===================== 2. PLANS DE LA MAP SUR L'ÉCRAN DE RECHERCHE ===================== */
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function circle(cx, cy, r, n) { var p = []; for (var i = 0; i <= (n || 40); i++) { var a = i / (n || 40) * 6.2832; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
  function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; }
  function arc(cx, cy, r, a0, a1) { var p = []; for (var i = 0; i <= 12; i++) { var a = a0 + (a1 - a0) * i / 12; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
  function buildPlans() {
    var plans = [], R;
    /* plan 1 : l'arène vue du dessus */
    R = rng(11); var L = [], T = [];
    L.push(circle(0, 0, 330, 80), circle(0, 0, 322, 80), circle(0, 0, 150, 60), circle(0, 0, 40, 30));
    for (var i = 0; i < 12; i++) { var a = i / 12 * 6.2832; L.push([[Math.cos(a) * 150, Math.sin(a) * 150], [Math.cos(a) * 322, Math.sin(a) * 322]]); }
    for (i = 0; i < 16; i++) { var aa = R() * 6.2832, rr = 70 + R() * 230, w = 36 + R() * 56, h = 28 + R() * 48; L.push(rect(Math.cos(aa) * rr - w / 2, Math.sin(aa) * rr - h / 2, w, h)); if (i < 8) T.push([Math.cos(aa) * rr, Math.sin(aa) * rr - h / 2 - 6, 'B' + (i + 1)]); }
    for (i = 0; i < 22; i++) { var ta = R() * 6.2832, tr = 40 + R() * 270; L.push(circle(Math.cos(ta) * tr, Math.sin(ta) * tr, 8 + R() * 8, 14)); }
    L.push([[-345, 0], [345, 0]], [[0, -345], [0, 345]]); T.push([0, -352, 'N'], [0, 8, 'COURONNE']);
    plans.push({ name: 'PLAN A · ARÈNE', L: L, T: T, z0: 0.82, z1: 1.0, rot: 0 });
    /* plan 2 : plan d'étage d'un bâtiment */
    L = []; T = [];
    L.push(rect(-300, -190, 600, 380), rect(-292, -182, 584, 364));
    var walls = [[[-292, -20], [-120, -20]], [[-60, -20], [292, -20]], [[-120, -182], [-120, -20]], [[40, -20], [40, 182]], [[170, -182], [170, -20]], [[-292, 80], [-120, 80]], [[-120, 80], [-120, 182]], [[-20, -20], [-20, 80]]];
    walls.forEach(function (w) { L.push(w); L.push([[w[0][0] + 5, w[0][1] + 5], [w[1][0] + 5, w[1][1] + 5]]); });
    [[-90, -20, 0], [100, -20, 1], [-120, 40, 2], [40, 100, 3], [170, -90, 4]].forEach(function (d) { var x = d[0], y = d[1]; if (d[2] % 2 === 0) { L.push(arc(x, y, 34, 0, 1.5708)); L.push([[x, y], [x + 34, y]]); } else { L.push(arc(x, y, 34, 3.1416, 4.7124)); L.push([[x, y], [x, y - 34]]); } });
    for (i = 0; i < 6; i++) L.push(rect(-292 + i * 100, -190, 40, 8)); for (i = 0; i < 5; i++) L.push(rect(292, -150 + i * 80, 8, 40));
    for (i = 0; i < 9; i++) L.push([[200 + i * 9, 110], [200 + i * 9, 170]]); L.push(rect(200, 110, 81, 60));
    L.push(circle(-200, -100, 22, 20), rect(-250, 110, 70, 30), rect(60, 20, 60, 36), rect(80, -140, 50, 40));
    T.push([-210, -100, 'HALL'], [-210, 130, 'SALON'], [70, -100, 'CUISINE'], [225, 190, 'ESCALIER'], [-80, 130, 'CHAMBRE'], [100, 40, 'BUREAU']);
    plans.push({ name: 'PLAN B · BÂTIMENT', L: L, T: T, z0: 0.95, z1: 1.12, rot: -0.04 });
    /* plan 3 : rues et blocs */
    L = []; T = []; R = rng(5);
    for (i = -3; i <= 3; i++) { L.push([[-340, i * 90], [340, i * 90]]); L.push([[-340, i * 90 + 14], [340, i * 90 + 14]]); L.push([[i * 100, -300], [i * 100, 300]]); L.push([[i * 100 + 14, -300], [i * 100 + 14, 300]]); }
    for (var bx = -3; bx < 3; bx++) for (var by = -3; by < 3; by++) { if (R() < 0.25) continue; var x0 = bx * 100 + 22, y0 = by * 90 + 22; L.push(rect(x0, y0, 70, 56)); if (R() < 0.6) L.push([[x0 + 35, y0], [x0 + 35, y0 + 56]]); if (R() < 0.4) L.push(circle(x0 + 35, y0 + 28, 14, 14)); }
    for (i = 0; i < 6; i++) T.push([-300 + i * 120, -310, String.fromCharCode(65 + i)]); L.push([[-300, 250], [300, 250]], [[-300, 244], [-300, 256]], [[300, 244], [300, 256]]); T.push([0, 270, '600 m']);
    plans.push({ name: 'PLAN C · QUARTIERS', L: L, T: T, z0: 1.0, z1: 0.86, rot: 0.06 });
    /* plan 4 : coupe / élévation */
    L = []; T = []; R = rng(21);
    L.push([[-340, 120], [340, 120]], [[-340, 130], [340, 130]]);
    var x = -330; while (x < 300) { var bw = 50 + R() * 70, bh = 60 + R() * 150; L.push([[x, 120], [x, 120 - bh], [x + bw, 120 - bh], [x + bw, 120]]); for (var wy = 120 - bh + 14; wy < 106; wy += 26) for (var wx = x + 10; wx < x + bw - 16; wx += 24) L.push(rect(wx, wy, 12, 14)); if (R() < 0.4) L.push([[x, 120 - bh], [x + bw / 2, 120 - bh - 26], [x + bw, 120 - bh]]); x += bw + 14 + R() * 20; }
    L.push([[-340, 150], [340, 150]], [[-340, 144], [-340, 156]], [[340, 144], [340, 156]]); T.push([0, 170, 'LARGEUR 80 m'], [-300, 100, 'H 12 m']);
    plans.push({ name: 'PLAN D · FAÇADES', L: L, T: T, z0: 0.9, z1: 1.04, rot: 0 });
    plans.forEach(function (p) { var tot = 0; p.L.forEach(function (l) { var s = 0; for (var k = 1; k < l.length; k++) s += Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]); l.len = s; tot += s; }); p.tot = tot; });
    return plans;
  }
  var plansData = null, mmRaf = 0, mmStart = 0;
  function mmEnsure() {
    var sc = $('screen-matchmaking'); if (!sc || Q('.mmx-cv', sc)) return;
    var cv = document.createElement('canvas'); cv.className = 'mmx-cv'; sc.insertBefore(cv, sc.firstChild);
    var hud = document.createElement('div'); hud.className = 'mmx-hud'; hud.innerHTML = '<span id="mmx-plan">PLAN A</span><span id="mmx-st">RELEVÉ DE LA CARTE…</span>'; sc.insertBefore(hud, cv.nextSibling);
    sc.classList.add('mmx');
  }
  function mmDraw(now) {
    var sc = $('screen-matchmaking'); if (!sc || !sc.classList.contains('active')) { mmRaf = 0; mmStart = 0; return; }
    var cv = Q('.mmx-cv', sc); if (!cv) { mmRaf = 0; return; }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = sc.clientWidth, H = sc.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!mmStart) mmStart = now; var t = (now - mmStart) / 1000;
    var PER = 3.4, pi = Math.floor(t / PER) % plansData.length, lt = (t % PER) / PER, P = plansData[pi];
    var k = Math.min(1, lt / 0.72), fade = lt < 0.08 ? lt / 0.08 : (lt > 0.9 ? (1 - lt) / 0.1 : 1);
    var sc0 = Math.min(W, H * 1.5) / 760, z = (P.z0 + (P.z1 - P.z0) * lt) * sc0 * 1.2;
    g.save(); g.translate(W / 2, H / 2); g.rotate(P.rot * (lt - 0.5)); g.scale(z, z);
    g.globalAlpha = fade; g.lineJoin = 'round'; g.lineCap = 'round';
    /* grille de fond */
    g.strokeStyle = 'rgba(39,243,255,.10)'; g.lineWidth = 1 / z; for (var gx = -600; gx <= 600; gx += 40) { g.beginPath(); g.moveTo(gx, -420); g.lineTo(gx, 420); g.stroke(); } for (var gy = -420; gy <= 420; gy += 40) { g.beginPath(); g.moveTo(-600, gy); g.lineTo(600, gy); g.stroke(); }
    /* tracé progressif des lignes */
    var want = P.tot * k, used = 0; g.strokeStyle = '#27f3ff'; g.lineWidth = 1.8 / z; g.shadowColor = '#27f3ff'; g.shadowBlur = 8;
    for (var li = 0; li < P.L.length && used < want; li++) {
      var l = P.L[li], rem = want - used, frac = Math.min(1, rem / Math.max(1, l.len)); used += l.len;
      g.beginPath(); g.moveTo(l[0][0], l[0][1]); var acc = 0, lim = l.len * frac;
      for (var s = 1; s < l.length; s++) { var sl = Math.hypot(l[s][0] - l[s - 1][0], l[s][1] - l[s - 1][1]); if (acc + sl <= lim) { g.lineTo(l[s][0], l[s][1]); acc += sl; } else { var f = (lim - acc) / Math.max(0.0001, sl); g.lineTo(l[s - 1][0] + (l[s][0] - l[s - 1][0]) * f, l[s - 1][1] + (l[s][1] - l[s - 1][1]) * f); break; } }
      g.stroke();
    }
    g.shadowBlur = 0;
    /* textes (annotations) */
    if (k > 0.55) { g.fillStyle = 'rgba(180,250,255,' + Math.min(1, (k - 0.55) / 0.3) + ')'; g.font = '700 ' + Math.round(11 / z * 1.4) + 'px monospace'; g.textAlign = 'center'; P.T.forEach(function (tx) { g.fillText(tx[2], tx[0], tx[1]); }); }
    /* ligne de balayage */
    var sx = -400 + 800 * ((t * 0.5) % 1); var gr = g.createLinearGradient(sx - 60, 0, sx + 6, 0); gr.addColorStop(0, 'rgba(39,243,255,0)'); gr.addColorStop(1, 'rgba(39,243,255,.28)'); g.fillStyle = gr; g.fillRect(sx - 60, -420, 66, 840);
    /* repères joueurs qui apparaissent */
    var R = rng(pi * 7 + 3); for (var pn = 0; pn < 6; pn++) { var px = (R() - 0.5) * 560, py = (R() - 0.5) * 300, ph = (lt * 6 - pn * 0.6); if (ph < 0) continue; var rr = 6 + 22 * Math.max(0, 1 - ph % 1); g.strokeStyle = 'rgba(255,90,150,' + Math.max(0, 1 - ph % 1) + ')'; g.lineWidth = 2 / z; g.beginPath(); g.arc(px, py, rr, 0, 6.2832); g.stroke(); g.fillStyle = '#ff5a96'; g.beginPath(); g.arc(px, py, 3.2 / z * 1.2, 0, 6.2832); g.fill(); }
    g.restore();
    var pl = $('mmx-plan'); if (pl && pl._n !== pi) { pl._n = pi; pl.textContent = P.name; }
    var st = $('mmx-st'); if (st) st.textContent = k < 1 ? 'RELEVÉ DE LA CARTE… ' + Math.round(k * 100) + ' %' : 'PLAN VALIDÉ ✓';
    mmRaf = requestAnimationFrame(mmDraw);
  }
  function mmWatch() {
    try {
      var sc = $('screen-matchmaking'); if (!sc) return; if (!plansData) plansData = buildPlans(); mmEnsure();
      if (sc.classList.contains('active') && !mmRaf) { mmStart = 0; mmRaf = requestAnimationFrame(mmDraw); }
    } catch (e) { try { console.warn('plans', e); } catch (_) {} }
  }
  setInterval(mmWatch, 250);

  /* ===================== 3. ANIMATION D'ANNONCE DU MODE (cinéma néon) ===================== */
  var FROM = Date.parse('2026-12-23T00:00:00+01:00'), DUR = 6600, running = false;
  var INFO = {
    frappe: { n: 'FRAPPE DOLLING', i: '⚔️', c: '#ff2d95', c2: '#ffb648', d: 'Frappe tout ce qui bouge' },
    couronne: { n: 'COURONNE HUNTER', i: '👑', c: '#ffcf3a', c2: '#ff7a2d', d: 'Prends la couronne, garde-la' },
    maxitrone: { n: 'MAXITRONE', i: '🏰', c: '#2de2ff', c2: '#7a5cff', d: 'Protège ton trône' }
  };
  function animOn() {
    try { var qp = new URLSearchParams(location.search).get('modeanim'); if (qp === '1' || localStorage.getItem('trugo_modeanim') === '1') return true; if (qp === '0') return false; } catch (e) {}
    return Date.now() >= FROM;
  }
  function makeAudio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ctx = new AC(); try { ctx.resume(); } catch (e) {}
    var master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    var comp = ctx.createDynamicsCompressor(); master.disconnect(); master.connect(comp); comp.connect(ctx.destination);
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    function noise(t, dur, f, q, gv, pan) { var s = ctx.createBufferSource(); s.buffer = buf; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; var gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(gv, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); var node = gn; if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan || 0; gn.connect(p); node = p; } s.connect(bp); bp.connect(gn); node.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
    function tone(t, f, dur, type, gv, f2) { var o = ctx.createOscillator(), gn = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(gv, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.05); }
    var t0 = ctx.currentTime + 0.05;
    noise(t0, 6, 700, 0.5, 0.045, 0); noise(t0 + 0.1, 1.3, 400, 0.8, 0.12, 0); tone(t0, 70, 1.4, 'sawtooth', 0.1, 600);
    /* radar : bips réguliers pendant la recherche */
    for (var k = 0; k < 8; k++) tone(t0 + 0.4 + k * 0.27, 900, 0.06, 'sine', 0.05);
    /* décodage : bips qui accélèrent */
    for (k = 0; k < 14; k++) tone(t0 + 1.35 + k * (0.085 + (14 - k) * 0.011), 520 + k * 40, 0.06, 'square', 0.045);
    /* néon : grésillement + clic à chaque lettre */
    var tl = t0 + 2.5;
    for (k = 0; k < 15; k++) { noise(tl + 0.18 + k * 0.07, 0.05, 3200, 3, 0.18, (k / 14) * 1.2 - 0.6); tone(tl + 0.18 + k * 0.07, 1400 + (k % 4) * 180, 0.05, 'triangle', 0.04); }
    noise(tl + 0.2, 1.6, 120, 1.2, 0.05, 0);   /* bourdonnement du néon */
    tone(tl, 118, 0.8, 'sine', 0.5, 36); noise(tl, 0.5, 180, 0.6, 0.35, 0);
    [392, 494, 587, 784].forEach(function (f, i) { tone(tl + 0.05 * i, f, 1.6, 'sawtooth', 0.06); tone(tl + 0.05 * i, f * 2, 1.3, 'triangle', 0.035); });
    var tA = tl + 0.1, n = 0;
    for (var tt = 0; tt < 3.5; tt += 0.011 + Math.random() * 0.02) { var env = tt < 0.7 ? tt / 0.7 : Math.max(0.1, 1 - (tt - 0.7) / 3.1); if (Math.random() < env) noise(tA + tt, 0.03 + Math.random() * 0.04, 1500 + Math.random() * 2600, 1.2 + Math.random() * 2, 0.1 + Math.random() * 0.2, Math.random() * 2 - 1); if (++n > 760) break; }
    for (var j = 0; j < 8; j++) tone(tA + 0.2 + Math.random() * 2.3, 300 + Math.random() * 300, 0.5, 'sawtooth', 0.011, 420 + Math.random() * 250);
    var tf = t0 + 5.3; [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(tf + i * 0.1, f, 0.55, 'square', 0.055); }); tone(tf + 0.5, 60, 0.5, 'sine', 0.5, 30);
    return { stop: function () { try { master.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(function () { try { ctx.close(); } catch (e) {} }, 500); } catch (e) {} } };
  }
  var GL = '█▓▒░#%&@$ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  function play(mode, ranked, done) {
    if (running) return; running = true;
    var inf = INFO[mode] || INFO.frappe, ALLN = Object.keys(INFO).map(function (k) { return INFO[k].n; });
    var root = document.createElement('div'); root.id = 'tmode'; root.style.setProperty('--mc', inf.c); root.style.setProperty('--mc2', inf.c2);
    var letters = inf.n.split('').map(function (ch, i) { return ch === ' ' ? '<span class="nl sp">&nbsp;</span>' : '<span class="nl" style="--i:' + i + '" data-ch="' + ch + '">' + ch + '</span>'; }).join('');
    root.innerHTML = '<canvas class="tm-cv"></canvas><div class="tm-vig"></div><div class="tm-scan"></div><div class="tm-bar t"></div><div class="tm-bar b"></div>' +
      '<div class="tm-hud l"></div><div class="tm-hud r"></div>' +
      '<div class="tm-top"><span class="tm-dot"></span><span class="tm-st">RECHERCHE DU MODE</span></div>' +
      '<div class="tm-mid"><svg class="tm-radar" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" class="r1"/><circle cx="100" cy="100" r="70" class="r2"/><g class="tk">' + Array.apply(null, Array(48)).map(function (_, i) { var a = i * 7.5; return '<line x1="100" y1="6" x2="100" y2="' + (i % 4 ? 12 : 18) + '" transform="rotate(' + a + ' 100 100)"/>'; }).join('') + '</g><path class="sw" d="M100 100 L100 8 A92 92 0 0 1 150 20Z"/></svg>' +
      '<div class="tm-ico">' + inf.i + '</div>' +
      '<div class="tm-title"><svg class="tm-frame" preserveAspectRatio="none" viewBox="0 0 100 100"><rect x="1" y="2" width="98" height="96" rx="9" pathLength="1" vector-effect="non-scaling-stroke"/></svg><div class="tm-name" id="tm-name">' + esc(ALLN[0]) + '</div><div class="tm-refl" id="tm-refl"></div></div>' +
      '<div class="tm-sub" id="tm-sub"></div>' + (ranked ? '<div class="tm-rk">🏆 CLASSÉ</div>' : '') + '</div>' +
      '<div class="tm-prog"><i></i></div><div class="tm-flash"></div>';
    document.body.appendChild(root);
    var cv = Q('.tm-cv', root), g = cv.getContext('2d'), W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
    function size() { W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(DPR, 0, 0, DPR, 0, 0); } size(); addEventListener('resize', size);
    var aud = null; try { aud = makeAudio(); } catch (e) {}
    var nameEl = $('tm-name'), refl = $('tm-refl'), sub = $('tm-sub'), st = Q('.tm-st', root), prog = Q('.tm-prog i', root);
    var hudL = Q('.tm-hud.l', root), hudR = Q('.tm-hud.r', root);
    var parts = [], stars = [], t0 = performance.now(), raf = 0, ended = false, locked = false, lastScr = 0, nameI = 0, shake = 0, subDone = false;
    for (var s = 0; s < 70; s++) stars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 });
    var cols = [inf.c, '#ffffff', '#2de2ff', '#ff2d95', inf.c2, '#9b5cff'];
    function burst(x, y, n, sp, conf) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = sp * (0.3 + Math.random()); parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (conf ? sp * 0.45 : 0), l: 0, m: 1 + Math.random() * (conf ? 2.2 : 1), c: cols[(Math.random() * cols.length) | 0], s: conf ? 4 + Math.random() * 5 : 1.5 + Math.random() * 2, conf: conf, r: Math.random() * 6 }); } }
    function finish() { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener('resize', size); if (aud) aud.stop(); root.classList.add('out'); setTimeout(function () { try { root.remove(); } catch (e) {} running = false; }, 380); try { done && done(); } catch (e) { console.error(e); } }
    function hex() { var o = ''; for (var i = 0; i < 14; i++) o += Math.random().toString(16).slice(2, 8).toUpperCase() + '<br>'; return o; }
    function scramble(txt, k) { return txt.split('').map(function (ch, i) { return ch === ' ' ? ' ' : (i < k ? ch : GL[(Math.random() * GL.length) | 0]); }).join(''); }
    function frame(now) {
      if (ended) return; var t = now - t0, p = Math.min(1, t / DUR);
      if (shake > 0) { root.style.transform = 'translate(' + ((Math.random() - 0.5) * shake).toFixed(1) + 'px,' + ((Math.random() - 0.5) * shake).toFixed(1) + 'px)'; shake *= 0.88; if (shake < 0.4) { shake = 0; root.style.transform = ''; } }
      g.clearRect(0, 0, W, H); var cx = W / 2, hz = H * 0.58;
      /* étoiles qui défilent */
      g.fillStyle = '#fff'; stars.forEach(function (s) { s.y += 0.0007 * s.z * (locked ? 1 : 3); if (s.y > 1) { s.y = 0; s.x = Math.random(); } g.globalAlpha = 0.15 + 0.5 * s.z; g.fillRect(s.x * W, s.y * hz, 1.4 * s.z, 1.4 * s.z); }); g.globalAlpha = 1;
      /* grille néon en perspective */
      g.save(); g.lineWidth = 1.2; g.shadowBlur = 10; g.shadowColor = inf.c; g.strokeStyle = inf.c; g.globalAlpha = 0.55;
      for (var i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * 14, hz); g.lineTo(cx + i * W * 0.13, H); g.stroke(); }
      var off = (t / (locked ? 380 : 700)) % 1; for (var r = 0; r < 11; r++) { var q = (r + off) / 11, y = hz + (H - hz) * q * q; g.globalAlpha = 0.2 + 0.5 * q; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.restore();
      /* faisceaux */
      g.save(); g.globalCompositeOperation = 'lighter';
      for (var b = 0; b < 7; b++) { var side = b % 2 ? 1 : -1, bx = cx + side * (W * (0.14 + 0.1 * ((b / 2) | 0))), sw = Math.sin(t / 520 + b * 1.7) * W * 0.22, gr = g.createLinearGradient(bx, 0, bx + sw, H); gr.addColorStop(0, cols[b % cols.length] + 'cc'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = locked ? 0.3 : 0.14; g.beginPath(); g.moveTo(bx - 8, 0); g.lineTo(bx + 8, 0); g.lineTo(bx + sw + 90, H); g.lineTo(bx + sw - 90, H); g.closePath(); g.fill(); }
      /* lens flare horizontal après le verrouillage */
      if (locked) { var lk = Math.min(1, (t - 2480) / 500), fl = Math.max(0, 1 - Math.max(0, t - 3100) / 1400) * lk; if (fl > 0) { var fg = g.createLinearGradient(0, 0, W, 0); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(0.5, inf.c); fg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = fl * 0.75; g.fillStyle = fg; g.fillRect(0, H * 0.46 - 2, W, 4); var rg = g.createRadialGradient(cx, H * 0.46, 0, cx, H * 0.46, W * 0.35 * fl + 20); rg.addColorStop(0, '#fff'); rg.addColorStop(0.2, inf.c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = fl * 0.5; g.fillStyle = rg; g.fillRect(0, 0, W, H); } }
      g.restore();
      /* particules */
      for (var k = parts.length - 1; k >= 0; k--) { var o = parts[k]; o.l += 0.016; if (o.l > o.m) { parts.splice(k, 1); continue; } o.x += o.vx * 0.016; o.y += o.vy * 0.016; o.vy += (o.conf ? 260 : 60) * 0.016; o.r += 0.15; g.globalAlpha = Math.max(0, 1 - o.l / o.m); g.fillStyle = o.c; if (o.conf) { g.save(); g.translate(o.x, o.y); g.rotate(o.r); g.fillRect(-o.s / 2, -o.s / 4, o.s, o.s / 2); g.restore(); } else { g.shadowBlur = 8; g.shadowColor = o.c; g.beginPath(); g.arc(o.x, o.y, o.s, 0, 6.283); g.fill(); g.shadowBlur = 0; } }
      g.globalAlpha = 1; prog.style.width = (p * 100).toFixed(1) + '%';
      /* HUD de scan sur les côtés */
      if (now - lastScr > 90) { lastScr = now; hudL.innerHTML = hex(); hudR.innerHTML = hex(); }
      /* phases */
      if (t < 1250) { st.textContent = 'RECHERCHE DU MODE'; if (Math.random() < 0.3) burst(cx + (Math.random() - 0.5) * W * 0.6, hz, 2, 120, false); nameEl.textContent = scramble(ALLN[0], 0); }
      else if (t < 2480) {
        st.textContent = 'ANALYSE DES COMBATTANTS';
        if (now - (frame._n || 0) > 70 + (t - 1250) * 0.1) { frame._n = now; nameI = (nameI + 1) % ALLN.length; nameEl.textContent = ALLN[nameI]; nameEl.classList.toggle('gl'); }
      } else if (!locked) {
        locked = true; root.classList.add('lock'); st.textContent = 'MODE TROUVÉ'; nameEl.classList.remove('gl'); nameEl.innerHTML = letters; refl.innerHTML = letters;
        burst(cx, H * 0.46, 100, 440, false); burst(cx, H * 0.1, 120, 380, true); shake = 16;
        /* le cadre néon se dessine, le sous-titre se tape */
        var d = inf.d, ti = 0; sub.textContent = ''; (function type() { if (ended) return; sub.textContent = d.slice(0, ++ti); if (ti < d.length) setTimeout(type, 38); })();
      } else if (t < 5200 && Math.random() < 0.2) { burst(Math.random() * W, H * 0.12 + Math.random() * H * 0.3, 18, 200, Math.random() < 0.6); }
      if (t > 3700 && t < 3740) st.textContent = 'PRÉPARE-TOI';
      if (t > 5200 && !root.classList.contains('go')) { st.textContent = 'C’EST PARTI !'; root.classList.add('go'); shake = 10; }
      if (t >= DUR) return finish();
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    setTimeout(finish, DUR + 900);
  }
  window.TrugoMode = { on: animOn, play: play };
  window.TrugoModes = { open: openPanel, modes: MODES, plans: function () { return plansData; } };
})();
