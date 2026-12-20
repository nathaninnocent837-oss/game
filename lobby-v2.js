/* ============ TRUGO — Nouveau lobby (lobby-v2.js) ============
 * Construit un nouveau lobby par-dessus l'ancien, sans rien supprimer :
 * les anciens boutons restent dans la page (cachés) et sont pilotés par .click(),
 * donc tous les autres scripts (center.js, groups.js, ranked.js…) continuent de fonctionner.
 */
(function () {
  'use strict';
  if (window.TrugoLobby2) return;
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, r) { return (r || document).querySelector(s); };
  var QA = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function user() { try { return String(APP.username || ''); } catch (_) { return ''; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} return null; }
  function clickOrig(id) { var b = $(id); if (b) { b.click(); return true; } return false; }

  var AVATARS = ['🦊', '🐺', '🦁', '🐯', '🐼', '🐨', '🐸', '🦉', '🐲', '🦄', '🐙', '🦈', '🐧', '🦅', '🐻', '🐰', '🤖', '👻', '💀', '👑', '🔥', '⚡', '🌙', '⭐', '🎯', '🏆', '⚔️', '🛡️'];
  var FRAMES = ['#ffd23f', '#35e0c4', '#ff4fd8', '#6aa7ff', '#ff7a18', '#7dff6a', '#ff4d4d', '#ffffff'];
  var TITLES = ['Nouveau combattant', 'Chasseur de galette', 'Lame rapide', 'Roi de l’arène', 'Légende du lobby', 'Gardien du trône', 'Ombre silencieuse', 'Pro du top 3'];
  var BANNERS = [
    ['Nuit', 'linear-gradient(120deg,#0e1a3a,#1b2f6b)'], ['Braise', 'linear-gradient(120deg,#3a0e0e,#b5351c)'],
    ['Forêt', 'linear-gradient(120deg,#07261a,#1d7a4a)'], ['Aurore', 'linear-gradient(120deg,#12304a,#6a3fb5)'],
    ['Or', 'linear-gradient(120deg,#3a2a05,#d9a521)'], ['Néon', 'linear-gradient(120deg,#1a0535,#e02fb0)']
  ];
  var ICONS = { random: '🎲', frappe: '⚔️', couronne: '👑', maxitrone: '🏰', laser: '🔦', ranked: '🏆' };
  var EQ = { dancing: '💗', nightark: '🌙', bluwer: '🔵', animo: '🐆', archi: '💣', conceric: '🎤', invisible: '👻', ice: '❄️', fog: '🌫️', heal: '💚', cow: '🐄', bolt: '⚡', mortar: '🦁' };

  /* ---------------- profil personnalisé (local, par joueur) ---------------- */
  function pkey() { return 'trugo_lv2_prof_' + user(); }
  function getProf() {
    var d = { avatar: '🦊', frame: FRAMES[0], title: TITLES[0], banner: 0 };
    try { var o = JSON.parse(ls(pkey()) || '{}'); for (var k in o) d[k] = o[k]; } catch (_) {}
    return d;
  }
  function setProf(p) { ls(pkey(), JSON.stringify(p)); renderProfile(); }

  /* ---------------- construction ---------------- */
  var root, rail, built = false, railOpen = false, active = 'home', rankedOn = false;
  var ARROW = '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>';
  function build() {
    var lobby = $('screen-lobby'); if (!lobby || built) return; built = true;
    document.documentElement.classList.add('lv2-on');
    rankedOn = ls('trugo_lv2_ranked') === '1';
    root = document.createElement('div'); root.id = 'lv2';
    root.innerHTML =
      '<div class="lv2-tl">' +
        '<button type="button" class="lv2-prof" id="lv2-prof" aria-label="Mon profil"><span class="lv2-av" id="lv2-av"></span><span class="lv2-who"><b id="lv2-name"></b><small id="lv2-title"></small></span><i class="lv2-pen">✎</i></button>' +
        '<button type="button" class="medal-counter lv2-medal" id="lv2-medal" aria-label="Médailles">🏅 <span id="lv2-medal-n">0</span><small id="lv2-league"></small></button>' +
        '<div class="lv2-stack"><button type="button" class="lv2-chip" id="lv2-level">⭐ Niveau 1</button><button type="button" class="lv2-chip" id="lv2-equip" aria-label="Équipement"></button></div>' +
      '</div>' +
      '<div class="lv2-top"><button type="button" class="lv2-pill" id="lv2-season"><span>🎄</span>Saison<i class="lv2-dot" hidden></i></button><button type="button" class="lv2-pill" id="lv2-quests"><span>📜</span>Quêtes<i class="lv2-dot" hidden></i></button></div>' +
      '<div class="lv2-tr"><button type="button" class="lv2-sq" id="lv2-gear" aria-label="Paramètres"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg></button>' +
        '<button type="button" class="lv2-sq" id="lv2-burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>' +
      '<nav class="lv2-rail" id="lv2-rail" aria-hidden="true"><div class="lv2-ind" id="lv2-ind"></div>' +
        '<button type="button" class="lv2-tab" data-tab="shop" aria-label="Magasin"><svg viewBox="0 0 24 24"><path d="M4 8l1-4h14l1 4M4 8v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8M4 8h16M9 12a3 3 0 0 0 6 0"/></svg><small>Magasin</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="home" aria-label="Lobby"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg><small>Lobby</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="group" aria-label="Personnage et amis"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg><small>Personnage</small></button>' +
      '</nav>' +
      '<div class="lv2-bl">' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-pass"><svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM9 6v12"/></svg><span>Pass</span></button>' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-char"><svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 12c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5Z"/></svg><span>Personnage</span></button>' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-eq"><svg viewBox="0 0 24 24"><path d="m14.5 4.5 5 5M13 6l5 5M4 20l5.5-5.5M6.5 3.5l14 14M3.5 6.5l14 14M8 8l8 8"/></svg><span>Équipement</span></button>' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-info"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>Infos</span></button>' +
      '</div>' +
      '<div class="lv2-br"><button type="button" class="laser-mode-btn lv2-mode" id="lv2-mode" aria-label="Changer de mode de jeu">' + ARROW + '<span id="lv2-mode-l">Normal</span></button><button type="button" class="play-btn lv2-play" id="lv2-play"><span>JOUER</span></button></div>';
    lobby.appendChild(root);
    rail = $('lv2-rail');
    var fr = document.createElement('button'); fr.type = 'button'; fr.id = 'lv2-friends'; fr.className = 'lv2-friends';
    fr.innerHTML = '<span>👥</span>Amis<b hidden></b>'; fr.hidden = true; document.body.appendChild(fr);
    fr.addEventListener('click', function () { try { TrugoFriends.open(); } catch (_) {} });
    wire(); renderProfile(); sync(); setInterval(sync, 500);
    var mq=0;new MutationObserver(function () { if (mq) return; mq=requestAnimationFrame(function(){ mq=0; syncActive(); decorateModePanel(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
    syncActive(); positionInd(); placeIndicator();
  }

  /* ---------------- câblage ---------------- */
  function wire() {
    $('lv2-prof').addEventListener('click', openProfile);
    $('lv2-medal').addEventListener('click', function () { clickOrig('lobby-points'); });
    $('lv2-level').addEventListener('click', function () { clickOrig('lobby-level-button'); });
    $('lv2-equip').addEventListener('click', function () { clickOrig('btn-equipment'); });
    $('lv2-season').addEventListener('click', function () { try { Shop.openSeason(); } catch (_) { clickOrig('btn-season'); } });
    $('lv2-quests').addEventListener('click', function () { try { Quests.open(); } catch (_) { clickOrig('btn-quests'); } });
    $('lv2-gear').addEventListener('click', openSettings);
    $('lv2-burger').addEventListener('click', function () { toggleRail(); });
    $('lv2-pass').addEventListener('click', openPass);
    $('lv2-char').addEventListener('click', function () { clickOrig('btn-character'); });
    $('lv2-eq').addEventListener('click', function () { clickOrig('btn-equipment'); });
    $('lv2-info').addEventListener('click', openInfos);
    $('lv2-mode').addEventListener('click', function () { if (!clickOrig('btn-laser-mode')) { try { ModePanel.open(); } catch (_) {} } });
    $('lv2-play').addEventListener('click', function () {
      if (rankedOn && $('btn-ranked')) $('btn-ranked').click(); else clickOrig('btn-play');
    });
    wireRail();
    document.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('#mode-panel .mp-mode[data-mode]') : null;
      if (c && !c.hasAttribute('data-lv2')) { rankedOn = false; ls('trugo_lv2_ranked', null); sync(); }
    }, true);
  }
  function openPass() {
    try { Shop.open(); setTimeout(function () { var b = $('pass-banner'); if (b) b.click(); }, 420); } catch (_) { clickOrig('btn-open-pass'); }
  }

  /* ---------------- rail latéral (clic ou glisser) ---------------- */
  var TABS = ['shop', 'home', 'group'];
  function toggleRail(force) {
    railOpen = force === undefined ? !railOpen : !!force;
    rail.classList.toggle('open', railOpen); rail.setAttribute('aria-hidden', railOpen ? 'false' : 'true');
    var b = $('lv2-burger'); b.classList.toggle('on', railOpen); b.setAttribute('aria-expanded', railOpen ? 'true' : 'false');
    if (railOpen) placeIndicator();
  }
  function tabEls() { return QA('.lv2-tab', rail); }
  function placeIndicator(idx) {
    var i = idx == null ? TABS.indexOf(active) : idx, t = tabEls()[i], ind = $('lv2-ind'); if (!t || !ind) return;
    ind.style.transform = 'translateY(' + t.offsetTop + 'px)'; ind.style.height = t.offsetHeight + 'px';
    tabEls().forEach(function (x, k) { x.classList.toggle('sel', k === i); });
  }
  function positionInd() { setTimeout(placeIndicator, 60); }
  function tabAtY(y) {
    var els = tabEls(), best = 0, d = 1e9;
    els.forEach(function (t, k) { var r = t.getBoundingClientRect(), m = Math.abs(y - (r.top + r.height / 2)); if (m < d) { d = m; best = k; } });
    return best;
  }
  function wireRail() {
    var dragging = false, moved = false, y0 = 0;
    rail.addEventListener('pointerdown', function (e) {
      dragging = true; moved = false; y0 = e.clientY; rail.classList.add('drag');
      try { rail.setPointerCapture(e.pointerId); } catch (_) {}
      placeIndicator(tabAtY(e.clientY));
    });
    rail.addEventListener('pointermove', function (e) {
      if (!dragging) return; if (Math.abs(e.clientY - y0) > 5) moved = true;
      placeIndicator(tabAtY(e.clientY));
    });
    function end(e) {
      if (!dragging) return; dragging = false; rail.classList.remove('drag');
      var idx = tabAtY(e.clientY); activate(TABS[idx]);
    }
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', function () { dragging = false; rail.classList.remove('drag'); placeIndicator(); });
  }
  function closeAllPanels() {
    try { var s = $('shop'); if (s && s.classList.contains('open')) Shop.close(); } catch (_) {}
    QA('.panel.open').forEach(function (p) { var x = Q('.panel-close', p); if (x) x.click(); else p.classList.remove('open'); });
  }
  function activate(tab) {
    active = tab; placeIndicator();
    if (tab === 'shop') { closeAllPanels(); try { Shop.open(); } catch (_) { clickOrig('btn-shop'); } }
    else if (tab === 'group') { closeAllPanels(); try { var s = $('shop'); if (s && s.classList.contains('open')) Shop.close(); } catch (_) {} setTimeout(function () { clickOrig('btn-groups'); }, 60); }
    else { closeAllPanels(); }
    setTimeout(function () { toggleRail(false); }, 380);
  }
  function groupOpen() {
    return !!Q('.panel.open[id*="group" i], .panel.open[id="panel-team"], [id*="group" i].open:not(#lv2):not(#lv2-rail), [class*="groups-panel" i].open');
  }
  function shopOpen() { var s = $('shop'); return !!(s && s.classList.contains('open')); }
  function syncActive() {
    if (!built) return;
    var a = shopOpen() ? 'shop' : (groupOpen() ? 'group' : 'home');
    if (a !== active) { active = a; placeIndicator(); }
    var fr = $('lv2-friends'); if (fr) fr.hidden = !(a === 'group');
  }

  /* ---------------- affichage et synchro des valeurs ---------------- */
  function renderProfile() {
    if (!built) return; var p = getProf(), card = $('lv2-prof');
    $('lv2-av').textContent = p.avatar; $('lv2-av').style.borderColor = p.frame; $('lv2-av').style.boxShadow = '0 0 14px ' + p.frame + '88';
    $('lv2-name').textContent = user() || 'Joueur'; $('lv2-title').textContent = p.title;
    card.style.backgroundImage = (BANNERS[p.banner] || BANNERS[0])[1]; card.style.borderColor = p.frame + 'aa';
  }
  var lastUser = null;
  function sync() {
    if (!built) return;
    if (user() !== lastUser) { lastUser = user(); renderProfile(); }
    var m = $('lobby-medal-count'); $('lv2-medal-n').textContent = m ? m.textContent : '0';
    var l = $('lobby-league'); $('lv2-league').textContent = l ? l.textContent : '';
    var lv = $('lobby-level-button'); $('lv2-level').textContent = lv ? lv.textContent : '⭐ Niveau 1';
    try { var eq = (APP.equipment || []).slice(0, 3).map(function (t) { return EQ[t] || '•'; }).join(' '); $('lv2-equip').textContent = '🎒 ' + eq; } catch (_) {}
    var ms = $('laser-mode-label'), lab = ms ? ms.textContent : 'Normal', ic = ICONS.random;
    for (var k in { frappe: 1, couronne: 1, maxitrone: 1, laser: 1 }) { if (lab.toLowerCase().indexOf(k.slice(0, 4)) === 0) ic = ICONS[k]; }
    var ml = $('lv2-mode-l'); var txt = rankedOn ? '🏆 Classé' : ic + ' ' + lab; if (ml.textContent !== txt) ml.textContent = txt;
    var op = $('btn-play'), np = $('lv2-play');
    if (op && np) { np.classList.toggle('laser-neon', op.classList.contains('laser-neon') && !rankedOn); np.classList.toggle('ranked', rankedOn); }
    dot('lv2-season', $('btn-season')); dot('lv2-quests', $('btn-quests'));
    var s = $('btn-staff'); // le bouton staff reste accessible
    var st = $('lv2-staff');
    if (s && !s.hidden) { if (!st) { st = document.createElement('button'); st.type = 'button'; st.id = 'lv2-staff'; st.className = 'lv2-pill'; st.innerHTML = '<span>🛡️</span>Staff'; st.addEventListener('click', function () { clickOrig('btn-staff'); }); Q('.lv2-top', root).appendChild(st); } }
    else if (st) st.remove();
    var fb = Q('.fh-bd', $('fh-open') || document.body), lb = Q('b', $('lv2-friends'));
    if (lb && fb) { lb.textContent = fb.textContent; lb.hidden = fb.hidden; }
    syncActive();
  }
  function dot(id, orig) { var d = Q('.lv2-dot', $(id)); if (d) d.hidden = !(orig && orig.classList.contains('has-gift')); }

  /* ---------------- sélection du mode : « Classé » ---------------- */
  function decorateModePanel() {
    var g = Q('#mode-panel .mp-grid'); if (!g) return;
    if (!Q('[data-lv2="ranked"]', g)) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mp-mode lv2-ranked'; b.setAttribute('data-lv2', 'ranked'); b.style.setProperty('--i', 5);
      b.innerHTML = '<span class="mp-ico">🏆</span><b>Classé</b><small>Combats classés : monte en ligue</small><i class="mp-check">✓</i>';
      b.addEventListener('click', function (e) {
        e.stopPropagation(); rankedOn = true; ls('trugo_lv2_ranked', '1');
        try { ModePanel.close(); } catch (_) {} sync();
      });
      g.appendChild(b);
    }
    QA('.mp-mode', g).forEach(function (x) { if (x.hasAttribute('data-lv2')) x.classList.toggle('sel', rankedOn); else if (rankedOn) x.classList.remove('sel'); });
  }

  /* ---------------- feuilles (profil, paramètres, infos) ---------------- */
  function sheet(id, html, onOpen) {
    var s = $(id); if (s) s.remove();
    s = document.createElement('div'); s.id = id; s.className = 'lv2-sheet';
    s.innerHTML = '<div class="lv2-card"><button type="button" class="lv2-x" aria-label="Fermer">✕</button>' + html + '</div>';
    document.body.appendChild(s);
    function close() { s.classList.add('out'); setTimeout(function () { s.remove(); }, 220); }
    s.addEventListener('click', function (e) { if (e.target === s || e.target.closest('.lv2-x')) close(); });
    requestAnimationFrame(function () { s.classList.add('in'); });
    if (onOpen) onOpen(s, close); return s;
  }
  function msg(s, t, ok) { var m = Q('.lv2-msg', s); if (m) { m.textContent = t; m.className = 'lv2-msg ' + (ok ? 'ok' : 'ko'); } }
  function api(path, body) {
    return fetch('/api/auth/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status); return d; }); });
  }
  function migrateKeys(a, b) {
    try {
      var keys = []; for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      keys.forEach(function (k) { if (k && k.length > a.length + 1 && k.slice(-(a.length + 1)) === '_' + a) { var nk = k.slice(0, -a.length) + b; if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k)); } });
    } catch (_) {}
  }

  function openProfile() {
    var p = getProf();
    sheet('lv2-prof-sheet',
      '<h3>Mon profil</h3>' +
      '<div class="lv2-prev" id="lv2-prev"><span class="lv2-av big" id="lv2-pav"></span><span><b id="lv2-pn"></b><small id="lv2-pt"></small></span></div>' +
      '<div class="lv2-row"><input id="lv2-newname" maxlength="30" autocomplete="off" placeholder="Nouveau pseudo"><button type="button" class="lv2-btn" id="lv2-rename">Changer le pseudo</button></div><p class="lv2-msg"></p>' +
      '<h4>Avatar</h4><div class="lv2-grid av">' + AVATARS.map(function (a) { return '<button type="button" data-av="' + a + '">' + a + '</button>'; }).join('') + '</div>' +
      '<h4>Couleur du cadre</h4><div class="lv2-grid fr">' + FRAMES.map(function (c) { return '<button type="button" data-fr="' + c + '" style="background:' + c + '"></button>'; }).join('') + '</div>' +
      '<h4>Titre</h4><div class="lv2-grid ti">' + TITLES.map(function (t) { return '<button type="button" data-ti="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<h4>Bannière</h4><div class="lv2-grid bn">' + BANNERS.map(function (b, i) { return '<button type="button" data-bn="' + i + '" style="background:' + b[1] + '">' + b[0] + '</button>'; }).join('') + '</div>',
      function (s, close) {
        function paint() {
          var q = getProf(), pv = Q('#lv2-prev', s);
          Q('#lv2-pav', s).textContent = q.avatar; Q('#lv2-pav', s).style.borderColor = q.frame; Q('#lv2-pn', s).textContent = user(); Q('#lv2-pt', s).textContent = q.title;
          pv.style.backgroundImage = (BANNERS[q.banner] || BANNERS[0])[1]; pv.style.borderColor = q.frame;
          QA('[data-av]', s).forEach(function (b) { b.classList.toggle('sel', b.dataset.av === q.avatar); });
          QA('[data-fr]', s).forEach(function (b) { b.classList.toggle('sel', b.dataset.fr === q.frame); });
          QA('[data-ti]', s).forEach(function (b) { b.classList.toggle('sel', b.dataset.ti === q.title); });
          QA('[data-bn]', s).forEach(function (b) { b.classList.toggle('sel', +b.dataset.bn === q.banner); });
        }
        s.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return; var q = getProf(), ch = true;
          if (b.dataset.av) q.avatar = b.dataset.av; else if (b.dataset.fr) q.frame = b.dataset.fr; else if (b.dataset.ti) q.title = b.dataset.ti; else if (b.dataset.bn) q.banner = +b.dataset.bn; else ch = false;
          if (ch) { setProf(q); paint(); }
        });
        Q('#lv2-rename', s).addEventListener('click', function () {
          var nn = Q('#lv2-newname', s).value.trim(), old = user();
          if (!/^[a-zA-Z0-9_-]{3,30}$/.test(nn)) { msg(s, 'Pseudo invalide : 3 à 30 caractères (lettres, chiffres, _ ou -).', false); return; }
          if (nn === old) { msg(s, 'C’est déjà ton pseudo.', false); return; }
          msg(s, 'Changement en cours…', true);
          api('rename', { username: nn }).then(function (d) {
            var name = (d.user && d.user.username) || nn;
            var pr = ls('trugo_lv2_prof_' + old); migrateKeys(old, name);
            try { APP.username = name; } catch (_) {}
            if (pr) ls('trugo_lv2_prof_' + name, pr);
            var u = $('lobby-username'); if (u) u.textContent = name;
            lastUser = null; sync(); paint(); msg(s, 'Pseudo changé : ' + name, true);
          }).catch(function (er) { msg(s, er.message, false); });
        });
        paint();
      });
  }

  function openSettings() {
    sheet('lv2-set-sheet',
      '<h3>Paramètres</h3><p class="lv2-who2">Connecté en tant que <b>' + esc(user() || 'invité') + '</b></p>' +
      '<div class="lv2-list">' +
        '<button type="button" class="lv2-item" id="lv2-s-name"><span>✏️</span>Changer de pseudo</button>' +
        '<button type="button" class="lv2-item" id="lv2-s-pwd"><span>🔑</span>Changer de mot de passe</button>' +
        '<button type="button" class="lv2-item" id="lv2-s-acc"><span>🔁</span>Changer de compte</button>' +
        '<button type="button" class="lv2-item" id="lv2-s-more"><span>⚙️</span>Plus de paramètres</button>' +
        '<button type="button" class="lv2-item danger" id="lv2-s-out"><span>🚪</span>Se déconnecter</button>' +
      '</div><div id="lv2-pwd-box" hidden><input type="password" id="lv2-p0" placeholder="Mot de passe actuel" autocomplete="current-password"><input type="password" id="lv2-p1" placeholder="Nouveau mot de passe (10 caractères minimum)" autocomplete="new-password"><input type="password" id="lv2-p2" placeholder="Confirmer le nouveau mot de passe" autocomplete="new-password"><button type="button" class="lv2-btn" id="lv2-p-ok">Valider</button></div><p class="lv2-msg"></p>',
      function (s, close) {
        Q('#lv2-s-name', s).addEventListener('click', function () { close(); setTimeout(openProfile, 240); });
        Q('#lv2-s-pwd', s).addEventListener('click', function () { var b = Q('#lv2-pwd-box', s); b.hidden = !b.hidden; });
        Q('#lv2-s-more', s).addEventListener('click', function () { close(); setTimeout(function () { clickOrig('btn-open-settings'); }, 240); });
        function out() { return api('logout').catch(function () {}).then(function () { try { localStorage.removeItem('trugo_session'); } catch (_) {} location.reload(); }); }
        Q('#lv2-s-out', s).addEventListener('click', out); Q('#lv2-s-acc', s).addEventListener('click', out);
        Q('#lv2-p-ok', s).addEventListener('click', function () {
          var a = Q('#lv2-p0', s).value, b = Q('#lv2-p1', s).value, c = Q('#lv2-p2', s).value;
          if (b.length < 10) { msg(s, 'Le nouveau mot de passe doit faire au moins 10 caractères.', false); return; }
          if (b !== c) { msg(s, 'Les deux mots de passe ne correspondent pas.', false); return; }
          msg(s, 'Envoi…', true);
          api('password', { current: a, next: b }).then(function () { msg(s, 'Mot de passe modifié.', true); Q('#lv2-pwd-box', s).hidden = true; })
            .catch(function (er) { msg(s, er.message, false); });
        });
      });
  }

  /* ---------------- Infos : ouvre le bouton « infos » existant, sinon un guide ---------------- */
  function findInfosBtn() {
    var c = QA('button,a,[role=button]'), i, e, t;
    for (i = 0; i < c.length; i++) {
      e = c[i]; if (e.closest('#lv2') || e.id === 'lv2-info' || e.closest('.lv2-sheet')) continue;
      t = (e.textContent || '').trim();
      if (/^\W*infos?\W*$/i.test(t) || /^btn-infos?$/i.test(e.id) || /info/i.test(e.getAttribute('aria-label') || '')) return e;
    }
    return null;
  }
  function openInfos() {
    var b = findInfosBtn(); if (b) { b.click(); return; }
    sheet('lv2-info-sheet',
      '<h3>Infos</h3><div class="lv2-guide">' +
      '<h4>🎮 Les modes</h4><p><b>Frappe Dolling</b> : le plus d’éliminations gagne. <b>Couronne Hunter</b> : garde la couronne le plus longtemps. <b>Maxitrone</b> : protège ton trône. <b>Laser Game</b> : 3 minutes de tirs lasers. <b>Classé</b> : monte en ligue.</p>' +
      '<h4>🏅 Médailles et niveau</h4><p>Les médailles font monter ton niveau (100 médailles = 1 niveau) et ton rang de ligue.</p>' +
      '<h4>🎒 Équipements</h4><p>Choisis jusqu’à 3 équipements dans « Équipement », puis utilise-les en combat.</p>' +
      '<h4>🎫 Pass et boîtes</h4><p>Un combat dans le top 3 fait monter d’un palier du Pass. Les boîtes s’ouvrent en les tapotant.</p>' +
      '<h4>🎄 Saison</h4><p>Le bouton Saison montre le temps restant et les événements à venir.</p></div>');
  }

  /* ---------------- démarrage ---------------- */
  function boot() { if ($('screen-lobby')) build(); else document.addEventListener('DOMContentLoaded', build); }
  window.TrugoLobby2 = { rebuild: function () { renderProfile(); sync(); }, openProfile: openProfile, openSettings: openSettings, toggleRail: toggleRail, activate: activate };
  boot();
})();
