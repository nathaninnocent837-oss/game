/* ============ TRUGO — extras du lobby (lobby-extras.js) ============
 * Chargé automatiquement par lobby-v2.js. Contient : écran de chargement amélioré, intro de combat,
 * 8 victoires quotidiennes (LED), thème royal de la saison 2, panneau Équipe amélioré, nouvel écran Infos
 * et le compteur d'utilisation des équipements.
 */
(function () {
  'use strict';
  if (window.TrugoInfos) return;
  var L = window.TrugoLobby2 || {};
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, r) { return (r || document).querySelector(s); };
  var QA = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function user() { try { return String(APP.username || ''); } catch (_) { return ''; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} return null; }
  function jget(k, d) { try { var o = JSON.parse(ls(k) || 'null'); return o == null ? d : o; } catch (_) { return d; } }
  function parisDay() { try { return new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); } catch (_) { return new Date().toISOString().slice(0, 10); } }
  function T(s) { return Date.parse(s); }
  function jh(ms) { var t = Math.max(0, Math.floor(ms / 3600000)), d = Math.floor(t / 24), h = t % 24; return d + ' jour' + (d > 1 ? 's' : '') + ', ' + h + ' heure' + (h > 1 ? 's' : ''); }
  function hm(ms) { var t = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(t / 60), m = t % 60; return h + ' h ' + String(m).padStart(2, '0') + ' min'; }
  function dur(ms) { return ms >= 864e5 ? jh(ms) : hm(ms); }

  /* =============== 1. écran de chargement amélioré =============== */
  var TIPS = ['Garde un équipement pour le moment décisif.', 'Saute pour esquiver les coups !', 'Un combat dans le top 3 fait monter le Pass.', 'Les boîtes évoluent en les tapotant.', 'Fais équipe avec tes amis pour jouer ensemble.', '8 victoires par jour = des récompenses.'];
  function decorateLoading() {
    var sc = $('screen-loading'); if (!sc || Q('.lx-bg', sc)) return;
    var bg = document.createElement('div'); bg.className = 'lx-bg';
    bg.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i>';
    for (var i = 0; i < 16; i++) { var p = document.createElement('b'); p.style.cssText = 'left:' + (Math.random() * 100) + '%;animation-delay:' + (Math.random() * 6).toFixed(1) + 's;animation-duration:' + (4 + Math.random() * 5).toFixed(1) + 's;width:' + (2 + Math.random() * 4) + 'px;height:' + (2 + Math.random() * 4) + 'px'; bg.appendChild(p); }
    sc.insertBefore(bg, sc.firstChild);
    var w = Q('.loading-wrap', sc), tip = document.createElement('div'); tip.className = 'lx-tip'; tip.id = 'lx-tip'; tip.textContent = '💡 ' + TIPS[0];
    if (w) w.appendChild(tip); var k = 0;
    setInterval(function () { if (!sc.classList.contains('active')) return; k = (k + 1) % TIPS.length; tip.classList.remove('sw'); void tip.offsetWidth; tip.classList.add('sw'); tip.textContent = '💡 ' + TIPS[k]; }, 2600);
  }

  /* =============== 2. animation de début de combat =============== */
  var MODE_INFO = { frappe: ['⚔️', 'Frappe Dolling', 'Le plus d’éliminations gagne'], couronne: ['👑', 'Couronne Hunter', 'Garde la couronne !'], maxitrone: ['🏰', 'Maxitrone', 'Défends ton trône'], laser: ['🔦', 'Laser Game', 'Vise juste'], ranked: ['🏆', 'Classé', 'Grimpe les ligues'] };
  function playIntro() {
    var old = $('lx-intro'); if (old) old.remove();
    var m = 'frappe'; try { m = (Match.ev().mode) || m; } catch (_) {}
    var i = MODE_INFO[m] || ['⚔️', 'Combat', 'Que le meilleur gagne'];
    var o = document.createElement('div'); o.id = 'lx-intro';
    o.innerHTML = '<div class="lx-bar t"></div><div class="lx-bar b"></div><div class="lx-slash"></div>' +
      '<div class="lx-mode"><span class="lx-mi">' + i[0] + '</span><b>' + esc(i[1]) + '</b><small>' + esc(i[2]) + '</small></div>' +
      '<div class="lx-go"><span>COMBAT !</span></div><i class="lx-ring"></i><i class="lx-ring r2"></i>';
    document.body.appendChild(o); setTimeout(function () { o.remove(); }, 3300);
  }
  function watchMatch() {
    var s = $('screen-match'); if (!s) return; var was = s.classList.contains('active');
    new MutationObserver(function () { var now = s.classList.contains('active'); if (now && !was) playIntro(); was = now; }).observe(s, { attributes: true, attributeFilter: ['class'] });
  }

  /* =============== 3. 8 victoires quotidiennes =============== */
  var D8_MAX = 8, D8_FROM = 3;
  function d8Key() { return 'trugo_d8_' + user(); }
  function d8Load() { var d = jget(d8Key(), null), day = parisDay(); if (!d || d.d !== day) d = { d: day, w: 0, r: {} }; return d; }
  function d8Save(d) { ls(d8Key(), JSON.stringify(d)); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function d8Reward(n) {
    var coins = { 3: [25, 40], 4: [30, 50], 5: [40, 70], 6: [50, 90], 7: [70, 120], 8: [100, 160] }[n] || [25, 40];
    if (Math.random() < .5) { var b = n >= 8 ? 2 : 1; return { t: 'box', n: b, label: '🎁 ' + b + ' boîte' + (b > 1 ? 's' : '') }; }
    var c = rnd(coins[0], coins[1]); return { t: 'coins', n: c, label: '🪙 ' + c + ' pièces' };
  }
  function d8Build() {
    var br = Q('.lv2-br'), play = $('lv2-play'); if (!br || !play || $('lx-leds')) return !!$('lx-leds');
    var w = document.createElement('div'); w.id = 'lx-leds'; w.className = 'lx-leds'; w.setAttribute('role', 'button'); w.title = 'Victoires du jour';
    var h = ''; for (var i = 1; i <= D8_MAX; i++) h += '<i data-n="' + i + '"' + (i >= D8_FROM ? ' class="g"' : '') + '></i>';
    w.innerHTML = '<div class="lx-led-row">' + h + '</div><small id="lx-led-t"></small>';
    br.insertBefore(w, play); w.addEventListener('click', d8Sheet); d8Render(); return true;
  }
  function d8Render(flash) {
    var d = d8Load(); QA('#lx-leds i').forEach(function (e) { var n = +e.dataset.n, on = n <= d.w; e.classList.toggle('on', on); if (flash && n === d.w) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } });
    var t = $('lx-led-t'); if (t) t.textContent = d.w >= D8_MAX ? '★ 8/8 victoires' : 'Victoires du jour ' + d.w + '/' + D8_MAX;
  }
  function d8Win() {
    var d = d8Load(); if (d.w >= D8_MAX) { toast('🏆 8/8 victoires aujourd’hui !'); return; }
    d.w++; var rw = null;
    if (d.w >= D8_FROM && !d.r[d.w]) { rw = d8Reward(d.w); d.r[d.w] = rw.label; }
    d8Save(d); d8Render(true);
    if (rw) { try { if (rw.t === 'box') Shop.addBoxes(rw.n); else Shop.addCoins(rw.n); } catch (_) {} setTimeout(function () { rewardPop(d.w, rw); }, 1600); }
    else toast('🔥 Victoire ' + d.w + '/' + D8_MAX + (d.w < D8_FROM ? ' · récompense à la ' + D8_FROM + 'e' : ''));
  }
  function toast(t) { try { Shop.toast(t); } catch (_) {} }
  function rewardPop(n, rw) {
    var o = document.createElement('div'); o.className = 'lx-rew';
    o.innerHTML = '<div class="lx-rew-card"><div class="lx-rew-ico">' + (rw.t === 'box' ? '🎁' : '🪙') + '</div><small>Victoire ' + n + '/' + D8_MAX + '</small><b>' + esc(rw.label) + '</b></div>';
    document.body.appendChild(o); try { Shop.sfx('fanfare'); var r = Q('.lx-rew-card', o).getBoundingClientRect(); Shop.burst(r.left + r.width / 2, r.top + 30, rw.t === 'box' ? ['🎁', '✨', '⭐'] : ['🪙', '✨', '⭐'], 16); } catch (_) {}
    setTimeout(function () { o.classList.add('out'); setTimeout(function () { o.remove(); }, 400); }, 2600);
  }
  function d8Sheet() {
    if (!L.sheet) return; var d = d8Load(), rows = '';
    for (var i = 1; i <= D8_MAX; i++) rows += '<li class="' + (i <= d.w ? 'done' : '') + '"><span class="n">' + i + '</span><span>' + (i < D8_FROM ? 'Victoire' : (d.r[i] ? d.r[i] : '🎁 Récompense aléatoire')) + '</span><span class="s">' + (i <= d.w ? '✓' : '') + '</span></li>';
    L.sheet('lx-d8', '<h3>🔥 8 victoires par jour</h3><p class="lv2-who2">Une victoire = une 1re place. À partir de la 3e, chaque victoire donne une récompense aléatoire (boîte ou pièces). Remise à zéro chaque jour à minuit.</p><ul class="lx-d8list">' + rows + '</ul>');
  }
  function hookWins() {
    try { if (typeof Shop !== 'undefined' && Shop.onMatchEnd && !Shop.onMatchEnd._lx) { var o = Shop.onMatchEnd, w = function (rank) { var r = o.apply(this, arguments); try { if (rank === 1) d8Win(); } catch (e) {} return r; }; w._lx = 1; w._xe = o._xe; Shop.onMatchEnd = w; } } catch (_) {}
  }

  /* =============== 4. thème royal (saison 2) =============== */
  var S2_START = T('2027-01-01T00:00:00+01:00'), S2_END = T('2027-02-03T00:00:00+01:00');
  function seasonTwo() { var n = Date.now(); if (n >= S2_START && n < S2_END) return true; try { return !!(window.TrugoEv && TrugoEv.season && TrugoEv.season() == 2); } catch (_) { return false; } }
  function royalSync() {
    var r = seasonTwo(); document.documentElement.classList.toggle('royal', r);
    if (!r) return; royalText();
    ['shop', 'season'].forEach(function (id) {
      var e = $(id); if (!e || Q('.lx-royalfx', e)) return; var f = document.createElement('div'); f.className = 'lx-royalfx';
      var ch = ['👑', '✦', '⚜️', '✧', '🏰', '✦', '⚜️', '✧', '👑', '✦']; for (var i = 0; i < 16; i++) { var s = document.createElement('i'); s.textContent = ch[i % ch.length]; s.style.cssText = 'left:' + (Math.random() * 100) + '%;font-size:' + (10 + Math.random() * 16) + 'px;animation-delay:' + (Math.random() * 8).toFixed(1) + 's;animation-duration:' + (7 + Math.random() * 7).toFixed(1) + 's'; f.appendChild(s); }
      e.appendChild(f);
    });
  }

  var ROYAL_TXT = [['🎄 Magasin de Noël', '👑 Magasin royal'], ['Magasin de Noël', 'Magasin royal'], ['Fêtes pour les premiers', 'Le sacre au galette'], ['SAISON 1', 'SAISON 2'], ['Saison 1', 'Saison 2'], ['🎅', '🤴'], ['⛄', '🏰'], ['☃️', '🏰'], ['🎄', '👑']];
  function royalText() {
    ['shop', 'pass-view'].forEach(function (id) {
      var e = $(id); if (!e) return; var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) { var t = n.nodeValue; if (!t || t.length > 60) continue; ROYAL_TXT.forEach(function (r) { if (t.indexOf(r[0]) >= 0) t = t.split(r[0]).join(r[1]); }); if (t !== n.nodeValue) n.nodeValue = t; }
    });
  }

  /* =============== 5. panneau Équipe =============== */
  function decorateTeam() {
    var inner = Q('#panel-team .panel-inner'); if (!inner || Q('.lx-team-hero', inner)) return;
    inner.classList.add('lx-team');
    var hero = document.createElement('div'); hero.className = 'lx-team-hero';
    hero.innerHTML = '<div class="lx-shake"><span class="l">🤚</span><span class="r">🤚</span><i>🤝</i></div><div><b>Fais équipe</b><small>Partage ton code : tes amis rejoignent ta partie et vous jouez ensemble, dans la même partie que l’hôte.</small></div>';
    var head = Q('.panel-head', inner); if (head) head.after(hero); else inner.prepend(hero);
    var disp = $('team-code-display'); if (disp && !Q('.lx-copy', disp.parentNode)) {
      var cp = document.createElement('button'); cp.type = 'button'; cp.className = 'lx-copy'; cp.textContent = '📋 Copier le code';
      cp.addEventListener('click', function () { var t = (disp.textContent || '').trim(); try { navigator.clipboard.writeText(t); } catch (_) {} cp.textContent = '✓ Copié !'; setTimeout(function () { cp.textContent = '📋 Copier le code'; }, 1600); });
      disp.after(cp);
    }
  }
  window.TrugoTeam = { open: function () { var b = $('btn-team'); if (b) b.click(); setTimeout(function () { var p = $('panel-team'); if (p && !p.classList.contains('open')) p.classList.add('open'); decorateTeam(); }, 250); } };

  /* =============== 6. écran Infos =============== */
  var EQN = { ice: ['❄️', 'Glace'], fog: ['🌫️', 'Brouillard'], heal: ['💚', 'Soin'], cow: ['🐄', 'Vache enragée'], bolt: ['⚡', 'Éclair'], mortar: ['🦁', 'Mortier de lion'], dancing: ['💃', 'Dancing'], nightark: ['🌙', 'Nightark'], bluwer: ['🔵', 'Bluwer'], animo: ['🐆', 'Animo'], archi: ['💣', 'Archi bombé'], conceric: ['🎤', 'Conceric'], invisible: ['👻', 'Invisible'] };
  function localUse() { return jget('trugo_equse_' + user(), {}); }
  window.TrugoUse = function (item) {
    try {
      var o = localUse(), d = parisDay(); o[d] = o[d] || {}; o[d][item] = (o[d][item] || 0) + 1;
      var keys = Object.keys(o).sort(); while (keys.length > 120) delete o[keys.shift()];
      ls('trugo_equse_' + user(), JSON.stringify(o));
      if (L.api && user()) L.api('equip-use', { item: item }).catch(function () {});
    } catch (_) {}
  };
  function localStats(range) {
    var o = localUse(), lim = range === 'week' ? 7 : range === 'month' ? 30 : 1e9, now = Date.now(), tot = {};
    Object.keys(o).forEach(function (d) { if ((now - Date.parse(d + 'T12:00:00Z')) / 864e5 > lim) return; Object.keys(o[d]).forEach(function (k) { tot[k] = (tot[k] || 0) + o[d][k]; }); });
    var items = Object.keys(tot).map(function (k) { return { item: k, n: tot[k] }; }).sort(function (a, b) { return b.n - a.n; });
    return { items: items, total: items.reduce(function (a, x) { return a + x.n; }, 0), local: true };
  }
  function renderStats(box, data) {
    var items = (data.items || []).filter(function (x) { return EQN[x.item]; }), tot = data.total || 0;
    if (!items.length || !tot) { box.innerHTML = '<p class="lx-empty">Pas encore de données sur cette période.</p>'; return; }
    var mx = items[0].n;
    box.innerHTML = '<div class="lx-bars">' + items.map(function (x, i) {
      var e = EQN[x.item], pc = Math.round(x.n / tot * 100);
      return '<div class="lx-bar-row" style="--d:' + (i * 55) + 'ms"><span class="e">' + e[0] + '</span><span class="nm">' + e[1] + '</span><span class="tr"><i style="width:' + Math.max(4, x.n / mx * 100) + '%"></i></span><b>' + pc + '%</b></div>';
    }).join('') + '</div><small class="lx-src">' + (data.local ? 'Tes propres utilisations (serveur indisponible)' : 'Tous les joueurs · ' + tot + ' utilisations') + '</small>';
  }
  var SEASON_ENDS = [T('2027-01-01T00:00:00+01:00'), T('2027-02-03T00:00:00+01:00')];
  var EVENTS = [
    ['🪙', 'Chasse aux pièces', '2026-12-21T00:00:00+01:00', '2026-12-24T00:00:00+01:00'], ['🎁', 'Ouverture des cadeaux', '2026-12-24T18:00:00+01:00', '2026-12-25T00:00:00+01:00'],
    ['❄️', 'Noël enneigé', '2026-12-24T00:00:00+01:00', '2026-12-26T00:00:00+01:00'], ['⛸️', 'Patinoire', '2026-12-27T00:00:00+01:00', '2026-12-30T00:00:00+01:00'],
    ['🛠️', 'Chantier', '2026-12-30T15:00:00+01:00', '2026-12-31T20:00:00+01:00'], ['🎆', 'Feux d’artifice', '2026-12-31T22:00:00+01:00', '2027-01-01T00:00:00+01:00'],
    ['🥧', 'Chasse à la galette', '2027-01-01T00:00:00+01:00', '2027-01-22T00:00:00+01:00']
  ];
  function autoCards() {
    var n = Date.now(), c = [], med = $('lobby-medal-count'), lg = $('lobby-league'), lv = $('lobby-level-button'), d8 = d8Load();
    var se = 0; for (var i = 0; i < SEASON_ENDS.length; i++) if (n < SEASON_ENDS[i]) { se = SEASON_ENDS[i]; break; }
    var s2 = seasonTwo();
    c.push([s2 ? '👑' : '🎄', 'Saison ' + (s2 ? '2 · Le sacre au galette' : '1 · Fêtes pour les premiers'), se ? 'Fin dans ' + jh(se - n) : 'Saison terminée']);
    var cur = EVENTS.filter(function (e) { return n >= T(e[2]) && n < T(e[3]); })[0], nxt = EVENTS.filter(function (e) { return n < T(e[2]); })[0];
    if (cur) c.push([cur[0], cur[1] + ' · en cours', 'Fin dans ' + dur(T(cur[3]) - n)]); if (nxt) c.push([nxt[0], 'Prochain : ' + nxt[1], 'Dans ' + dur(T(nxt[2]) - n)]);
    c.push(['🔥', 'Victoires du jour', d8.w + ' / ' + D8_MAX + (d8.w < D8_MAX ? ' · prochaine récompense à la ' + Math.max(D8_FROM, d8.w + 1) + 'e' : ' · complet !')]);
    c.push(['🏅', 'Médailles', (med ? med.textContent : '0') + (lg && lg.textContent ? ' · ' + lg.textContent : '')]);
    if (lv) c.push(['⭐', 'Niveau', lv.textContent.replace('⭐', '').trim()]);
    if (n >= T('2026-12-25T00:00:00+01:00') && n < T('2026-12-27T00:00:00+01:00')) c.push(['☕', 'Offres de Noël', 'Fin dans ' + dur(T('2026-12-27T00:00:00+01:00') - n)]);
    return c;
  }
  var infosTimer = 0;
  function openInfos() {
    var old = $('lx-infos'); if (old) old.remove(); if (infosTimer) clearInterval(infosTimer);
    var o = document.createElement('div'); o.id = 'lx-infos';
    var PAGES = [['📢', 'Annonce de l’admin'], ['📊', 'Équipements les plus utilisés'], ['ℹ️', 'Infos du moment'], ['⚠️', 'Bientôt retirés']];
    o.innerHTML = '<button type="button" class="lx-x" aria-label="Fermer">✕</button><div class="lx-dots">' + PAGES.map(function (p, i) { return '<button type="button" data-i="' + i + '" aria-label="' + esc(p[1]) + '">' + p[0] + '</button>'; }).join('') + '</div>' +
      '<div class="lx-pager" id="lx-pager">' +
      '<section class="lx-pg" data-i="0"><header><span>📢</span><h2>Annonce de l’admin</h2></header><div class="lx-ann" id="lx-ann"><p class="lx-empty">Chargement…</p></div></section>' +
      '<section class="lx-pg" data-i="1"><header><span>📊</span><h2>Équipements les plus utilisés</h2></header><div class="lx-tabs"><button type="button" data-r="week" class="on">1 semaine</button><button type="button" data-r="month">1 mois</button><button type="button" data-r="all">Tout le temps</button></div><div id="lx-stats"></div></section>' +
      '<section class="lx-pg" data-i="2"><header><span>ℹ️</span><h2>Infos du moment</h2></header><div class="lx-cards" id="lx-cards"></div></section>' +
      '<section class="lx-pg" data-i="3"><header><span>⚠️</span><h2>Bientôt retirés</h2></header><div class="lx-warn" id="lx-warn"></div></section>' +
      '</div><div class="lx-hint" id="lx-hint">Glisse vers le bas ▼</div>';
    document.body.appendChild(o); requestAnimationFrame(function () { o.classList.add('in'); });
    function close() { o.classList.remove('in'); if (infosTimer) clearInterval(infosTimer); setTimeout(function () { o.remove(); }, 260); }
    Q('.lx-x', o).addEventListener('click', close);
    var pager = $('lx-pager'), dots = QA('.lx-dots button', o);
    function cur() { return Math.round(pager.scrollTop / Math.max(1, pager.clientHeight)); }
    function mark() { var i = cur(); dots.forEach(function (d, k) { d.classList.toggle('on', k === i); }); $('lx-hint').classList.toggle('off', i >= PAGES.length - 1); QA('.lx-pg', o).forEach(function (p, k) { p.classList.toggle('seen', k === i); }); }
    pager.addEventListener('scroll', function () { mark(); }); mark();
    dots.forEach(function (d) { d.addEventListener('click', function () { pager.scrollTo({ top: +d.dataset.i * pager.clientHeight, behavior: 'smooth' }); }); });
    document.addEventListener('keydown', function esc2(e) { if (!document.body.contains(o)) { document.removeEventListener('keydown', esc2); return; } if (e.key === 'Escape') close(); });
    /* 1 : annonce */
    (L.apiGet ? L.apiGet('announcement') : Promise.reject()).then(function (d) {
      var b = $('lx-ann'); if (!b) return;
      b.innerHTML = d.text ? '<div class="lx-ann-card"><div class="lx-mega">📣</div><p>' + esc(d.text).replace(/\n/g, '<br>') + '</p><small>' + (d.created_at ? new Date(d.created_at).toLocaleString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }) : '') + '</small></div>' : '<p class="lx-empty">Aucune annonce pour le moment.</p>';
    }).catch(function () { var b = $('lx-ann'); if (b) b.innerHTML = '<p class="lx-empty">Annonce indisponible pour le moment.</p>'; });
    /* 2 : stats */
    function loadStats(r) {
      QA('.lx-tabs button', o).forEach(function (b) { b.classList.toggle('on', b.dataset.r === r); });
      var box = $('lx-stats'); box.innerHTML = '<p class="lx-empty">Chargement…</p>';
      (L.apiGet ? L.apiGet('equip-stats?range=' + r) : Promise.reject()).then(function (d) { renderStats(box, d); }).catch(function () { renderStats(box, localStats(r)); });
    }
    Q('.lx-tabs', o).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) loadStats(b.dataset.r); });
    loadStats('week');
    /* 3 : infos automatiques */
    function cards() { var c = $('lx-cards'); if (!c) return; c.innerHTML = autoCards().map(function (x, i) { return '<div class="lx-card" style="--d:' + (i * 60) + 'ms"><span class="i">' + x[0] + '</span><span class="t"><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span></div>'; }).join(''); }
    cards();
    /* 4 : équipements retirés */
    function warn() {
      var n = Date.now(), end = T('2027-01-01T00:00:00+01:00'), w = $('lx-warn'); if (!w) return;
      w.innerHTML = '<div class="lx-warn-card"><div class="lx-4"><span>🔵</span><span>🌙</span><span>💃</span><span>🎤</span></div><p><b>Bluwer, Nightark, Dancing et Conceric</b> sont les 4 seuls équipements retirés du jeu. Ils ne sont disponibles que jusqu’au 31 décembre.</p>' +
        '<div class="lx-cd">' + (n < end ? 'Retrait dans <b>' + dur(end - n) + '</b>' : 'Retirés depuis le 1er janvier 2027') + '</div></div>';
    }
    warn(); infosTimer = setInterval(function () { if (!document.body.contains(o)) { clearInterval(infosTimer); return; } cards(); warn(); }, 15000);
  }
  window.TrugoInfos = { open: openInfos };
  window.TrugoD8 = { win: d8Win, state: d8Load, render: d8Render };

  /* =============== démarrage =============== */
  decorateLoading(); watchMatch();
  setInterval(function () { try { d8Build(); d8Render(); hookWins(); royalSync(); decorateTeam(); } catch (_) {} }, 1000);
  setInterval(function () { try { if (document.documentElement.classList.contains('royal')) royalText(); } catch (_) {} }, 400);
  setTimeout(function () { try { d8Build(); hookWins(); royalSync(); } catch (_) {} }, 300);
})();
