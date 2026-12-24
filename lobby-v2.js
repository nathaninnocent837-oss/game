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
      '<div class="lv2-tr"><button type="button" class="lv2-sq" id="lv2-gear" aria-label="Paramètres"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg></button>' +
        '<button type="button" class="lv2-sq" id="lv2-burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>' +
      '<nav class="lv2-rail" id="lv2-rail" aria-hidden="true"><div class="lv2-ind" id="lv2-ind"></div>' +
        '<button type="button" class="lv2-tab" data-tab="shop" aria-label="Magasin"><svg viewBox="0 0 24 24"><path d="M4 8l1-4h14l1 4M4 8v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8M4 8h16M9 12a3 3 0 0 0 6 0"/></svg><small>Magasin</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="home" aria-label="Lobby"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg><small>Lobby</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="group" aria-label="Personnage et amis"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg><small>Personnage</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="team" aria-label="Équipe"><span class="lv2-emo">🤝</span><small>Équipe</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="trn" aria-label="Tournois"><span class="lv2-emo">⭐</span><small>Tournois</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="rank" aria-label="Classement"><svg viewBox="0 0 24 24"><path d="M3 21h18M4 21v-8h5v8M9.5 21V7h5v14M15 21v-5h5v5"/><path d="M12 2.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z"/></svg><small>Classement</small></button>' +
        '<button type="button" class="lv2-tab" data-tab="staff" aria-label="Staff" hidden><svg viewBox="0 0 24 24"><path d="M3 18h18v2.2H3zM3 7l4.6 4.2L12 4l4.4 7.2L21 7l-2 9.2H5z"/></svg><small>Staff</small></button>' +
      '</nav>' +
      '<div class="lv2-bl">' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-pass"><svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM9 6v12"/></svg><span>Pass</span></button>' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-char"><svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 12c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5Z"/></svg><span>Personnage</span></button>' +
        '<button type="button" class="icon-btn stacked lv2-b" id="lv2-info"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>Infos</span></button>' +
        '<div class="lv2-sw"><div class="lv2-bub" id="lv2-bub" aria-live="polite"></div><button type="button" class="icon-btn stacked lv2-b lv2-seasbtn" id="lv2-seasonal"><svg viewBox="0 0 24 24"><path d="M12 2v20M4.2 7l15.6 10M19.8 7L4.2 17M9 4l3 2 3-2M9 20l3-2 3 2"/></svg><span>Saisonnier</span><i class="lv2-dot" hidden></i></button></div>' +
      '</div>' +
      '<div class="lv2-br"><button type="button" class="laser-mode-btn lv2-mode" id="lv2-mode" aria-label="Changer de mode de jeu">' + ARROW + '<span id="lv2-mode-l">Normal</span></button><button type="button" class="play-btn lv2-play" id="lv2-play"><span>JOUER</span></button></div>';
    lobby.appendChild(root);
    rail = $('lv2-rail');
    for (var q = 0; q < 7; q++) { var bb = document.createElement('i'); bb.className = 'lv2-bubl'; bb.style.cssText = 'left:' + (8 + Math.random() * 78) + '%;width:' + (5 + Math.random() * 8) + 'px;height:' + (5 + Math.random() * 8) + 'px;animation-delay:' + (Math.random() * 6).toFixed(1) + 's;animation-duration:' + (5 + Math.random() * 5).toFixed(1) + 's'; rail.appendChild(bb); }
    var fr = document.createElement('button'); fr.type = 'button'; fr.id = 'lv2-friends'; fr.className = 'lv2-friends';
    fr.innerHTML = '<span>👥</span>Amis<b hidden></b>'; fr.hidden = true; document.body.appendChild(fr);
    fr.addEventListener('click', function () { try { TrugoFriends.open(); } catch (_) {} });
    wire(); renderProfile(); sync(); setInterval(sync, 500);
    var mq=0;new MutationObserver(function () { if (mq) return; mq=requestAnimationFrame(function(){ mq=0; syncActive(); decorateModePanel(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
    syncActive(); positionInd(); placeIndicator(); decorateCharacter(); bubbleLoop(); setInterval(function () { decorateShop(); decorateCharacter(); decorateStaff(); }, 700); setTimeout(grantPoll, 4000); setInterval(grantPoll, 60000);
  }

  /* ---------------- câblage ---------------- */
  function wire() {
    $('lv2-prof').addEventListener('click', openProfile);
    $('lv2-medal').addEventListener('click', function () { clickOrig('lobby-points'); });
    $('lv2-level').addEventListener('click', function () { clickOrig('lobby-level-button'); });
    $('lv2-equip').addEventListener('click', function () { clickOrig('btn-equipment'); });
    $('lv2-seasonal').addEventListener('click', openSeasonal);
    $('lv2-gear').addEventListener('click', openSettings);
    $('lv2-burger').addEventListener('click', function () { toggleRail(); });
    $('lv2-pass').addEventListener('click', openPass);
    $('lv2-char').addEventListener('click', function () { clickOrig('btn-character'); });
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
  function TABS() { return tabEls().map(function (t) { return t.dataset.tab; }); }
  function toggleRail(force) {
    railOpen = force === undefined ? !railOpen : !!force;
    rail.classList.toggle('open', railOpen); rail.setAttribute('aria-hidden', railOpen ? 'false' : 'true');
    var b = $('lv2-burger'); b.classList.toggle('on', railOpen); b.setAttribute('aria-expanded', railOpen ? 'true' : 'false');
    if (railOpen) { placeIndicator(null, true); setTimeout(function () { placeIndicator(null, true); }, 450); }
  }
  function tabEls() { return QA('.lv2-tab', rail).filter(function (t) { return !t.hidden; }); }
  /* curseur « verre liquide » : ressort + étirement selon la vitesse */
  var IND = { y: 0, v: 0, ty: 0, h: 50, drag: false, raf: 0, last: 0 };
  function placeIndicator(idx, jump) {
    var i = idx == null ? TABS().indexOf(active) : idx, t = tabEls()[i], ind = $('lv2-ind'); if (!t || !ind) return;
    IND.h = t.offsetHeight; ind.style.height = IND.h + 'px'; IND.ty = t.offsetTop;
    if (jump) { IND.y = IND.ty; IND.v = 0; paintInd(); } else kickInd();
  }
  function kickInd() { if (!IND.raf) { IND.last = performance.now(); IND.raf = requestAnimationFrame(stepInd); } }
  function stepInd(now) {
    var dt = Math.min(.032, (now - IND.last) / 1000 || .016); IND.last = now;
    var k = IND.drag ? 320 : 170, c = IND.drag ? 30 : 12.5;
    IND.v += ((IND.ty - IND.y) * k - IND.v * c) * dt; IND.y += IND.v * dt; paintInd();
    if (Math.abs(IND.v) > 3 || Math.abs(IND.ty - IND.y) > .5) IND.raf = requestAnimationFrame(stepInd);
    else { IND.y = IND.ty; IND.v = 0; IND.raf = 0; paintInd(); }
  }
  function paintInd() {
    var ind = $('lv2-ind'); if (!ind) return;
    var sp = Math.min(1, Math.abs(IND.v) / 1100), sy = 1 + sp * .5, sx = 1 - sp * .16;
    ind.style.transform = 'translateY(' + IND.y.toFixed(1) + 'px) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
    ind.style.setProperty('--sp', sp.toFixed(2));
    var cy = IND.y + IND.h / 2;
    tabEls().forEach(function (t) {
      var d = Math.abs(t.offsetTop + t.offsetHeight / 2 - cy), f = Math.max(0, 1 - d / (t.offsetHeight * 1.15));
      t.style.setProperty('--f', f.toFixed(3)); t.classList.toggle('sel', d < t.offsetHeight / 2);
    });
  }
  function positionInd() { setTimeout(function () { placeIndicator(null, true); }, 60); }
  function tabAtY(y) {
    var els = tabEls(), best = 0, d = 1e9;
    els.forEach(function (t, k) { var r = t.getBoundingClientRect(), m = Math.abs(y - (r.top + r.height / 2)); if (m < d) { d = m; best = k; } });
    return best;
  }
  function localY(e) {
    var els = tabEls(), r = rail.getBoundingClientRect(), y = e.clientY - r.top - rail.clientTop - IND.h / 2;
    return Math.max(els[0].offsetTop - 6, Math.min(els[els.length - 1].offsetTop + 6, y));
  }
  function ripple(t, e) {
    var r = document.createElement('i'), b = t.getBoundingClientRect(); r.className = 'lv2-rip';
    r.style.left = (e.clientX - b.left) + 'px'; r.style.top = (e.clientY - b.top) + 'px'; t.appendChild(r); setTimeout(function () { r.remove(); }, 650);
  }
  function wireRail() {
    var dragging = false;
    rail.addEventListener('pointerdown', function (e) {
      dragging = true; IND.drag = true; rail.classList.add('drag');
      try { rail.setPointerCapture(e.pointerId); } catch (_) {}
      var t = e.target.closest ? e.target.closest('.lv2-tab') : null; if (t) ripple(t, e);
      IND.ty = localY(e); kickInd();
    });
    rail.addEventListener('pointermove', function (e) { if (!dragging) return; IND.ty = localY(e); kickInd(); });
    function end(e) {
      if (!dragging) return; dragging = false; IND.drag = false; rail.classList.remove('drag');
      var els = tabEls(), cy = IND.ty + IND.h / 2, best = 0, d = 1e9;
      els.forEach(function (t, k) { var m = Math.abs(t.offsetTop + t.offsetHeight / 2 - cy); if (m < d) { d = m; best = k; } });
      placeIndicator(best); activate(TABS()[best]);
    }
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', function () { dragging = false; IND.drag = false; rail.classList.remove('drag'); placeIndicator(); });
  }
  function closeAllPanels() {
    try { var s = $('shop'); if (s && s.classList.contains('open')) Shop.close(); } catch (_) {}
    QA('.panel.open').forEach(function (p) { var x = Q('.panel-close', p); if (x) x.click(); else p.classList.remove('open'); });
  }
  function activate(tab) {
    active = tab; placeIndicator(null);
    if (tab === 'shop') { closeAllPanels(); try { Shop.open(); } catch (_) { clickOrig('btn-shop'); } }
    else if (tab === 'group') { closeAllPanels(); try { var s = $('shop'); if (s && s.classList.contains('open')) Shop.close(); } catch (_) {} setTimeout(function () { clickOrig('btn-groups'); }, 60); }
    else if (tab === 'team') { closeAllPanels(); setTimeout(function () { if (window.TrugoTeam) TrugoTeam.open(); else clickOrig('btn-team'); }, 60); }
    else if (tab === 'trn') { closeAllPanels(); setTimeout(function () { try { TrugoTrn.open(); } catch (_) {} }, 60); }
    else if (tab === 'rank') { try { TrugoTrn.openRank(); } catch (_) { closeAllPanels(); } }
    else if (tab === 'staff') { closeAllPanels(); setTimeout(function () { clickOrig('btn-staff'); }, 60); }
    else { closeAllPanels(); }
    setTimeout(function () { toggleRail(false); }, 380);
  }
  function groupOpen() {
    return !!Q('.panel.open[id*="group" i], .panel.open[id="panel-team"], [id*="group" i].open:not(#lv2):not(#lv2-rail), [class*="groups-panel" i].open');
  }
  function shopOpen() { var s = $('shop'); return !!(s && s.classList.contains('open')); }
  function syncActive() {
    if (!built) return;
    var a = shopOpen() ? 'shop' : (Q('#panel-staff.open') ? 'staff' : (Q('#panel-team.open') ? 'team' : (groupOpen() ? 'group' : 'home')));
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
    if (user() !== lastUser) { lastUser = user(); renderProfile(); setTimeout(grantPoll, 1500); }
    var m = $('lobby-medal-count'); $('lv2-medal-n').textContent = m ? m.textContent : '0';
    var l = $('lobby-league'); $('lv2-league').textContent = l ? l.textContent : '';
    var lv = $('lobby-level-button'); $('lv2-level').textContent = lv ? lv.textContent : '⭐ Niveau 1';
    try { var eq = (APP.equipment || []).slice(0, 3).map(function (t) { return EQ[t] || '•'; }).join(' '); $('lv2-equip').textContent = '🎒 ' + eq; } catch (_) {}
    var ms = $('laser-mode-label'), lab = ms ? ms.textContent : 'Normal', ic = ICONS.random;
    for (var k in { frappe: 1, couronne: 1, maxitrone: 1, laser: 1 }) { if (lab.toLowerCase().indexOf(k.slice(0, 4)) === 0) ic = ICONS[k]; }
    var ml = $('lv2-mode-l'); var txt = rankedOn ? '🏆 Classé' : ic + ' ' + lab; if (ml.textContent !== txt) ml.textContent = txt;
    var op = $('btn-play'), np = $('lv2-play');
    if (op && np) { np.classList.toggle('laser-neon', op.classList.contains('laser-neon') && !rankedOn); np.classList.toggle('ranked', rankedOn); }
    var dd = Q('.lv2-dot', $('lv2-seasonal')), b1 = $('btn-season'), b2 = $('btn-quests');
    if (dd) dd.hidden = !((b1 && b1.classList.contains('has-gift')) || (b2 && b2.classList.contains('has-gift')));
    var sb = $('btn-staff'), stt = Q('.lv2-tab[data-tab=staff]', rail), vis = !!(sb && !sb.hidden && !sb.hasAttribute('hidden'));
    if (stt && stt.hidden === vis) { stt.hidden = !vis; placeIndicator(); }
    var fb = Q('.fh-bd', $('fh-open') || document.body), lb = Q('b', $('lv2-friends'));
    if (lb && fb) { lb.textContent = fb.textContent; lb.hidden = fb.hidden; }
    syncActive();
  }
  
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
    if (window.TrugoInfos) { TrugoInfos.open(); return; }
    var b = findInfosBtn(); if (b) { b.click(); return; }
    sheet('lv2-info-sheet',
      '<h3>Infos</h3><div class="lv2-guide">' +
      '<h4>🎮 Les modes</h4><p><b>Frappe Dolling</b> : le plus d’éliminations gagne. <b>Couronne Hunter</b> : garde la couronne le plus longtemps. <b>Maxitrone</b> : protège ton trône. <b>Laser Game</b> : 3 minutes de tirs lasers. <b>Classé</b> : monte en ligue.</p>' +
      '<h4>🏅 Médailles et niveau</h4><p>Les médailles font monter ton niveau (100 médailles = 1 niveau) et ton rang de ligue.</p>' +
      '<h4>🎒 Équipements</h4><p>Choisis jusqu’à 3 équipements dans « Équipement », puis utilise-les en combat.</p>' +
      '<h4>🎫 Pass et boîtes</h4><p>Un combat dans le top 3 fait monter d’un palier du Pass. Les boîtes s’ouvrent en les tapotant.</p>' +
      '<h4>🎄 Saison</h4><p>Le bouton Saison montre le temps restant et les événements à venir.</p></div>');
  }


  /* ---------------- Personnage : accès aux équipements en haut de la page ---------------- */
  function decorateCharacter() {
    var sheet = $('hero-sheet'); if (!sheet || Q('#lv2-char-eq', sheet)) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'lv2-char-eq'; b.className = 'lv2-ban lv2-eqban';
    b.innerHTML = '<span class="b-ico">🎒</span><span class="b-t"><b>Équipements</b><small>Choisis les 3 équipements de tes parties</small></span><span class="b-go">›</span>';
    b.addEventListener('click', function () { clickOrig('btn-equipment'); });
    var head = Q('.hh', sheet) || Q('.panel-head', sheet); if (head) head.after(b); else sheet.prepend(b);
  }

  /* ---------------- Saisonnier : Pass + timer, Quêtes, Trugo+, événements ---------------- */
  function closeSeasonPanel() { var x = $('sn-close'); if (x) x.click(); }
  function openSeasonal() {
    try { Shop.openSeason(); } catch (_) { clickOrig('btn-season'); }
    setTimeout(decorateSeason, 30); setTimeout(decorateSeason, 400);
  }
  function decorateSeason() {
    var sn = $('season'), sc = sn && Q('#sn-scroll', sn); if (!sc || Q('#lv2-hub', sc)) return;
    var timer = $('sn-timer'), hub = document.createElement('div'); hub.id = 'lv2-hub'; hub.className = 'lv2-hub';
    var row = document.createElement('div'); row.className = 'lv2-hubrow';
    var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'lv2-passbtn';
    pb.innerHTML = '<span>🎫</span><b>Pass</b>'; pb.addEventListener('click', function () { closeSeasonPanel(); setTimeout(openPass, 260); });
    row.appendChild(pb); if (timer) row.appendChild(timer); hub.appendChild(row);
    var q = document.createElement('button'); q.type = 'button'; q.className = 'lv2-ban lv2-qban'; q.id = 'lv2-qban';
    q.innerHTML = '<span class="b-ico">📜</span><span class="b-t"><b>Quêtes</b><small>Quêtes du jour, série de connexions, défis et ma map</small></span><i class="lv2-dot" hidden></i><span class="b-go">›</span>';
    q.addEventListener('click', function () { closeSeasonPanel(); setTimeout(function () { try { Quests.open(); } catch (_) { clickOrig('btn-quests'); } }, 260); });
    hub.appendChild(q);
    var p = document.createElement('button'); p.type = 'button'; p.className = 'lv2-ban lv2-pban';
    p.innerHTML = '<span class="b-ico">✨</span><span class="b-t"><b>Trugo+</b><small>Skins, équipement Invisible, récompenses doublées</small></span><span class="b-go">›</span><i class="lv2-spark"></i>';
    p.addEventListener('click', function () { closeSeasonPanel(); setTimeout(function () { try { Shop.open(); } catch (_) {} }, 260); });
    hub.appendChild(p);
    var o = document.createElement('button'); o.type = 'button'; o.className = 'lv2-ban lv2-oban'; o.id = 'lv2-oban'; o.hidden = !offerActive();
    o.innerHTML = '<span class="b-ico">☕</span><span class="b-t"><b>Offres de Noël</b><small>Chocolat chaud ou bûche vanille : 1 seule au choix</small></span><span class="b-go">›</span>';
    o.addEventListener('click', openOffers); hub.appendChild(o);
    var first = timer ? row : sc.firstChild; sc.insertBefore(hub, sc.firstChild);
    var qd = Q('.lv2-dot', q), b2 = $('btn-quests'); if (qd) qd.hidden = !(b2 && b2.classList.contains('has-gift'));
  }

  /* ---------------- offres automatiques du 25 décembre ---------------- */
  var OFFER_START = Date.parse('2026-12-25T00:00:00+01:00'), OFFER_END = Date.parse('2026-12-27T00:00:00+01:00'), OFFER_PRICE = 1000;
  var OFFERS = {
    choco: { icon: '☕', name: 'Chocolat chaud', boxes: 15, item: 'invisible', iIcon: '👻', iLabel: 'Équipement Invisible', col: '#8a4b2a,#3a1d10' },
    buche: { icon: '🍰', name: 'Bûche vanille', boxes: 20, item: 'noel', iIcon: '🎅', iLabel: 'Skin de Noël', col: '#e8d9a0,#8a6a2a' }
  };
  function offerPreview() { var q = ''; try { q = new URLSearchParams(location.search).get('offer') || ls('trugo_offer_preview') || ''; } catch (_) {} return q === '1'; }
  function offerActive() { var n = Date.now(); return offerPreview() || (n >= OFFER_START && n < OFFER_END); }
  function offerKey() { return 'trugo_xmas_offer_' + user(); }
  function shopKey() { return 'trugo_shop_' + (user() || 'invite'); }
  function shopData() { var d = {}; try { d = JSON.parse(ls(shopKey()) || '{}') || {}; } catch (_) {} d.coins = Math.max(0, Number(d.coins) || 0); d.boxes = Math.max(0, Number(d.boxes) || 0); d.owned = d.owned || {}; return d; }
  function leftTxt(ms) { var t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return h + ' h ' + String(m).padStart(2, '0') + ' min'; }
  function openOffers() {
    var s = sheet('lv2-offers',
      '<h3>🎅 Offres de Noël</h3><p class="lv2-who2">Choisis <b>une seule</b> offre à <b>1 000 🪙</b>. <span id="lv2-ocd"></span></p><div class="lv2-ogrid" id="lv2-ogrid"></div><p class="lv2-msg"></p>',
      function (s) {
        function paint() {
          var d = shopData(), pick = ls(offerKey()), act = offerActive();
          Q('#lv2-ocd', s).textContent = act ? 'Fin dans ' + leftTxt(offerPreview() ? 36e5 * 48 : OFFER_END - Date.now()) + '.' : 'Offre terminée.';
          Q('#lv2-ogrid', s).innerHTML = Object.keys(OFFERS).map(function (k) {
            var o = OFFERS[k], mine = pick === k, locked = !!pick && !mine, cant = !act || locked || mine || d.coins < OFFER_PRICE;
            return '<div class="lv2-offer' + (mine ? ' mine' : '') + (locked ? ' locked' : '') + '" style="--c:' + o.col.split(',')[0] + ';--c2:' + o.col.split(',')[1] + '"><div class="o-ico">' + o.icon + '</div><b>' + o.name + '</b>' +
              '<ul><li>🎁 ' + o.boxes + ' boîtes</li><li>' + o.iIcon + ' ' + o.iLabel + '</li></ul>' +
              '<button type="button" class="lv2-btn" data-o="' + k + '"' + (cant ? ' disabled' : '') + '>' + (mine ? '✓ Acheté' : locked ? 'Déjà choisi autre chose' : '🪙 1 000') + '</button></div>';
          }).join('');
        }
        s.addEventListener('click', function (e) {
          var b = e.target.closest('[data-o]'); if (!b || b.disabled) return;
          var k = b.dataset.o, o = OFFERS[k], d = shopData();
          if (!offerActive() || ls(offerKey()) || d.coins < OFFER_PRICE) { paint(); return; }
          d.coins -= OFFER_PRICE; d.boxes += o.boxes; d.owned[o.item] = true; ls(shopKey(), JSON.stringify(d)); ls(offerKey(), k);
          try { Shop.addCoins(0); Shop.addBoxes(0); Shop.sfx('fanfare'); var r = b.getBoundingClientRect(); Shop.burst(r.left + r.width / 2, r.top, [o.icon, '🎁', '✨', o.iIcon], 18); Shop.toast(o.icon + ' ' + o.name + ' acheté !'); } catch (_) {}
          msg(s, o.name + ' : +' + o.boxes + ' boîtes et ' + o.iLabel + ' débloqué.', true); paint();
        });
        paint(); s._t = setInterval(function () { if (!document.body.contains(s)) clearInterval(s._t); else paint(); }, 15000);
      });
    return s;
  }
  function decorateShop() {
    var sh = $('shop'); if (!sh || !sh.classList.contains('open')) return;
    var pb = Q('#pass-banner', sh), old = $('lv2-shop-offer');
    if (!offerActive()) { if (old) old.remove(); return; }
    if (pb && !old) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'lv2-shop-offer'; b.className = 'lv2-ban lv2-oban';
      b.innerHTML = '<span class="b-ico">☕</span><span class="b-t"><b>Offres de Noël · 25 décembre</b><small>Chocolat chaud ou bûche vanille : 15 ou 20 boîtes + un bonus, 1 000 🪙</small></span><span class="b-go">›</span>';
      b.addEventListener('click', openOffers); pb.after(b);
    }
  }

  /* ---------------- bulle : temps avant la fin de la saison ---------------- */
  var SEASON_ENDS = [Date.parse('2027-01-01T00:00:00+01:00'), Date.parse('2027-02-03T00:00:00+01:00')];
  function bubbleText() {
    var n = Date.now(), e = 0; for (var i = 0; i < SEASON_ENDS.length; i++) { if (n < SEASON_ENDS[i]) { e = SEASON_ENDS[i]; break; } }
    if (!e) return ''; var t = Math.floor((e - n) / 3600000), d = Math.floor(t / 24), h = t % 24;
    return 'Fin de saison dans ' + d + ' jour' + (d > 1 ? 's' : '') + ', ' + h + ' heure' + (h > 1 ? 's' : '');
  }
  function bubbleLoop() {
    var b = $('lv2-bub'); if (!b) return;
    function show() { var t = bubbleText(); if (!t) return; b.textContent = t; b.classList.add('show'); setTimeout(function () { b.classList.remove('show'); }, 5200); }
    setTimeout(show, 2500); setInterval(show, 13000);
  }


  /* ---------------- connexion impossible : mot de passe / identifiant oublié ---------------- */
  function apiGet(path) {
    return fetch('/api/auth/' + path, { credentials: 'same-origin' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status); return d; }); });
  }
  function forgotSheet(kind) {
    var pw = kind === 'password';
    sheet('lv2-forgot',
      '<h3>' + (pw ? '🔑 Mot de passe oublié' : '🪪 Identifiant oublié') + '</h3><p class="lv2-who2">' + (pw ? 'Écris à l’admin : il pourra te créer un mot de passe temporaire.' : 'Écris à l’admin pour retrouver ton pseudo.') + '</p>' +
      '<input id="lv2-f-name" maxlength="60" placeholder="' + (pw ? 'Ton pseudo' : 'Ce dont tu te souviens de ton pseudo') + '" autocomplete="off">' +
      '<input id="lv2-f-contact" maxlength="120" placeholder="Comment te répondre (e-mail, Discord…)" autocomplete="off">' +
      '<textarea id="lv2-f-msg" maxlength="800" rows="3" placeholder="Ton message (facultatif)"></textarea>' +
      '<button type="button" class="lv2-btn lv2-wide" id="lv2-f-send">Envoyer à l’admin</button><p class="lv2-msg"></p>',
      function (s, close) {
        Q('#lv2-f-send', s).addEventListener('click', function () {
          var n = Q('#lv2-f-name', s).value.trim(), c = Q('#lv2-f-contact', s).value.trim();
          if (!n && !c) { msg(s, 'Indique ton pseudo ou un moyen de te répondre.', false); return; }
          msg(s, 'Envoi…', true);
          api('forgot', { kind: kind, name: n, contact: c, message: Q('#lv2-f-msg', s).value }).then(function (d) {
            msg(s, '✓ ' + (d.message || 'Message envoyé.') + ' L’admin te répondra.', true); Q('#lv2-f-send', s).disabled = true; setTimeout(close, 2600);
          }).catch(function (er) { msg(s, er.message, false); });
        });
      });
  }
  function decorateLogin() {
    var f = $('login-form'); if (!f || Q('.lv2-forgot', f)) return;
    var d = document.createElement('div'); d.className = 'lv2-forgot';
    d.innerHTML = '<button type="button" data-k="password">Mot de passe oublié ?</button><button type="button" data-k="username">Identifiant oublié ?</button>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) forgotSheet(b.dataset.k); });
    f.appendChild(d);
  }

  /* ---------------- outils admin (dans le panneau staff) ---------------- */
  function decorateStaff() {
    var inner = Q('#panel-staff .panel-inner'); if (!inner || Q('#lv2-adm-btn', inner)) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'lv2-adm-btn'; b.className = 'lv2-ban lv2-admban';
    b.innerHTML = '<span class="b-ico">🛠️</span><span class="b-t"><b>Outils admin</b><small>Messages des joueurs · donner le Trugo+ · mot de passe temporaire</small></span><i class="lv2-dot" hidden></i><span class="b-go">›</span>';
    b.addEventListener('click', openAdmin);
    var h = Q('.staff-hero', inner); if (h) h.after(b); else inner.prepend(b);
  }
  function fdate(x) { try { return new Date(x).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } }
  function openAdmin() {
    sheet('lv2-admin',
      '<h3>🛠️ Outils admin</h3><div class="lv2-tabs"><button type="button" class="on" data-t="msg">📬 Messages</button><button type="button" data-t="plus">✨ Trugo+</button><button type="button" data-t="pwd">🔑 Mot de passe</button><button type="button" data-t="ann">📢 Annonce</button></div>' +
      '<div class="lv2-ap" data-p="msg"><div id="lv2-a-list" class="lv2-alist">Chargement…</div></div>' +
      '<div class="lv2-ap" data-p="plus" hidden><p class="lv2-who2">Donne le Trugo+ à un joueur (jusqu’à la fin de la saison 2).</p><div class="lv2-row"><input id="lv2-a-plus" placeholder="Pseudo du joueur" maxlength="30" autocomplete="off"><button type="button" class="lv2-btn" id="lv2-a-give">Donner</button><button type="button" class="lv2-btn ghost" id="lv2-a-rev">Retirer</button></div></div>' +
      '<div class="lv2-ap" data-p="pwd" hidden><p class="lv2-who2">Les mots de passe sont chiffrés : personne ne peut les lire, même toi. Tu peux créer un <b>mot de passe temporaire</b> pour un joueur qui l’a oublié.</p><div class="lv2-row"><input id="lv2-a-user" placeholder="Pseudo du joueur" maxlength="30" autocomplete="off"><button type="button" class="lv2-btn" id="lv2-a-reset">Générer</button></div><div id="lv2-a-tmp" class="lv2-tmp" hidden></div></div><div class="lv2-ap" data-p="ann" hidden><p class="lv2-who2">Ce texte s’affiche en premier dans « Infos » pour tous les joueurs. Laisse vide pour retirer l’annonce.</p><textarea id="lv2-a-ann" rows="4" maxlength="1200" placeholder="Ton annonce…"></textarea><button type="button" class="lv2-btn lv2-wide" id="lv2-a-pub">Publier l’annonce</button></div><p class="lv2-msg"></p>',
      function (s) {
        apiGet('announcement').then(function (d) { Q('#lv2-a-ann', s).value = d.text || ''; }).catch(function () {});
        Q('#lv2-a-pub', s).addEventListener('click', function () { api('admin/announce', { text: Q('#lv2-a-ann', s).value }).then(function (d) { msg(s, '✓ ' + d.message, true); }).catch(function (er) { msg(s, er.message, false); }); });
        function show(t) { QA('.lv2-ap', s).forEach(function (x) { x.hidden = x.dataset.p !== t; }); QA('.lv2-tabs button', s).forEach(function (x) { x.classList.toggle('on', x.dataset.t === t); }); msg(s, '', true); }
        Q('.lv2-tabs', s).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.t); });
        function load() {
          apiGet('admin/support').then(function (d) {
            var l = Q('#lv2-a-list', s), it = d.items || [];
            l.innerHTML = it.length ? it.map(function (m) {
              return '<div class="lv2-amsg' + (m.resolved ? ' done' : '') + '"><div><b>' + (m.kind === 'password' ? '🔑 Mot de passe' : '🪪 Identifiant') + '</b> · ' + esc(m.name || '—') + ' <small>' + fdate(m.created_at) + '</small></div><div class="c">📞 ' + esc(m.contact || '—') + '</div>' + (m.message ? '<div class="m">' + esc(m.message) + '</div>' : '') +
                (m.resolved ? '<small>✓ traité</small>' : '<button type="button" class="lv2-btn sm" data-r="' + m.id + '">Marquer traité</button>') + '</div>';
            }).join('') : '<p class="lv2-who2">Aucun message.</p>';
          }).catch(function (er) { Q('#lv2-a-list', s).textContent = er.message; });
        }
        s.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; api('admin/support/' + b.dataset.r + '/resolve').then(load).catch(function (er) { msg(s, er.message, false); }); });
        Q('#lv2-a-give', s).addEventListener('click', function () { var u = Q('#lv2-a-plus', s).value.trim(); if (!u) return; api('admin/grant-plus', { username: u }).then(function (d) { msg(s, '✓ ' + d.message, true); }).catch(function (er) { msg(s, er.message, false); }); });
        Q('#lv2-a-rev', s).addEventListener('click', function () { var u = Q('#lv2-a-plus', s).value.trim(); if (!u) return; api('admin/revoke-plus', { username: u }).then(function (d) { msg(s, '✓ ' + d.message, true); }).catch(function (er) { msg(s, er.message, false); }); });
        Q('#lv2-a-reset', s).addEventListener('click', function () {
          var u = Q('#lv2-a-user', s).value.trim(); if (!u) return;
          api('admin/reset-password', { username: u }).then(function (d) { var t = Q('#lv2-a-tmp', s); t.hidden = false; t.innerHTML = 'Mot de passe temporaire de <b>' + esc(d.username) + '</b><code>' + esc(d.temporary) + '</code><small>Affiché une seule fois. Donne-le au joueur.</small>'; msg(s, '', true); })
            .catch(function (er) { msg(s, er.message, false); });
        });
        load();
      });
  }

  /* ---------------- Trugo+ offert par l'admin ---------------- */
  function grantPoll() {
    if (!user()) return;
    apiGet('grants').then(function (d) {
      var k = 'trugo_plus_tmp_' + user();
      if (d.plus) { try { if (Shop.grantPlus()) { try { localStorage.setItem(k, '1'); } catch (_) {} Shop.toast('✨ Tu as reçu le Trugo+ !'); } } catch (_) {} }
      else { try { if (localStorage.getItem(k) === '1') { localStorage.removeItem(k); if (Shop.dropPlus) { Shop.dropPlus(); Shop.toast('Ton Trugo+ offert est terminé.'); } } } catch (_) {} }   /* Trugo+ temporaire (tournoi) expiré */
    }).catch(function () {});
  }

  /* ---------------- démarrage ---------------- */
  function boot() { decorateLogin(); if ($('screen-lobby')) build(); else document.addEventListener('DOMContentLoaded', function () { decorateLogin(); build(); }); }
  window.TrugoLobby2 = { sheet: sheet, api: api, apiGet: apiGet, msg: msg, esc: esc, user: user, closeAllPanels: closeAllPanels, rebuild: function () { renderProfile(); sync(); }, openProfile: openProfile, openSettings: openSettings, toggleRail: toggleRail, activate: activate };
  boot();
  try { var xc = document.createElement('link'); xc.rel = 'stylesheet'; xc.href = 'lobby-extras.css'; document.head.appendChild(xc); var xs = document.createElement('script'); xs.src = 'lobby-extras.js'; document.head.appendChild(xs); } catch (_) {}
})();
