/* TRUGO - season-events.js : evenements de la saison 1 (chasse aux pieces, neige, patinoire,
   chantier, feux d'artifice) + retrait des equipements au 01/01/2027.
   Charge par game.js (une ligne a la fin). Heure de Paris (UTC+01:00). */
(function () {
  'use strict';
  var TZ = '+01:00';
  function P(s) { return Date.parse(s + TZ); }
  var LIST = [
    { id: 'hunt', icon: '🪙', name: 'Chasse aux pièces', start: P('2026-12-21T00:00:00'), end: P('2026-12-24T00:00:00'), c: '#ffd24a',
      rule: 'Des pièces dorées rarissimes apparaissent en combat. Une par une, à toi de les trouver !' },
    { id: 'snow', icon: '❄️', name: 'Noël enneigé', start: P('2026-12-24T00:00:00'), end: P('2026-12-26T00:00:00'), c: '#7fd0ff',
      rule: 'Carte sous la neige, guirlandes géantes… et le sol glisse. Ne cours pas trop longtemps !' },
    { id: 'gift', icon: '🎁', name: 'Ouverture des cadeaux', start: P('2026-12-24T18:00:00'), end: P('2027-01-01T00:00:00'), c: '#ff6b7d',
      rule: 'Ouvre les boîtes posées sous ton sapin (bouton Saison).' },
    { id: 'ice', icon: '⛸️', name: 'Patinoire', start: P('2026-12-27T00:00:00'), end: P('2026-12-30T00:00:00'), c: '#9be7ff',
      rule: 'La carte devient une patinoire. Ça glisse encore plus. Bonne chance…' },
    { id: 'work', icon: '👷', name: 'Chantier des feux', start: P('2026-12-30T15:00:00'), end: P('2026-12-31T20:00:00'), c: '#ff9d3d',
      rule: 'Une autre carte : des ouvriers installent les feux d’artifice du 31.' },
    { id: 'fire', icon: '🎆', name: 'Feux d’artifice', start: P('2026-12-31T22:00:00'), end: P('2027-01-01T00:00:00'), c: '#c77dff',
      rule: 'Des salves éclatent à des moments choisis pendant le combat.' },
    { id: 's2', icon: '🆕', name: 'Nouvelle saison', start: P('2027-01-01T00:00:00'), end: P('2027-02-01T00:00:00'), c: '#6bffb0',
      rule: 'Détails bientôt. Bluwer, Nightark, Dancing et Conceric sont retirés.' }
  ];
  var S2 = { start: P('2027-01-01T00:00:00'), end: P('2027-02-03T00:00:00') };
  var LIST2 = [
    { id: 'gal', icon: '🥧', name: 'Chasse à la galette', start: P('2027-01-01T00:00:00'), end: P('2027-01-22T00:00:00'), c: '#f2b84b',
      rule: 'À chaque victoire, choisis une part de galette. 2 % de chance d’y trouver la fève ! Une seule fève par joueur : +1 niveau ou 3000 pièces. 10 galettes par jour maximum.' }
  ];
  var GAL = LIST2[0], GAL_DAILY = 10, GAL_CHANCE = .02, GAL_COINS = 3000, GAL_SLICES = 8;
  var THEMES = ['hunt', 'snow', 'ice', 'work', 'fire'];
  var RETIRE_AT = P('2027-01-01T00:00:00');
  var RETIRED = ['dancing', 'nightark', 'bluwer', 'conceric'];
  var ALIAS = { galette: 'galette_', workers: 'work', chantier: 'work', fireworks: 'fire', feux: 'fire', neige: 'snow', patinoire: 'ice', coins: 'hunt', pieces: 'hunt', off: 'none', s2: 'retired' };
  var HUNT_VALUE = 12, HUNT_CAP = 5;

  /* ---------- aide ---------- */
  function byId(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return null; }
  function preview() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('event') || localStorage.getItem('trugo_event_preview') || ''; } catch (e) {}
    q = String(q).toLowerCase(); q = ALIAS[q] || q;
    if (q === 'galette_') q = 'gal';
    return (THEMES.indexOf(q) >= 0 || q === 'none' || q === 'retired' || q === 'greyall' || q === 'gal') ? q : '';
  }
  function current() {
    var p = preview();
    if (p === 'none' || p === 'retired' || p === 'gal') return '';
    if (p) return p;
    var n = Date.now();
    for (var i = 0; i < THEMES.length; i++) { var e = byId(THEMES[i]); if (n >= e.start && n < e.end) return e.id; }
    return '';
  }
  function season() { var p = preview(); return (p === 'gal' || p === 'retired' || Date.now() >= S2.start) ? 2 : 1; }
  function galActive() { var p = preview(); if (p === 'gal') return true; if (p) return false; var n = Date.now(); return n >= GAL.start && n < GAL.end; }
  function activeId() { return current() || (galActive() ? 'gal' : ''); }
  function SEL() { return season() === 2 ? LIST2 : LIST; }
  function retiredNow() { return Date.now() >= RETIRE_AT || preview() === 'retired'; }
  /* Retrait echelonne : 'ok' -> 'grey' (grise, non selectionnable) -> 'gone' (retire le 01/01/2027) */
  var GREY_AT = { conceric: P('2026-12-26T00:00:00'), dancing: P('2026-12-29T00:00:00'), nightark: P('2026-12-30T00:00:00') };
  function eqState(id) {
    if (RETIRED.indexOf(id) < 0) return 'ok';
    if (retiredNow()) return 'gone';
    if (preview() === 'greyall' && GREY_AT[id]) return 'grey';
    return (GREY_AT[id] && Date.now() >= GREY_AT[id]) ? 'grey' : 'ok';
  }
  function eqOut(id) { return eqState(id) !== 'ok'; }
  function isAdmin() { try { return !!(typeof Shop !== 'undefined' && Shop.isAdmin()); } catch (e) { return false; } }
  function R(a, b) { return a + Math.random() * (b - a); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function parisDay() { try { return new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function M() { try { return typeof Match !== 'undefined' && Match.ev ? Match.ev() : null; } catch (e) { return null; } }

  /* ---------- donnees de la chasse (par joueur / navigateur) ---------- */
  function huntKey() { var u = ''; try { u = (APP && APP.username) || 'invite'; } catch (e) { u = 'invite'; } return 'trugo_hunt_' + u; }
  function huntLoad() {
    var d = { day: '', today: 0, total: 0 };
    try { var r = JSON.parse(localStorage.getItem(huntKey())); if (r) d = r; } catch (e) {}
    if (d.day !== parisDay()) { d.day = parisDay(); d.today = 0; }
    return d;
  }
  function huntSave(d) { try { localStorage.setItem(huntKey(), JSON.stringify(d)); } catch (e) {} }

  /* ---------- styles ---------- */
  var css = '' +
    '#btn-season{position:relative}' +
    '.xe-dot{position:absolute;top:-6px;right:-6px;font-size:.95rem;filter:drop-shadow(0 0 6px #ffd24a);animation:xeDot 1.1s ease-in-out infinite;pointer-events:none}' +
    '@keyframes xeDot{50%{transform:scale(1.25) rotate(12deg)}}' +
    '.xe-now{position:relative;overflow:hidden;border-radius:16px;padding:.7rem .9rem;margin-bottom:.3rem;color:#fff;font-weight:800;border:2px solid var(--xc,#ffd24a);background:linear-gradient(120deg,color-mix(in srgb,var(--xc,#ffd24a) 55%,#10203a),#10203a);box-shadow:0 0 22px color-mix(in srgb,var(--xc,#ffd24a) 55%,transparent)}' +
    '.xe-now b{display:block;font-size:1.02rem}.xe-now small{display:block;font-weight:600;opacity:.9;margin-top:.15rem;font-size:.78rem}' +
    '.xe-now::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,#ffffff44 50%,transparent 60%);transform:translateX(-120%);animation:xeShine 3.2s linear infinite}' +
    '@keyframes xeShine{to{transform:translateX(120%)}}' +
    '.xe-next{text-align:center;font-size:.8rem;opacity:.85;padding:.2rem 0 .4rem}' +
    '.sn-ev.xe{--xc:#ffd24a;border-left:5px solid var(--xc)}' +
    '.sn-ev.xe.live{border-color:var(--xc);box-shadow:0 0 18px color-mix(in srgb,var(--xc) 65%,transparent)}' +
    '.xe-rule{display:block;font-size:.72rem;opacity:.85;line-height:1.25;margin-top:.1rem}' +
    '.xe-bar{display:block;height:6px;border-radius:9px;background:#ffffff22;margin-top:.35rem;overflow:hidden}.xe-bar u{display:block;height:100%;background:linear-gradient(90deg,var(--xc),#fff);border-radius:9px}' +
    '.xe-card{border-radius:16px;padding:.6rem .8rem;margin-top:.3rem;background:linear-gradient(120deg,#ffd24a33,#ffffff0d);border:2px solid #ffd24a88;color:#fff;font-weight:700;font-size:.85rem}' +
    '.xe-admin{margin-top:.4rem;padding:.5rem;border-radius:14px;background:#00000055;border:1px dashed #ffffff66;color:#fff;font-size:.74rem;display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}' +
    '.xe-admin button{border:0;border-radius:10px;padding:.25rem .5rem;font-size:1rem;background:#ffffff26;color:#fff;cursor:pointer}.xe-admin button.on{background:#ffd24a;color:#222}' +
    '#xe-banner{position:fixed;left:50%;top:15%;transform:translateX(-50%);z-index:70;pointer-events:none;padding:.6rem 1.2rem;border-radius:999px;color:#fff;font-weight:900;letter-spacing:.03em;font-size:1rem;text-align:center;max-width:90vw;background:linear-gradient(120deg,#0b1c3acc,#1c3d78cc);border:2px solid #ffffff88;box-shadow:0 0 26px #7fd0ff88;animation:xeBan 4.2s ease both}' +
    '@keyframes xeBan{0%{opacity:0;transform:translate(-50%,-30px) scale(.8)}10%,80%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-14px)}}' +
    '#xe-coin{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;display:none;align-items:center;gap:.5rem;padding:.35rem .8rem;border-radius:999px;background:#2a1c00cc;border:2px solid #ffd24a;color:#ffe9a0;font-weight:900;font-size:.9rem;box-shadow:0 0 18px #ffd24a88}' +
    '#xe-coin i{display:inline-block;font-style:normal;font-size:1.2rem;transition:transform .12s linear}' +
    '#xe-bal{position:fixed;left:50%;bottom:30%;transform:translateX(-50%);z-index:60;pointer-events:none;width:130px;display:none;text-align:center;color:#fff;font-weight:800;font-size:.7rem}' +
    '#xe-bal span{display:block;height:7px;border-radius:9px;background:#00000066;border:1px solid #ffffff66;margin-top:2px;overflow:hidden}#xe-bal u{display:block;height:100%;width:0;background:linear-gradient(90deg,#7fd0ff,#ff5a6a)}';
  function injectCss() {
    if (document.getElementById('xe-css')) return;
    var s = document.createElement('style'); s.id = 'xe-css'; s.textContent = css + css2; document.head.appendChild(s);
  }

  /* ---------- bouton Saison : pastille d'evenement ---------- */
  function updateBadge() {
    var b = document.getElementById('btn-season'); if (!b) return;
    var cur = activeId(), d = b.querySelector('.xe-dot');
    var e = cur ? (cur === 'gal' ? GAL : byId(cur)) : null;
    if (!e) { if (d) d.remove(); return; }
    if (!d) { d = el('span', 'xe-dot'); b.appendChild(d); }
    if (d.textContent !== e.icon) d.textContent = e.icon;
  }

  /* ---------- panneau Saison ---------- */
  function when(e) {
    function f(t) { return new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).replace(':00', 'h').replace(':', 'h'); }
    return 'du ' + f(e.start) + ' au ' + f(e.end);
  }
  var WHEN = {
    hunt: 'du 21 au 24 décembre', snow: 'du 24 au 26 décembre', gift: 'dès le 24 décembre à 18h', ice: 'du 27 au 30 décembre',
    work: 'du 30 déc. 15h au 31 déc. 20h', fire: 'le 31 décembre, 22h à minuit', s2: 'le 1er janvier à 00h', gal: 'du 1er au 22 janvier'
  };
  function html(now) {
    var L = SEL(), cur = activeId(), forced = !!preview(), h = '';
    var live = null;
    if (cur) { for (var q = 0; q < L.length; q++) if (L[q].id === cur) live = L[q]; }
    if (!live) for (var k = 0; k < L.length; k++) if (L[k].id !== 'gift' && now >= L[k].start && now < L[k].end) { live = L[k]; break; }
    if (live) h += '<div class="xe-now" style="--xc:' + live.c + '"><b>' + live.icon + ' EN CE MOMENT · ' + live.name + (forced ? ' (aperçu)' : '') + '</b><small>' + live.rule + '</small></div>';
    else {
      var nx = null; for (var j = 0; j < L.length; j++) if (L[j].start > now && (!nx || L[j].start < nx.start)) nx = L[j];
      if (nx) h += '<div class="xe-next">Prochain événement : <b>' + nx.icon + ' ' + nx.name + '</b> (' + WHEN[nx.id] + ')</div>';
    }
    L.forEach(function (e, i) {
      var on = now >= e.start && now < e.end, past = now >= e.end;
      if (forced && e.id === cur) { on = true; past = false; }
      var pct = on ? Math.max(0, Math.min(100, Math.round((now - e.start) / (e.end - e.start) * 100))) : 0;
      var state = on ? 'EN COURS' : past ? 'TERMINÉ' : 'À VENIR';
      h += '<div class="sn-ev xe ' + (on ? 'live' : '') + ' ' + (past ? 'past' : '') + '" style="--i:' + i + ';--xc:' + e.c + '"><div class="ev-ico">' + e.icon + '</div>' +
        '<div class="ev-body"><b>' + e.name + '</b><span>' + WHEN[e.id] + '</span><em>' + e.rule + '</em>' +
        (on && !forced ? '<i class="xe-bar"><u style="width:' + pct + '%"></u></i>' : '') + '</div>' +
        '<div class="ev-side"><span class="ev-tag">' + state + '</span><small class="ev-cd"></small></div></div>';
    });
    var hd = huntLoad(), gd = galLoad();
    if (season() === 2) h += '<div class="xe-card">🥧 Galettes ouvertes : <b>' + gd.total + '</b> · aujourd’hui <b>' + gd.today + ' / ' + GAL_DAILY + '</b> · fève : <b>' + (gd.fev ? (gd.choice === 'level' ? '👑 trouvée (+1 niveau)' : gd.choice === 'coins' ? '👑 trouvée (+3000 🪙)' : '👑 trouvée !') : 'pas encore') + '</b></div>';
    else if (cur === 'hunt' || hd.total > 0) h += '<div class="xe-card">🪙 Pièces rares trouvées : <b>' + hd.total + '</b> · aujourd’hui <b>' + hd.today + ' / ' + HUNT_CAP + '</b></div>';
    if (isAdmin() || preview()) {
      var p = preview();
      h += '<div class="xe-admin"><b>🛠 Test</b>' + [['hunt', '🪙'], ['snow', '❄️'], ['ice', '⛸️'], ['work', '👷'], ['fire', '🎆'], ['gal', '🥧'], ['retired', '🆕'], ['none', '⛔'], ['auto', '⟲']]
        .map(function (x) { return '<button type="button" data-xe="' + x[0] + '" class="' + ((p === x[0]) || (!p && x[0] === 'auto') ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') +
        '<span>aperçu pour le prochain combat</span></div>';
    }
    return h;
  }
  /* countdowns de la liste + habillage saison 2 (appele par game.js a chaque rendu) */
  function cd(sn, now, fmt) {
    try {
      var L = SEL(), s2 = season() === 2;
      sn.classList.toggle('s2', s2);
      var h2 = sn.querySelector('.sn-head h2'); if (h2 && h2.firstChild && h2.firstChild.nodeType === 3) { var ic = s2 ? '🥧 ' : '❄️ '; if (h2.firstChild.textContent.indexOf(ic) !== 0) h2.firstChild.textContent = ic + 'Saison '; }
      var tr = sn.querySelector('#sn-tree'), sec = tr && tr.closest('.sn-sec');
      if (sec) { var nb = parseInt((sn.querySelector('#sn-tree-info') || {}).textContent, 10) || 0; sec.style.display = (s2 && !nb) ? 'none' : ''; }
      var cds = sn.querySelectorAll('.ev-cd');
      L.forEach(function (e, i) { var c = cds[i]; if (!c) return; var live = now >= e.start && now < e.end, past = now >= e.end; c.textContent = live ? 'Se termine dans ' + fmt(e.end - now) : past ? 'Terminé' : 'Dans ' + fmt(e.start - now); });
    } catch (e) {}
    return [];
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-xe]') : null; if (!b) return;
    var v = b.getAttribute('data-xe');
    try { if (v === 'auto') localStorage.removeItem('trugo_event_preview'); else localStorage.setItem('trugo_event_preview', v); } catch (e) {}
    updateBadge(); applyEquipment();
  });

  /* ---------- equipements retires au 01/01/2027 ---------- */
  var FALLBACK = ['ice', 'fog', 'heal', 'cow', 'bolt', 'mortar', 'animo', 'archi'];
  function applyEquipment() {
    try {
      /* bots : Conceric jouable jusqu'au 26/12 ; Dancing/Nightark jusqu'a leur grisage ; Bluwer jusqu'au 01/01 */
      if (typeof ALL_EQUIPMENT !== 'undefined') {
        for (var i = ALL_EQUIPMENT.length - 1; i >= 0; i--) if (eqOut(ALL_EQUIPMENT[i])) ALL_EQUIPMENT.splice(i, 1);
        if (!eqOut('conceric') && ALL_EQUIPMENT.indexOf('conceric') < 0) ALL_EQUIPMENT.push('conceric');
      }
      if (typeof APP === 'undefined' || !Array.isArray(APP.equipment)) return;
      var ch = false, out = APP.equipment.filter(function (t) { var bad = eqOut(t); if (bad) ch = true; return !bad; });
      if (!ch) return;
      for (var k = 0; k < FALLBACK.length && out.length < 3; k++) if (out.indexOf(FALLBACK[k]) < 0) out.push(FALLBACK[k]);
      APP.equipment = out; Store.save('trugo_equipment', out);
      if (typeof refreshEquipmentCards === 'function') refreshEquipmentCards();
    } catch (e) {}
  }
  function hideRetiredButtons() {
    RETIRED.forEach(function (id) { if (!eqOut(id)) return; var b = document.getElementById('ability-' + id); if (b) b.style.display = 'none'; });
  }

  /* ========================================================
     3D : outils
  ======================================================== */
  var T3 = null; // etat de la partie courante
  var softT = null;
  function soft() {
    if (softT) return softT;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); softT = new THREE.CanvasTexture(c); return softT;
  }
  function canvasTex(w, h, draw, repeat) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); } t.anisotropy = 4; return t;
  }
  function snowTex() {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#f2f6ff'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 1800; i++) { var v = 225 + Math.random() * 30; g.fillStyle = 'rgba(' + (v - 8) + ',' + (v - 2) + ',255,' + R(.12, .4) + ')'; g.fillRect(Math.random() * w, Math.random() * h, R(1, 4), R(1, 4)); }
    }, 38);
  }
  function dirtTex() {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#a98a63'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 2400; i++) { var v = 110 + Math.random() * 80; g.fillStyle = 'rgba(' + v + ',' + (v - 22) + ',' + (v - 55) + ',' + R(.25, .6) + ')'; g.fillRect(Math.random() * w, Math.random() * h, R(1, 5), R(1, 4)); }
      for (var j = 0; j < 160; j++) { g.fillStyle = 'rgba(' + (150 + Math.random() * 60) + ',' + (140 + Math.random() * 50) + ',125,.55)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, R(1, 3), 0, 7); g.fill(); }
    }, 38);
  }
  function iceTex() {
    return canvasTex(512, 512, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d8f3ff'); gr.addColorStop(1, '#b7e4fa'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.lineWidth = 1;
      for (var i = 0; i < 70; i++) { g.strokeStyle = 'rgba(255,255,255,' + R(.2, .6) + ')'; g.beginPath(); var x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (var k = 0; k < 4; k++) { x += R(-60, 60); y += R(-60, 60); g.lineTo(x, y); } g.stroke(); }
      for (var j = 0; j < 40; j++) { g.strokeStyle = 'rgba(90,150,190,' + R(.1, .3) + ')'; g.beginPath(); var a = Math.random() * w, b = Math.random() * h; g.moveTo(a, b); g.lineTo(a + R(-90, 90), b + R(-90, 90)); g.stroke(); }
    }, 6);
  }
  function rinkMarkTex() {
    return canvasTex(1024, 1024, function (g, w, h) {
      g.clearRect(0, 0, w, h); var cx = w / 2, cy = h / 2;
      g.strokeStyle = 'rgba(215,40,60,.85)'; g.lineWidth = 10; g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, h - 20); g.stroke();
      g.beginPath(); g.arc(cx, cy, 120, 0, 7); g.strokeStyle = 'rgba(40,90,220,.8)'; g.lineWidth = 8; g.stroke();
      g.fillStyle = 'rgba(40,90,220,.9)'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,90,220,.7)'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx - 250, 60); g.lineTo(cx - 250, h - 60); g.moveTo(cx + 250, 60); g.lineTo(cx + 250, h - 60); g.stroke();
      [[-250, -180], [-250, 180], [250, -180], [250, 180]].forEach(function (p) { g.strokeStyle = 'rgba(215,40,60,.8)'; g.lineWidth = 6; g.beginPath(); g.arc(cx + p[0] * 1.2, cy + p[1], 70, 0, 7); g.stroke(); g.fillStyle = 'rgba(215,40,60,.85)'; g.beginPath(); g.arc(cx + p[0] * 1.2, cy + p[1], 10, 0, 7); g.fill(); });
    });
  }
  function signTex(text, bg, fg) {
    return canvasTex(512, 128, function (g, w, h) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = fg; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); });
  }

  /* ---------- ciel / lumieres / brouillard ---------- */
  function skyDome(stops, stars) {
    var geo = new THREE.SphereGeometry(145, 28, 16), pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    var cs = stops.map(function (s) { return [s[0], new THREE.Color(s[1])]; });
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i) / 145, k = 0; while (k < cs.length - 2 && y > cs[k + 1][0]) k++;
      var a = cs[k], b = cs[k + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), c = a[1].clone().lerp(b[1], t);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var g = new THREE.Group(), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -10; g.add(m);
    if (stars) {
      var sp = new Float32Array(stars * 3);
      for (var s = 0; s < stars; s++) { var a1 = Math.random() * 6.283, el1 = R(.12, 1.35), r = 140; sp[s * 3] = Math.cos(a1) * Math.cos(el1) * r; sp[s * 3 + 1] = Math.sin(el1) * r; sp[s * 3 + 2] = Math.sin(a1) * Math.cos(el1) * r; }
      var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      var pts = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, color: '#ffffff', fog: false, transparent: true, opacity: .9, depthWrite: false, sizeAttenuation: false }));
      pts.renderOrder = -9; g.add(pts);
    }
    return g;
  }
  /* enregistre une action d'annulation */
  function undo(fn) { T3.undo.push(fn); }
  function setSky(E, o) {
    var sc = E.scene, bg = sc.background && sc.background.clone(), fc = sc.fog.color.clone(), fn = sc.fog.near, ff = sc.fog.far;
    var h1 = E.hemiLight.color.clone(), h2 = E.hemiLight.groundColor.clone(), hi = E.hemiLight.intensity, sc1 = E.sunLight.color.clone(), si = E.sunLight.intensity;
    sc.background = new THREE.Color(o.fog); sc.fog.color.set(o.fog); sc.fog.near = o.near; sc.fog.far = o.far;
    E.hemiLight.color.set(o.h1); E.hemiLight.groundColor.set(o.h2); E.hemiLight.intensity = o.hi; E.sunLight.color.set(o.sun); E.sunLight.intensity = o.si;
    var dome = skyDome(o.stops, o.stars); sc.add(dome);
    var sg = E.skyGroup, hidden = [];
    if (sg) sg.children.forEach(function (c, i) { if (i < 3) { hidden.push([c, c.visible]); c.visible = false; } else if (c.isMesh && c.material && c.material.color) { hidden.push([c, c.visible, c.material.color.clone()]); c.material.color.set(o.mount); } else if (c.isGroup) c.children.forEach(function (cl) { if (cl.material && cl.material.color) { hidden.push([cl, cl.visible, cl.material.color.clone()]); cl.material.color.set(o.cloud); } }); });
    T3.dome = dome;
    undo(function () {
      sc.remove(dome); sc.background = bg; sc.fog.color.copy(fc); sc.fog.near = fn; sc.fog.far = ff;
      E.hemiLight.color.copy(h1); E.hemiLight.groundColor.copy(h2); E.hemiLight.intensity = hi; E.sunLight.color.copy(sc1); E.sunLight.intensity = si;
      hidden.forEach(function (x) { x[0].visible = x[1]; if (x[2]) x[0].material.color.copy(x[2]); });
      dome.traverse(function (o2) { if (o2.geometry) o2.geometry.dispose(); if (o2.material) o2.material.dispose(); });
    });
  }
  function findGround(E) {
    var g = null;
    E.scene.children.forEach(function (c) { if (c.isMesh && c.geometry && c.geometry.parameters && c.geometry.parameters.width === 260) g = c; });
    return g;
  }
  function retintGround(E, o) {
    var g = findGround(E); if (!g) return;
    var m = g.material, c0 = m.color.clone(), map0 = m.map, bump0 = m.bumpMap, rough0 = m.roughness, met0 = m.metalness, bs0 = m.bumpScale;
    if (o.map) { m.map = o.map; m.bumpMap = o.bump === false ? null : o.map; if (o.bumpScale != null) m.bumpScale = o.bumpScale; }
    m.color.set(o.color); if (o.rough != null) m.roughness = o.rough; if (o.metal != null) m.metalness = o.metal; m.needsUpdate = true;
    undo(function () { m.map = map0; m.bumpMap = bump0; m.color.copy(c0); m.roughness = rough0; m.metalness = met0; m.bumpScale = bs0; m.needsUpdate = true; if (o.map) o.map.dispose(); });
  }
  /* blanchit le decor (arbres, toits, rochers) ; cache l'herbe */
  function snowify(E, amount, hideOnly, tint, gAmt) {
    var skip = new Set(), done = new Set(), hide = [];
    E.fighters.forEach(function (f) { if (f.mesh) f.mesh.traverse(function (o) { skip.add(o); }); });
    if (E.skyGroup) E.skyGroup.traverse(function (o) { skip.add(o); });
    var white = new THREE.Color(tint || '#f4f8ff');
    E.scene.traverse(function (o) {
      if (skip.has(o) || !o.isMesh || !o.material || o === findGround(E)) return;
      if (o.isInstancedMesh && o.geometry.attributes.color && o.material.vertexColors) { hide.push([o, o.visible]); o.visible = false; return; }
      if (hideOnly) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(function (m) {
        if (!m.color || done.has(m)) return; done.add(m);
        if ((m.vertexColors || o.instanceColor) && m.emissive && !tint) { var e0 = m.emissive.clone(), i0 = m.emissiveIntensity; m.emissive.set('#f4f8ff'); m.emissiveIntensity = .42; hide.push([m, null, function () { m.emissive.copy(e0); m.emissiveIntensity = i0; }]); }
        var c0 = m.color.clone(), green = c0.g > c0.r * 1.02 && c0.g > c0.b * 1.05;
        m.color.lerp(white, green ? (gAmt != null ? gAmt : Math.min(.85, amount + .3)) : amount);
        hide.push([m, c0]);
      });
    });
    undo(function () { hide.forEach(function (x) { if (x[2]) x[2](); else if (x[0].isMesh) x[0].visible = x[1]; else x[0].color.copy(x[1]); }); });
  }
  function addG(E, o) { E.scene.add(o); T3.objs.push(o); return o; }

  /* ---------- particules ---------- */
  function mkPts(n, size, additive) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    var m = new THREE.PointsMaterial({ size: size, map: soft(), vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true, fog: false });
    var p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }
  function burstFx(E, x, y, z, o) {
    var n = o.n, pts = mkPts(n, o.size || .5, true), pa = pts.geometry.attributes.position.array, ca = pts.geometry.attributes.color.array;
    var vel = new Float32Array(n * 3), cols = o.colors.map(function (c) { return new THREE.Color(c); });
    for (var i = 0; i < n; i++) {
      var th = Math.random() * 6.283, ph = o.ring ? 1.5708 : Math.acos(R(-1, 1)), sp = o.speed * (o.ring ? R(.92, 1.04) : R(.55, 1));
      var dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
      if (o.ring) { var tx = dx, tz = dz; dx = tx * Math.cos(o.tilt || 0); dy = tx * Math.sin(o.tilt || 0) * 0.9 + (Math.random() - .5) * .05; dz = tz; }
      vel[i * 3] = dx * sp; vel[i * 3 + 1] = dy * sp; vel[i * 3 + 2] = dz * sp;
      pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z;
      var c = cols[i % cols.length]; ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b;
    }
    pts.userData = { t: 0, life: o.life, vel: vel, g: o.gravity, drag: o.drag == null ? .985 : o.drag, base: cols };
    E.scene.add(pts); T3.fx.push(pts);
  }
  function updateFx(dt) {
    for (var k = T3.fx.length - 1; k >= 0; k--) {
      var p = T3.fx[k], u = p.userData, pa = p.geometry.attributes.position.array, n = pa.length / 3;
      u.t += dt;
      var dr = Math.pow(u.drag, dt * 60);
      for (var i = 0; i < n; i++) {
        u.vel[i * 3] *= dr; u.vel[i * 3 + 1] = u.vel[i * 3 + 1] * dr - u.g * dt; u.vel[i * 3 + 2] *= dr;
        pa[i * 3] += u.vel[i * 3] * dt; pa[i * 3 + 1] += u.vel[i * 3 + 1] * dt; pa[i * 3 + 2] += u.vel[i * 3 + 2] * dt;
      }
      p.geometry.attributes.position.needsUpdate = true;
      var a = 1 - u.t / u.life; p.material.opacity = Math.max(0, a * a * (u.flick ? (.7 + .3 * Math.random()) : 1));
      if (u.t >= u.life) { E_remove(p); T3.fx.splice(k, 1); }
    }
  }
  function E_remove(p) { if (p.parent) p.parent.remove(p); p.geometry.dispose(); p.material.dispose(); }

  /* ---------- sons ---------- */
  var AC = null;
  function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
  function noise(a, dur, f0, f1, vol, type) {
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(); s.buffer = b; var fl = a.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f0, a.currentTime); fl.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur);
    var g = a.createGain(); g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(a.destination); s.start();
  }
  function sfxLaunch() { var a = ac(); if (a) noise(a, .7, 500, 2600, .06, 'bandpass'); }
  function sfxBoom() {
    var a = ac(); if (!a) return; var t = a.currentTime;
    var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(32, t + .5);
    g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .65);
    noise(a, .9, 5000, 400, .09, 'highpass');
  }
  function sfxCoin() {
    var a = ac(); if (!a) return; var t = a.currentTime;
    [988, 1319].forEach(function (f, i) { var o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(.07, t + i * .09 + .01); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .3); o.connect(g); g.connect(a.destination); o.start(t + i * .09); o.stop(t + i * .09 + .32); });
  }

  /* ---------- bandeau ---------- */
  function banner(text) {
    var b = document.getElementById('xe-banner'); if (b) b.remove();
    b = el('div', '', text); b.id = 'xe-banner'; document.body.appendChild(b); setTimeout(function () { if (b.parentNode) b.remove(); }, 4300);
  }

  /* ========================================================
     Theme : NOEL ENNEIGE
  ======================================================== */
  var XC = ['#ff3b4e', '#ffd24a', '#3de08a', '#4cb7ff', '#ff6fd8', '#ff9d3d'];
  function freeSpot(E, x, z, r) {
    for (var i = 0; i < E.obstacles.length; i++) { var o = E.obstacles[i]; if (Math.hypot(x - o.x, z - o.z) < (o.radius || 1) + r) return false; }
    for (var j = 0; j < E.wallBoxes.length; j++) {
      var b = E.wallBoxes[j], dx = x - b.cx, dz = z - b.cz; if (dx * dx + dz * dz > (Math.sqrt(b.rad2) + r) * (Math.sqrt(b.rad2) + r)) continue;
      var lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ex = lx - Math.max(-b.hw, Math.min(b.hw, lx)), ez = lz - Math.max(-b.hd, Math.min(b.hd, lz));
      if (ex * ex + ez * ez < r * r) return false;
    }
    return true;
  }
  function buildLights(E) {
    var RAD = ARENA_RADIUS - .45, N = 14, bulbs = [], posts = new THREE.Group();
    var postGeo = new THREE.CylinderGeometry(.07, .09, 3, 6), postMat = new THREE.MeshStandardMaterial({ color: '#5b3a24', roughness: .9 });
    var starGeo = new THREE.OctahedronGeometry(.34, 0);
    for (var i = 0; i < N; i++) {
      var a = i / N * 6.283, px = Math.cos(a) * RAD, pz = Math.sin(a) * RAD;
      var p = new THREE.Mesh(postGeo, postMat); p.position.set(px, 1.5, pz); posts.add(p);
      var st = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: XC[i % XC.length], fog: false })); st.position.set(px, 3.25, pz); st.userData.spin = true; posts.add(st);
      var a2 = (i + 1) / N * 6.283, qx = Math.cos(a2) * RAD, qz = Math.sin(a2) * RAD, nb = 9;
      for (var k = 1; k < nb; k++) { var t = k / nb, sag = Math.sin(t * Math.PI) * .75; bulbs.push([px + (qx - px) * t, 2.85 - sag, pz + (qz - pz) * t, (i * 3 + k) % XC.length]); }
    }
    addG(E, posts);
    var n = bulbs.length, geo = new THREE.SphereGeometry(.13, 8, 6), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
    var im = new THREE.InstancedMesh(geo, mat, n), glow = mkPts(n, 1.35, true), ca = glow.geometry.attributes.color.array, pa = glow.geometry.attributes.position.array, m4 = new THREE.Matrix4(), c = new THREE.Color();
    bulbs.forEach(function (b, i) { m4.makeTranslation(b[0], b[1], b[2]); im.setMatrixAt(i, m4); c.set(XC[b[3]]); im.setColorAt(i, c); pa[i * 3] = b[0]; pa[i * 3 + 1] = b[1]; pa[i * 3 + 2] = b[2]; ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; });
    im.frustumCulled = false; addG(E, im); addG(E, glow);
    glow.geometry.attributes.position.needsUpdate = true;
    // flaques de lumiere colorees sur la neige
    var pools = new THREE.Group();
    for (var j = 0; j < N; j++) { var a3 = j / N * 6.283 + .22, pm = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: soft(), color: XC[j % XC.length], transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pm.rotation.x = -Math.PI / 2; pm.position.set(Math.cos(a3) * (RAD - 2.2), .04, Math.sin(a3) * (RAD - 2.2)); pm.userData.ph = j; pools.add(pm); }
    addG(E, pools);
    T3.lights = { glow: glow, base: ca.slice(), n: n, posts: posts, pools: pools };
  }
  function xmasTree(E, x, z, s) {
    var g = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: '#1f6b3a', roughness: .9 }), wm = new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 1 });
    for (var i = 0; i < 4; i++) { var r = 1.25 - i * .27, c = new THREE.Mesh(new THREE.ConeGeometry(r, 1.05, 8), gm); c.position.y = 1 + i * .7; g.add(c); var cap = new THREE.Mesh(new THREE.ConeGeometry(r * .72, .5, 8), wm); cap.position.y = 1.25 + i * .7; g.add(cap); }
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .8, 6), new THREE.MeshStandardMaterial({ color: '#5b3a24' })); tr.position.y = .4; g.add(tr);
    var st = new THREE.Mesh(new THREE.OctahedronGeometry(.28, 0), new THREE.MeshBasicMaterial({ color: '#ffe36a', fog: false })); st.position.y = 3.95; st.userData.spin = true; g.add(st);
    for (var k = 0; k < 14; k++) { var a = Math.random() * 6.283, h = R(.9, 3.2), rr = Math.max(.15, 1.25 - (h - 1) * .36) * .92; var b = new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 5), new THREE.MeshBasicMaterial({ color: XC[k % XC.length], fog: false })); b.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr); g.add(b); }
    g.position.set(x, 0, z); g.scale.setScalar(s); return g;
  }
  function themeSnow(E, ice) {
    T3.snow = true;
    setSky(E, ice ?
      { fog: '#a9c4e6', near: 24, far: 95, h1: '#cfe6ff', h2: '#8fa8c8', hi: .95, sun: '#e6f2ff', si: 1.0, mount: '#e4efff', cloud: '#c7d6ee', stars: 220,
        stops: [[-1, '#cfe3f7'], [0, '#cfe3f7'], [.12, '#8ec0ea'], [.5, '#2d5f9c'], [1, '#0d2147']] } :
      { fog: '#8f9fc9', near: 20, far: 82, h1: '#9fb6ff', h2: '#dfe8ff', hi: .8, sun: '#c4d4ff', si: .85, mount: '#dfe8f7', cloud: '#9aa8cf', stars: 260,
        stops: [[-1, '#e9b9c8'], [0, '#e9b9c8'], [.1, '#b78fb8'], [.35, '#4d5d9a'], [1, '#101c45']] });
    snowify(E, ice ? .45 : .5);
    if (ice) {
      var it = iceTex(); retintGround(E, { map: it, color: '#e6f7ff', rough: .1, metal: .25, bump: false });
      var disc = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS - .3, 64), new THREE.MeshStandardMaterial({ map: iceTex(), color: '#eaf9ff', roughness: .08, metalness: .35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = .04; disc.receiveShadow = true; addG(E, disc);
      var mark = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_RADIUS * 2, ARENA_RADIUS * 2), new THREE.MeshBasicMaterial({ map: rinkMarkTex(), transparent: true, opacity: .75, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
      mark.rotation.x = -Math.PI / 2; mark.position.y = .05; addG(E, mark);
      // balustrade de patinoire
      var bg = new THREE.Group(), N = 48, RAD = ARENA_RADIUS - .32;
      for (var i = 0; i < N; i++) {
        var a = (i + .5) / N * 6.283, w = 6.283 * RAD / N + .02;
        var seg = new THREE.Mesh(new THREE.BoxGeometry(w, .85, .14), new THREE.MeshStandardMaterial({ color: i % 6 === 0 ? '#2a63c8' : '#f4f8ff', roughness: .5 }));
        seg.position.set(Math.cos(a) * RAD, .42, Math.sin(a) * RAD); seg.rotation.y = -a + Math.PI / 2; bg.add(seg);
        var rail = new THREE.Mesh(new THREE.BoxGeometry(w, .08, .2), new THREE.MeshStandardMaterial({ color: '#d7283c' })); rail.position.set(Math.cos(a) * RAD, .88, Math.sin(a) * RAD); rail.rotation.y = -a + Math.PI / 2; bg.add(rail);
      }
      addG(E, bg);
      // projecteurs de stade (cones lumineux)
      for (var q = 0; q < 4; q++) {
        var qa = q * 1.5708 + .78, cone = new THREE.Mesh(new THREE.ConeGeometry(5.5, 19, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: .09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
        cone.position.set(Math.cos(qa) * (ARENA_RADIUS + 3), 10, Math.sin(qa) * (ARENA_RADIUS + 3)); cone.lookAt(0, 0, 0); cone.rotateX(Math.PI / 2); addG(E, cone);
        var lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); lamp.scale.set(7, 7, 1); lamp.position.set(Math.cos(qa) * (ARENA_RADIUS + 3), 19, Math.sin(qa) * (ARENA_RADIUS + 3)); addG(E, lamp);
      }
    } else {
      retintGround(E, { map: snowTex(), color: '#f1f6ff', rough: 1, metal: 0, bumpScale: .25 });
      var dust = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS - .3, 64), new THREE.MeshStandardMaterial({ map: snowTex(), color: '#ffffff', roughness: 1, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      dust.rotation.x = -Math.PI / 2; dust.position.y = .035; dust.receiveShadow = true; addG(E, dust);
      buildLights(E);
      for (var tI = 0, tries = 0; tI < 6 && tries < 80; tries++) {
        var ta = Math.random() * 6.283, tr = R(ARENA_RADIUS - 4.5, ARENA_RADIUS - 2.2), tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr;
        if (!freeSpot(E, tx, tz, 1.6)) continue; addG(E, xmasTree(E, tx, tz, R(.9, 1.2))); tI++;
      }
    }
    // chute de neige autour du joueur
    var n = ice ? 380 : 800, fl = mkPts(n, .2, false); fl.material.color.set('#ffffff'); fl.material.vertexColors = false; fl.material.opacity = .9;
    var pa = fl.geometry.attributes.position.array; for (var s = 0; s < n; s++) { pa[s * 3] = R(-22, 22); pa[s * 3 + 1] = R(0, 16); pa[s * 3 + 2] = R(-22, 22); }
    fl.userData.ph = new Float32Array(n).map(function () { return Math.random() * 6.283; }); addG(E, fl); T3.flakes = fl;
    banner(ice ? '⛸️ PATINOIRE !' : '❄️ NOËL ENNEIGÉ — le sol glisse !');
  }

  /* ---------- glissade / chute / froid ---------- */
  var ST = new WeakMap(), DUMMY = { isPlayer: false, kills: 0, name: '❄️ Le sol glacé', tier: 0, alive: true, pos: { x: 0, z: 0 } };
  var COLD = { isPlayer: false, kills: 0, name: '🥶 Le froid', tier: 0, alive: true, pos: { x: 0, z: 0 } };
  function stOf(f) { var s = ST.get(f); if (!s) { s = { init: 0, px: 0, pz: 0, vx: 0, vz: 0, run: 0, fallUntil: 0, tilt: 0, cd: 0, cold: 0, acc: 0, alive: true }; ST.set(f, s); } return s; }
  function safeHit(E, att, f, dmg) {
    if (!f.alive || f.isRemote || f.ghost) return;
    if (E.crown && E.crown.holder === f && f.hp - dmg <= 0) dmg = Math.max(0, f.hp - 1);
    if (dmg > 0) E.applyDamage(att, f, dmg);
  }
  function slideStep(E, f, dt, now, k, falls) {
    var s = stOf(f);
    if (!f.alive) { s.init = 0; s.alive = false; s.cold = 0; s.run = 0; if (f.mesh) { f.mesh.rotation.x = 0; f.mesh.rotation.order = 'XYZ'; } s.tilt = 0; return; }
    if (!s.alive) { s.alive = true; s.init = 0; s.cold = 0; }
    var dx = f.pos.x - s.px, dz = f.pos.z - s.pz, step = Math.hypot(dx, dz);
    if (!s.init || step > Math.max(1.3, 16 * dt)) { s.px = f.pos.x; s.pz = f.pos.z; s.vx = s.vz = 0; s.init = 1; return; }
    var fallen = now < s.fallUntil, vdx = fallen ? 0 : dx / dt, vdz = fallen ? 0 : dz / dt;
    var a = Math.min(1, dt * (fallen ? 2.2 : k));
    s.vx += (vdx - s.vx) * a; s.vz += (vdz - s.vz) * a;
    f.pos.x = s.px; f.pos.z = s.pz;
    var mx = s.vx * dt, mz = s.vz * dt; E.tryMove(f, mx, mz);
    if (Math.hypot(f.pos.x - s.px, f.pos.z - s.pz) < .4 * Math.hypot(mx, mz)) { s.vx *= .55; s.vz *= .55; }
    s.px = f.pos.x; s.pz = f.pos.z;
    if (f.mesh) { f.mesh.position.x = f.pos.x; f.mesh.position.z = f.pos.z; }
    if (!falls || !f.mesh) return;
    var sp = Math.hypot(s.vx, s.vz);
    if (!fallen) {
      if (sp > BASE_SPEED * 1.45) s.run += dt; else s.run = Math.max(0, s.run - 1.4 * dt);
      if (s.run >= 5) {
        s.run = 0; s.fallUntil = now + 1300; f.mesh.rotation.order = 'YXZ';
        burstFx(E, f.pos.x, .3, f.pos.z, { n: 36, size: .35, speed: 2.6, life: .9, gravity: 4, colors: ['#ffffff', '#cfe6ff'] });
        safeHit(E, DUMMY, f, (f.maxHp || 100) * .34);
        if (f.isPlayer) { try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} }
      }
    }
    s.tilt += ((now < s.fallUntil ? 1.45 : 0) - s.tilt) * Math.min(1, dt * 12);
    if (Math.abs(s.tilt) > .01) f.mesh.rotation.x = s.tilt; else if (f.mesh.rotation.x !== 0) { f.mesh.rotation.x = 0; f.mesh.rotation.order = 'XYZ'; }
    if (f.isPlayer) { var bar = document.getElementById('xe-bal'); if (bar) { var v = Math.min(1, s.run / 5); bar.style.display = v > .15 ? 'block' : 'none'; bar.querySelector('u').style.width = (v * 100) + '%'; } }
  }
  function coldStep(E, f, dt) {
    var s = stOf(f);
    if (!f.alive) { s.cold = 0; s.cd = 0; return; }
    if (f.attackCooldown > s.cd + .05) {
      for (var i = 0; i < E.fighters.length; i++) { var o = E.fighters[i]; if (o !== f && o.alive && Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < 3) { s.cold = 0; s.acc = 0; break; } }
    }
    s.cd = f.attackCooldown;
    if (!E.cs) { s.cold = 0; return; }
    s.cold += dt;
    if (s.cold > 25) { s.acc += dt; if (s.acc >= 1) { s.acc = 0; safeHit(E, COLD, f, (f.maxHp || 100) * .05); } }
  }

  /* ========================================================
     Theme : CHANTIER (ouvriers) + decor feux
  ======================================================== */
  function makeRack(cols, w, rows) {
    var g = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .7), new THREE.MeshStandardMaterial({ color: '#6b4a2b', roughness: .9 })); base.position.y = .06; g.add(base);
    var tm = new THREE.MeshStandardMaterial({ color: '#3a3f4a', roughness: .6, metalness: .4 });
    for (var r = 0; r < rows; r++) for (var i = 0; i < Math.floor(w / .28); i++) {
      var t = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .65, 8), tm); t.position.set(-w / 2 + .2 + i * .28, .4, -.2 + r * .35); g.add(t);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .06, 8), new THREE.MeshBasicMaterial({ color: cols[(i + r) % cols.length], fog: false })); cap.position.set(t.position.x, .74, t.position.z); g.add(cap);
    }
    return g;
  }
  function makeTube(col) {
    var g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .75, 8), new THREE.MeshStandardMaterial({ color: '#3a3f4a', roughness: .6, metalness: .4 })); t.position.y = .37; g.add(t);
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .08, 8), new THREE.MeshBasicMaterial({ color: col, fog: false })); cap.position.y = .79; g.add(cap); return g;
  }
  function makeWorker(vest, hat) {
    var g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: '#e0b48f', roughness: .8 }), pant = new THREE.MeshStandardMaterial({ color: '#2f3a52', roughness: .9 }), vm = new THREE.MeshStandardMaterial({ color: vest, roughness: .7, emissive: vest, emissiveIntensity: .25 });
    var legs = [], arms = [];
    [-.1, .1].forEach(function (x) { var l = new THREE.Group(); l.position.set(x, .62, 0); var m = new THREE.Mesh(new THREE.BoxGeometry(.17, .62, .2), pant); m.position.y = -.31; l.add(m); g.add(l); legs.push(l); });
    var torso = new THREE.Group(); torso.position.y = .62; g.add(torso);
    var body = new THREE.Mesh(new THREE.BoxGeometry(.46, .6, .26), vm); body.position.y = .3; torso.add(body);
    var str = new THREE.Mesh(new THREE.BoxGeometry(.48, .07, .28), new THREE.MeshBasicMaterial({ color: '#f1f5d0' })); str.position.y = .22; torso.add(str);
    [-.31, .31].forEach(function (x) { var a = new THREE.Group(); a.position.set(x, .55, 0); var m = new THREE.Mesh(new THREE.BoxGeometry(.13, .55, .15), skin); m.position.y = -.26; a.add(m); torso.add(a); arms.push(a); });
    var head = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), skin); head.position.y = .76; torso.add(head);
    var h = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 6, 0, 6.283, 0, 1.55), new THREE.MeshStandardMaterial({ color: hat, roughness: .4 })); h.position.y = .8; torso.add(h);
    var br = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .03, 10), new THREE.MeshStandardMaterial({ color: hat })); br.position.set(0, .8, .06); torso.add(br);
    g.userData = { legs: legs, arms: arms, torso: torso }; g.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); return g;
  }
  function themeWork(E) {
    setSky(E, { fog: '#d9a58a', near: 30, far: 105, h1: '#ffd9b8', h2: '#6a5560', hi: .85, sun: '#ffb070', si: 1.15, mount: '#8c6f86', cloud: '#e8a98d', stars: 0,
      stops: [[-1, '#f2a870'], [0, '#f2a870'], [.1, '#e58d73'], [.35, '#8f5a8e'], [1, '#251a4a']] });
    retintGround(E, { map: dirtTex(), color: '#e3c9a0', rough: 1, metal: 0, bumpScale: .35 });
    snowify(E, .12, false, '#d9a066', .5);
    var cols = ['#ff3b4e', '#ffd24a', '#3de08a', '#4cb7ff', '#ff6fd8'], spots = [], g = new THREE.Group();
    for (var i = 0, tries = 0; i < 9 && tries < 160; tries++) {
      var a = Math.random() * 6.283, r = R(5, ARENA_RADIUS - 3), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!freeSpot(E, x, z, 1.6)) continue;
      var rk = makeRack(cols, R(1.1, 1.7), 2); rk.position.set(x, 0, z); rk.rotation.y = Math.random() * 6.283; g.add(rk); spots.push({ x: x, z: z }); i++;
    }
    var crateM = new THREE.MeshStandardMaterial({ color: '#a77a45', roughness: .9 }), coneM = new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: .6 }), whiteM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (var c = 0, t2 = 0; c < 10 && t2 < 160; t2++) { var ca = Math.random() * 6.283, cr = R(3, ARENA_RADIUS - 2.5), cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr; if (!freeSpot(E, cx, cz, 1)) continue; var cb = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .8), crateM); cb.position.set(cx, .3, cz); cb.rotation.y = Math.random() * 3; cb.castShadow = true; g.add(cb); var st = new THREE.Mesh(new THREE.BoxGeometry(.82, .12, .82), new THREE.MeshBasicMaterial({ color: '#d7283c' })); st.position.set(cx, .33, cz); st.rotation.y = cb.rotation.y; g.add(st); c++; }
    for (var k = 0, t3 = 0; k < 14 && t3 < 200; t3++) { var ka = Math.random() * 6.283, kr = R(2, ARENA_RADIUS - 1.5), kx = Math.cos(ka) * kr, kz = Math.sin(ka) * kr; if (!freeSpot(E, kx, kz, .6)) continue; var cn = new THREE.Mesh(new THREE.ConeGeometry(.17, .5, 10), coneM); cn.position.set(kx, .25, kz); g.add(cn); var bd = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .1, 10), whiteM); bd.position.set(kx, .28, kz); g.add(bd); k++; }
    // lampes de chantier
    for (var l = 0, t4 = 0; l < 5 && t4 < 100; t4++) { var la = Math.random() * 6.283, lr = R(6, ARENA_RADIUS - 2), lx = Math.cos(la) * lr, lz = Math.sin(la) * lr; if (!freeSpot(E, lx, lz, .8)) continue; var pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#444' })); pole.position.set(lx, 1.2, lz); g.add(pole); var bulb = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false })); bulb.position.set(lx, 2.5, lz); g.add(bulb); var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#ffd890', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.set(4.5, 4.5, 1); gl.position.set(lx, 2.5, lz); g.add(gl); l++; }
    // panneau
    var sp = null; for (var s = 0; s < 60 && !sp; s++) { var sa = R(0, 6.283), sx = Math.cos(sa) * (ARENA_RADIUS - 3.2), sz = Math.sin(sa) * (ARENA_RADIUS - 3.2); if (freeSpot(E, sx, sz, 1.6)) { sp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshBasicMaterial({ map: signTex('🎆 FEUX · 31 DÉC', '#ffd24a', '#2b1f1a'), side: THREE.DoubleSide })); sp.position.set(sx, 1.9, sz); sp.lookAt(0, 1.9, 0); g.add(sp); [-1.5, 1.5].forEach(function (o) { var p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.1, 6), new THREE.MeshStandardMaterial({ color: '#555' })); p.position.set(sx + Math.cos(sa + 1.5708) * o * .9, 1.05, sz + Math.sin(sa + 1.5708) * o * .9); g.add(p); }); } }
    addG(E, g);
    // ouvriers
    var tubes = [], W = [], vc = ['#ff7a1a', '#ffd24a', '#ff7a1a', '#c8ff3a', '#ffd24a', '#ff7a1a'], hc = ['#ffd24a', '#ffffff', '#ff7a1a', '#ffd24a', '#ffffff', '#4cb7ff'];
    if (spots.length) for (var w = 0; w < 6; w++) {
      var wk = makeWorker(vc[w], hc[w]), sp0 = spots[w % spots.length];
      wk.position.set(sp0.x + R(-1, 1), 0, sp0.z + R(-1, 1)); addG(E, wk);
      W.push({ m: wk, tgt: null, state: 'idle', t: R(0, 2), ph: Math.random() * 6, col: cols[w % cols.length] });
    }
    T3.work = { workers: W, spots: spots, tubes: tubes, E: E };
    banner('👷 CHANTIER DES FEUX D’ARTIFICE');
  }
  function updateWork(E, dt, now) {
    var Wk = T3.work; if (!Wk) return;
    Wk.workers.forEach(function (w) {
      var m = w.m, u = m.userData, p = m.position; w.t -= dt; w.ph += dt;
      if (w.state === 'idle') { if (w.t <= 0) { var s = Wk.spots[Math.floor(Math.random() * Wk.spots.length)]; w.tgt = { x: s.x + R(-.9, .9), z: s.z + R(-.9, .9) }; w.state = 'walk'; } }
      if (w.state === 'walk' && w.tgt) {
        var dx = w.tgt.x - p.x, dz = w.tgt.z - p.z, d = Math.hypot(dx, dz);
        if (d < .25) { w.state = 'work'; w.t = R(3, 5); w.placed = false; }
        else {
          var nx = p.x + dx / d * 1.25 * dt, nz = p.z + dz / d * 1.25 * dt;
          for (var i = 0; i < E.obstacles.length; i++) { var o = E.obstacles[i], od = Math.hypot(nx - o.x, nz - o.z), rr = (o.radius || 1) + .45; if (od < rr) { nx = o.x + (nx - o.x) / od * rr; nz = o.z + (nz - o.z) / od * rr; } }
          p.x = nx; p.z = nz; m.rotation.y = Math.atan2(dx, dz);
          var sw = Math.sin(w.ph * 8) * .6; u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; u.arms[0].rotation.x = -sw * .7; u.arms[1].rotation.x = sw * .7; u.torso.rotation.x = 0;
        }
      } else if (w.state === 'work') {
        u.legs[0].rotation.x = u.legs[1].rotation.x = 0;
        var bend = Math.min(1, (Math.max(0, 3.2 - w.t) / .5)); u.torso.rotation.x = .85 * Math.min(1, bend + .3 * Math.sin(w.ph * 3));
        u.arms[0].rotation.x = -1.2 + Math.sin(w.ph * 9) * .4; u.arms[1].rotation.x = -1.1 - Math.sin(w.ph * 9) * .4;
        if (!w.placed && w.t < 2) { w.placed = true; var tb = makeTube(w.col); tb.position.set(p.x + Math.sin(m.rotation.y) * .5, 0, p.z + Math.cos(m.rotation.y) * .5); tb.scale.setScalar(.01); tb.userData.grow = 0; E.scene.add(tb); T3.objs.push(tb); Wk.tubes.push(tb); if (Wk.tubes.length > 36) { var old = Wk.tubes.shift(); E.scene.remove(old); } }
        if (w.t <= 0) { w.state = 'idle'; w.t = R(.5, 1.6); u.torso.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }
      } else { u.torso.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; u.legs[0].rotation.x = u.legs[1].rotation.x = 0; }
    });
    Wk.tubes.forEach(function (tb) { if (tb.userData.grow < 1) { tb.userData.grow = Math.min(1, tb.userData.grow + dt * 3); tb.scale.setScalar(Math.max(.01, 1 - Math.pow(1 - tb.userData.grow, 3) * 1)); } });
  }

  /* ========================================================
     Theme : FEUX D'ARTIFICE (nuit)
  ======================================================== */
  function themeFire(E) {
    setSky(E, { fog: '#070a1c', near: 28, far: 120, h1: '#6a7cc8', h2: '#1a1830', hi: .5, sun: '#8aa0e8', si: .5, mount: '#161a38', cloud: '#2a2f5c', stars: 420,
      stops: [[-1, '#1a1f4a'], [0, '#1a1f4a'], [.1, '#141a40'], [.4, '#080c26'], [1, '#02030c']] });
    retintGround(E, { map: dirtTex(), color: '#6d7399', rough: 1, metal: 0, bumpScale: .3 });
    var cols = ['#ff3b4e', '#ffd24a', '#3de08a', '#4cb7ff', '#ff6fd8'], g = new THREE.Group(), n = 0;
    for (var t = 0; n < 8 && t < 140; t++) { var a = n / 8 * 6.283 + R(-.2, .2), r = ARENA_RADIUS - 2.2, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!freeSpot(E, x, z, 1.3)) continue; var rk = makeRack(cols, 1.5, 2); rk.position.set(x, 0, z); rk.rotation.y = -a + Math.PI / 2; g.add(rk); n++; }
    for (var l = 0; l < 10; l++) { var la = l / 10 * 6.283 + .3, lx = Math.cos(la) * (ARENA_RADIUS - 1), lz = Math.sin(la) * (ARENA_RADIUS - 1); var lan = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ffb347', '#ff6b6b', '#ffe36a'][l % 3], fog: false })); lan.position.set(lx, 2.2, lz); g.add(lan); var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#ffcf80', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.set(3.2, 3.2, 1); gl.position.copy(lan.position); g.add(gl); }
    addG(E, g);
    // programme des salves (secondes ecoulees depuis le debut du combat)
    var dur = E.dur || 180, k = 4 + Math.floor(Math.random() * 3), times = [];
    for (var i = 0; i < k; i++) times.push(R(12, Math.max(30, dur - 28)));
    times.sort(function (a, b) { return a - b; });
    T3.fire = { times: times, next: 0, finale: dur - 11, finaleDone: false, queue: [], flash: 0 };
    banner('🎆 NUIT DES FEUX D’ARTIFICE');
  }
  var PAL = [['#ff3b4e', '#ffb3b8'], ['#ffd24a', '#fff2b0'], ['#3de08a', '#b8ffd8'], ['#4cb7ff', '#b8e2ff'], ['#ff6fd8', '#ffc6f0'], ['#ffffff', '#ffe8a0'], ['#c77dff', '#e8c8ff']];
  function launchShell(E, delay, big) {
    var F = T3.fire, d = new THREE.Vector3(); E.camera.getWorldDirection(d);
    var yaw = Math.atan2(d.x, d.z) + R(-.75, .75), dist = R(30, 46), cx = E.camera.position.x, cz = E.camera.position.z;
    var bx = cx + Math.sin(yaw) * dist, bz = cz + Math.cos(yaw) * dist, by = R(13, 25) + (big ? 3 : 0);
    F.queue.push({ at: performance.now() + delay, x: bx, z: bz, y: by, rise: 0, stage: 0, pal: PAL[Math.floor(Math.random() * PAL.length)], kind: Math.floor(Math.random() * 4), big: big });
  }
  function salvo(E, n, big) { for (var i = 0; i < n; i++) launchShell(E, i * R(260, 520), big); }
  function updateFire(E, dt, now) {
    var F = T3.fire; if (!F) return;
    var el0 = (E.dur || 180) - E.timeLeft;
    if (F.next < F.times.length && el0 >= F.times[F.next]) { F.next++; salvo(E, 3 + Math.floor(Math.random() * 4), false); }
    if (!F.finaleDone && el0 >= F.finale) { F.finaleDone = true; for (var i = 0; i < 16; i++) launchShell(E, i * 330, true); }
    for (var k = F.queue.length - 1; k >= 0; k--) {
      var s = F.queue[k]; if (now < s.at) continue;
      if (s.stage === 0) { s.stage = 1; s.t0 = now; sfxLaunch(); s.trail = mkPts(26, 1.1, true); s.trail.material.vertexColors = false; s.trail.material.color.set('#ffd9a0'); E.scene.add(s.trail); T3.objs.push(s.trail); s.cnt = 0; }
      if (s.stage === 1) {
        var p = Math.min(1, (now - s.t0) / 900), e = 1 - Math.pow(1 - p, 2), y = s.y * e, ta = s.trail.geometry.attributes.position.array;
        for (var j = ta.length / 3 - 1; j > 0; j--) { ta[j * 3] = ta[(j - 1) * 3]; ta[j * 3 + 1] = ta[(j - 1) * 3 + 1] - .12; ta[j * 3 + 2] = ta[(j - 1) * 3 + 2]; }
        ta[0] = s.x + Math.sin(now * .03) * .1; ta[1] = y; ta[2] = s.z; s.trail.geometry.attributes.position.needsUpdate = true;
        if (p >= 1) { s.stage = 2; explode(E, s); E.scene.remove(s.trail); s.trail.geometry.dispose(); s.trail.material.dispose(); F.queue.splice(k, 1); }
      }
    }
    F.flash = Math.max(0, F.flash - dt * 2.4);
    if (T3.baseHemi != null) E.hemiLight.intensity = T3.baseHemi + F.flash * .55;
  }
  function explode(E, s) {
    sfxBoom(); T3.fire.flash = Math.min(1, T3.fire.flash + (s.big ? .8 : .55));
    var c = s.pal, n = s.big ? 150 : 100, sz = s.big ? 3.2 : 2.4;
    var o = { n: n, size: sz, speed: R(11, 16), life: R(1.8, 2.5), gravity: 3.2, colors: c };
    if (s.kind === 1) { o.ring = true; o.tilt = R(-.9, .9); o.n = 80; }
    if (s.kind === 2) { o.colors = ['#ffd24a', '#ffb347']; o.gravity = 8; o.life = 3.2; o.speed = 9; o.n = 130; }
    if (s.kind === 3) { burstFx(E, s.x, s.y, s.z, { n: 60, size: sz, speed: 19, life: 1.7, gravity: 3.5, colors: [c[1]] }); }
    burstFx(E, s.x, s.y, s.z, o);
    var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: c[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    gl.scale.set(40, 40, 1); gl.position.set(s.x, s.y, s.z); gl.userData.flare = 0; E.scene.add(gl); T3.objs.push(gl); T3.flares.push(gl);
  }

  /* ========================================================
     Chasse aux pieces
  ======================================================== */
  function themeHunt(E) {
    var hd = huntLoad(), n = Math.random() < .5 ? 0 : (Math.random() < .8 ? 1 : 2);
    if (hd.today >= HUNT_CAP) n = 0; else n = Math.min(n, HUNT_CAP - hd.today);
    var dur = E.dur || 180, t = [], pv = !!preview(); if (pv && n < 1) n = 1;
    for (var i = 0; i < n; i++) t.push(pv ? R(6, 10) : R(20, Math.max(40, dur - 35)));
    t.sort(function (a, b) { return a - b; });
    T3.hunt = { times: t, next: 0, coin: null };
    banner('🪙 CHASSE AUX PIÈCES — des pièces rares sont cachées !');
    var chip = document.getElementById('xe-coin'); if (!chip) { chip = el('div', '', '<i>➤</i><span></span>'); chip.id = 'xe-coin'; document.body.appendChild(chip); }
  }
  function spawnCoin(E) {
    var x = 0, z = 0, ok = false;
    for (var i = 0; i < 60 && !ok; i++) { var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA_RADIUS - 3); x = Math.cos(a) * r; z = Math.sin(a) * r; ok = freeSpot(E, x, z, 1); }
    if (!ok) return;
    var g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .09, 24), new THREE.MeshStandardMaterial({ color: '#ffcf3a', emissive: '#ff9d00', emissiveIntensity: .8, metalness: .9, roughness: .25 }));
    m.rotation.x = Math.PI / 2; g.add(m);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(.33, .035, 8, 24), new THREE.MeshBasicMaterial({ color: '#fff1a8' })); g.add(ring);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 5, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); beam.position.y = 2.6; g.add(beam);
    var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#ffd24a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.set(2.6, 2.6, 1); gl.position.y = .8; g.add(gl);
    g.position.set(x, 0, z); E.scene.add(g); T3.objs.push(g);
    T3.hunt.coin = { g: g, x: x, z: z, born: performance.now(), m: m };
    banner('🪙 Une pièce rare vient d’apparaître !'); sfxCoin();
  }
  function updateHunt(E, dt, now) {
    var H = T3.hunt; if (!H) return;
    var el0 = (E.dur || 180) - E.timeLeft, chip = document.getElementById('xe-coin');
    if (!H.coin && H.next < H.times.length && el0 >= H.times[H.next]) { H.next++; spawnCoin(E); }
    var c = H.coin; if (!c) { if (chip) chip.style.display = 'none'; return; }
    var pl = E.getPlayer();
    c.g.rotation.y += dt * 2.6; c.g.position.y = .85 + Math.sin(now * .004) * .18; c.m.rotation.z += 0;
    if (now - c.born > 40000) { E.scene.remove(c.g); H.coin = null; if (chip) chip.style.display = 'none'; return; }
    if (pl && pl.alive) {
      var dx = c.x - pl.pos.x, dz = c.z - pl.pos.z, d = Math.hypot(dx, dz);
      if (chip) {
        var dir = new THREE.Vector3(); E.camera.getWorldDirection(dir);
        var ang = Math.atan2(dx, dz) - Math.atan2(dir.x, dir.z);
        chip.style.display = 'flex'; chip.querySelector('i').style.transform = 'rotate(' + (-ang * 57.3 - 90 + 90) + 'deg)'; chip.querySelector('span').textContent = '🪙 ' + Math.round(d) + ' m';
      }
      if (d < 1.4) {
        E.scene.remove(c.g); H.coin = null; if (chip) chip.style.display = 'none';
        var hd = huntLoad(); hd.today++; hd.total++; huntSave(hd);
        try { Shop.addCoins(HUNT_VALUE); Shop.toast('🪙 Pièce rare trouvée ! +' + HUNT_VALUE + ' pièces'); } catch (e) {}
        sfxCoin(); burstFx(E, c.x, 1, c.z, { n: 40, size: .6, speed: 4, life: 1.2, gravity: 3, colors: ['#ffd24a', '#fff1a8'] });
      }
    }
  }

  /* ========================================================
     Cycle de vie d'une partie
  ======================================================== */
  var warned = false;
  function stopEvent() {
    if (!T3) return;
    try {
      T3.fx.forEach(E_remove);
      T3.objs.forEach(function (o) { if (o.parent) o.parent.remove(o); o.traverse && o.traverse(function (x) { if (x.geometry && x.geometry.dispose) x.geometry.dispose(); }); });
      T3.undo.reverse().forEach(function (f) { try { f(); } catch (e) {} });
      var E = M();
      if (E) E.fighters.forEach(function (f) { if (f.mesh) { f.mesh.rotation.x = 0; f.mesh.rotation.order = 'XYZ'; } });
    } catch (e) { console.warn('events stop', e); }
    ['xe-coin', 'xe-bal', 'xe-banner'].forEach(function (id) { var n = document.getElementById(id); if (n) n.style.display = 'none'; });
    T3 = null;
  }
  function startEvent() {
    stopEvent();
    applyEquipment(); hideRetiredButtons();
    var cur = current(); if (!cur) return;
    var E = M(); if (!E || !E.scene || !E.running) return;
    T3 = { id: cur, undo: [], objs: [], fx: [], flares: [], baseHemi: null };
    try {
      T3.baseHemi = E.hemiLight.intensity;
      if (cur === 'snow') themeSnow(E, false);
      else if (cur === 'ice') themeSnow(E, true);
      else if (cur === 'work') themeWork(E);
      else if (cur === 'fire') { themeFire(E); }
      else if (cur === 'hunt') themeHunt(E);
      T3.baseHemi = E.hemiLight.intensity;
      if (cur === 'snow' && !document.getElementById('xe-bal')) { var b = el('div', '', '⚖️ Équilibre<span><u></u></span>'); b.id = 'xe-bal'; document.body.appendChild(b); }
    } catch (e) { console.warn('events start', e); }
  }
  document.addEventListener('trugo:match-start', function () { setTimeout(startEvent, 0); });
  document.addEventListener('trugo:match-end', function () { stopEvent(); });

  function tick(dt, now) {
    if (!T3) return;
    try {
      var E = M(); if (!E || !E.running) return;
      var id = T3.id;
      if (T3.snow) {
        var ice = id === 'ice', k = ice ? 1.25 : 3.1;
        for (var i = 0; i < E.fighters.length; i++) { var f = E.fighters[i]; slideStep(E, f, dt, now, k, !ice); if (ice) coldStep(E, f, dt); }
        var pl = E.getPlayer(), fl = T3.flakes;
        if (fl && pl) {
          var pa = fl.geometry.attributes.position.array, ph = fl.userData.ph, cx = pl.pos.x, cz = pl.pos.z;
          for (var s = 0; s < ph.length; s++) {
            pa[s * 3 + 1] -= dt * (1.6 + (s % 5) * .25); pa[s * 3] += Math.sin(now * .001 + ph[s]) * dt * .5;
            if (pa[s * 3 + 1] < 0) { pa[s * 3 + 1] = 16; pa[s * 3] = cx + R(-22, 22); pa[s * 3 + 2] = cz + R(-22, 22); }
            if (Math.abs(pa[s * 3] - cx) > 22) pa[s * 3] = cx + (pa[s * 3] < cx ? 22 : -22);
            if (Math.abs(pa[s * 3 + 2] - cz) > 22) pa[s * 3 + 2] = cz + (pa[s * 3 + 2] < cz ? 22 : -22);
          }
          fl.geometry.attributes.position.needsUpdate = true;
        }
        if (T3.lights) {
          var L = T3.lights, ca = L.glow.geometry.attributes.color.array, tw = now * .004;
          for (var q = 0; q < L.n; q++) { var v = .55 + .45 * Math.sin(tw + q * 1.7); ca[q * 3] = L.base[q * 3] * v; ca[q * 3 + 1] = L.base[q * 3 + 1] * v; ca[q * 3 + 2] = L.base[q * 3 + 2] * v; }
          L.glow.geometry.attributes.color.needsUpdate = true;
          L.posts.children.forEach(function (c) { if (c.userData.spin) c.rotation.y += dt * 1.5; });
          L.pools.children.forEach(function (p) { p.material.opacity = .3 + .2 * Math.sin(tw * .8 + p.userData.ph); });
        }
      }
      if (id === 'work') updateWork(E, dt, now);
      if (id === 'fire') { updateFire(E, dt, now); for (var a = T3.flares.length - 1; a >= 0; a--) { var fr = T3.flares[a]; fr.userData.flare += dt; var o = 1 - fr.userData.flare / .5; if (o <= 0) { if (fr.parent) fr.parent.remove(fr); T3.flares.splice(a, 1); } else fr.material.opacity = o; } }
      if (id === 'hunt') updateHunt(E, dt, now);
      updateFx(dt);
    } catch (e) { if (!warned) { warned = true; console.warn('events tick', e); } }
  }


  /* ========================================================
     SAISON 2 : chasse a la galette (victoire = une part a choisir)
  ======================================================== */
  function galKey() { var u = 'invite'; try { u = (APP && APP.username) || 'invite'; } catch (e) {} return 'trugo_gal2_' + u; }
  function galLoad() {
    var d = { day: '', today: 0, total: 0, pend: 0, fev: 0, fevPend: 0, choice: '' };
    try { var r = JSON.parse(localStorage.getItem(galKey())); if (r) for (var k in r) d[k] = r[k]; } catch (e) {}
    if (d.day !== parisDay()) { d.day = parisDay(); d.today = 0; }
    return d;
  }
  var bc = { k: '', v: 0 };
  function galSave(d) { try { localStorage.setItem(galKey(), JSON.stringify(d)); } catch (e) {} bc.k = ''; }
  function bonus() {
    try { var k = galKey(); if (bc.k !== k) { var d = galLoad(); bc = { k: k, v: d.choice === 'level' ? 1 : 0 }; } return bc.v && Date.now() < S2.end ? 1 : 0; } catch (e) { return 0; }
  }
  function toastS(t) { try { Shop.toast(t); } catch (e) {} }
  function fx(x, y, em, n) { try { Shop.burst(x, y, em, n); } catch (e) {} }
  function closeGal() { var o = document.getElementById('xg'); if (o) { o.classList.add('out'); setTimeout(function () { if (o.parentNode) o.remove(); }, 350); } }
  function galVictory(rank) {
    if (rank !== 1 || !galActive()) return;
    var d = galLoad(); if (d.fev) return;
    if (d.today >= GAL_DAILY) { toastS('🥧 Tu as déjà gagné tes ' + GAL_DAILY + ' galettes du jour'); return; }
    d.today++; d.pend++; galSave(d); toastS('🥧 Victoire ! Une galette t’attend');
    setTimeout(showGal, 1800);
  }
  function wedge(i) {
    var a0 = (i / GAL_SLICES) * 6.2832 - 1.5708, a1 = ((i + 1) / GAL_SLICES) * 6.2832 - 1.5708, R0 = 100;
    return 'M0 0 L' + (Math.cos(a0) * R0).toFixed(1) + ' ' + (Math.sin(a0) * R0).toFixed(1) + ' A' + R0 + ' ' + R0 + ' 0 0 1 ' + (Math.cos(a1) * R0).toFixed(1) + ' ' + (Math.sin(a1) * R0).toFixed(1) + ' Z';
  }
  function showGal() {
    if (document.getElementById('xg')) return;
    var d = galLoad(); if (d.fevPend) { showFeve(); return; }
    if (d.pend < 1 || d.fev) return;
    var o = el('div', '', ''); o.id = 'xg';
    var sl = '';
    for (var i = 0; i < GAL_SLICES; i++) {
      var mid = ((i + .5) / GAL_SLICES) * 6.2832 - 1.5708;
      sl += '<g class="xg-sl" data-i="' + i + '" style="--dx:' + (Math.cos(mid) * 26).toFixed(1) + 'px;--dy:' + (Math.sin(mid) * 26).toFixed(1) + 'px"><path d="' + wedge(i) + '" fill="url(#xgg)" stroke="#a8641c" stroke-width="2.4"/><path d="M0 0 L' + (Math.cos(mid) * 88).toFixed(1) + ' ' + (Math.sin(mid) * 88).toFixed(1) + '" stroke="#c98a3a" stroke-width="3" stroke-linecap="round" opacity=".75"/><circle cx="' + (Math.cos(mid) * 62).toFixed(1) + '" cy="' + (Math.sin(mid) * 62).toFixed(1) + '" r="3" fill="#fff2b0" opacity=".8"/></g>';
    }
    o.innerHTML = '<div class="xg-card"><div class="xg-crown">👑</div><h3>Galette des rois</h3><p class="xg-sub">Victoire ! Choisis ta part… <b id="xg-left"></b></p>' +
      '<svg viewBox="-125 -125 250 250" class="xg-plate"><defs><radialGradient id="xgg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#ffd98a"/><stop offset=".7" stop-color="#e89a3c"/><stop offset="1" stop-color="#c06a1e"/></radialGradient></defs><circle r="118" fill="#ffffff22" stroke="#ffffff55" stroke-width="3"/>' + sl + '</svg>' +
      '<div class="xg-msg" id="xg-msg">Touche une part</div></div>';
    document.body.appendChild(o);
    var left = function () { var dd = galLoad(); o.querySelector('#xg-left').textContent = dd.pend > 1 ? '(' + dd.pend + ' galettes à ouvrir)' : ''; }; left();
    var busy = false;
    o.querySelectorAll('.xg-sl').forEach(function (g) {
      g.addEventListener('click', function (ev) {
        if (busy) return; busy = true;
        var dd = galLoad(); dd.pend = Math.max(0, dd.pend - 1); dd.total++;
        var win = !dd.fev && Math.random() < GAL_CHANCE;
        g.classList.add('pick'); try { Shop.sfx('claim'); } catch (e) {}
        var r = g.getBoundingClientRect(); fx(r.left + r.width / 2, r.top + r.height / 2, ['🥧', '✨', '🍯'], 8);
        var msg = o.querySelector('#xg-msg');
        if (win) { dd.fev = 1; dd.fevPend = 1; dd.pend = 0; galSave(dd); msg.innerHTML = '<b class="xg-win">👑 LA FÈVE !!!</b>'; setTimeout(function () { closeGal(); setTimeout(showFeve, 400); }, 1500); return; }
        galSave(dd); msg.textContent = '😋 Miam ! Pas de fève dans cette part.';
        setTimeout(function () { closeGal(); if (dd.pend > 0) setTimeout(showGal, 450); }, 1500);
      });
    });
  }
  function showFeve() {
    if (document.getElementById('xg')) return;
    var o = el('div', '', ''); o.id = 'xg';
    o.innerHTML = '<div class="xg-card xg-feve"><div class="xg-crown big">👑</div><h3>Tu as trouvé la fève !</h3><p class="xg-sub">Une seule par joueur. Choisis ta récompense :</p>' +
      '<div class="xg-choices"><button type="button" data-c="level"><span>⬆️</span><b>+1 NIVEAU</b><small>de ton personnage jusqu’à la fin de la saison</small></button><button type="button" data-c="coins"><span>🪙</span><b>3000 PIÈCES</b><small>tout de suite dans ta bourse</small></button></div></div>';
    document.body.appendChild(o);
    try { Shop.sfx('claim'); } catch (e) {}
    for (var k = 0; k < 5; k++) setTimeout(function () { fx(R(60, innerWidth - 60), R(80, innerHeight / 2), ['👑', '✨', '🎉', '⭐'], 7); }, k * 260);
    o.querySelectorAll('[data-c]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dd = galLoad(); if (!dd.fevPend) return; var c = b.getAttribute('data-c');
        dd.fevPend = 0; dd.choice = c; galSave(dd);
        if (c === 'coins') { try { Shop.addCoins(GAL_COINS); } catch (e) {} toastS('👑 +' + GAL_COINS + ' pièces !'); }
        else { toastS('👑 +1 niveau de personnage jusqu’à la fin de la saison !'); try { if (typeof updateLobbyPointsUI === 'function') updateLobbyPointsUI(); } catch (e) {} }
        try { Shop.sfx('claim'); } catch (e) {} fx(innerWidth / 2, innerHeight / 2, ['👑', '✨', '🎉', '🪙'], 18);
        closeGal();
      });
    });
  }
  function hookShop() {
    try {
      if (typeof Shop !== 'undefined' && Shop.onMatchEnd && !Shop.onMatchEnd._xe) {
        var o = Shop.onMatchEnd, w = function (rank) { var r = o.apply(this, arguments); try { galVictory(rank); } catch (e) {} return r; };
        w._xe = 1; Shop.onMatchEnd = w;
      }
    } catch (e) {}
  }
  function galPoll() {
    try {
      hookShop();
      if (document.getElementById('xg')) return;
      var sc = document.querySelector('.screen.active'); if (!sc || sc.id !== 'screen-lobby') return;
      var d = galLoad(); if (d.fevPend || (d.pend > 0 && !d.fev)) showGal();
    } catch (e) {}
  }
  var css2 = '' +
    '.sn.s2 .sn-aurora{filter:hue-rotate(95deg) saturate(1.3)}.sn.s2 .sn-timer{background:linear-gradient(120deg,#7a4a0a,#d99a2b)!important}' +
    '#xg{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#3b1d5acc,#0a0614f2);animation:xgIn .35s ease both}#xg.out{animation:xgOut .35s ease both}' +
    '@keyframes xgIn{from{opacity:0}}@keyframes xgOut{to{opacity:0}}' +
    '.xg-card{width:min(88vw,430px);max-height:96vh;text-align:center;color:#fff;font-weight:800;padding:.5rem .8rem;animation:xgPop .5s cubic-bezier(.2,1.4,.4,1) both}@keyframes xgPop{from{transform:scale(.6);opacity:0}}' +
    '.xg-card h3{margin:.1rem 0;font-size:1.25rem;color:#ffe08a;text-shadow:0 0 14px #f2b84b}.xg-sub{margin:.1rem 0 .3rem;font-size:.85rem;opacity:.92}.xg-crown{font-size:2rem;animation:xgBob 1.4s ease-in-out infinite}.xg-crown.big{font-size:3.6rem}@keyframes xgBob{50%{transform:translateY(-6px) rotate(-6deg)}}' +
    '.xg-plate{width:min(52vh,300px);height:min(52vh,300px);filter:drop-shadow(0 8px 18px #000a)}' +
    '.xg-sl{cursor:pointer;transition:transform .2s ease,filter .2s}.xg-sl:hover,.xg-sl:active{transform:translate(var(--dx),var(--dy));filter:brightness(1.18)}' +
    '.xg-sl.pick{transform:translate(calc(var(--dx)*3.4),calc(var(--dy)*3.4)) scale(1.1);opacity:.25;transition:transform .7s ease,opacity .9s}' +
    '.xg-msg{min-height:1.5rem;margin-top:.2rem;font-size:.95rem}.xg-win{font-size:1.5rem;color:#ffe08a;text-shadow:0 0 16px #ffd24a;animation:xgBob .5s ease-in-out infinite}' +
    '.xg-choices{display:flex;gap:.7rem;justify-content:center;margin-top:.6rem}.xg-choices button{flex:1;border:2px solid #ffe08a;border-radius:18px;padding:.7rem .4rem;background:linear-gradient(160deg,#6a3a98,#2a1650);color:#fff;font:inherit;cursor:pointer;box-shadow:0 0 18px #f2b84b66;transition:transform .15s}' +
    '.xg-choices button:active{transform:scale(.95)}.xg-choices span{display:block;font-size:2rem}.xg-choices b{display:block;font-size:1rem;color:#ffe08a}.xg-choices small{display:block;font-weight:600;font-size:.7rem;opacity:.85;margin-top:.15rem}';

  window.TrugoEv = { season: season, cd: cd, bonus: bonus, galPoll: galPoll, dbg: function () { return { T3: T3, ST: ST }; }, tick: tick, html: html, current: current, retired: function (t) { return eqOut(t); }, eqState: eqState, list: LIST, preview: preview };

  injectCss(); applyEquipment(); updateBadge();
  setInterval(function () { updateBadge(); applyEquipment(); }, 15000);
  setInterval(galPoll, 4000); hookShop();
  document.addEventListener('DOMContentLoaded', updateBadge);
  window.addEventListener('load', function () { setTimeout(updateBadge, 800); setTimeout(updateBadge, 3000); });
})();
