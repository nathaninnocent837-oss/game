/* ============ TRUGO — personnages : Sergio & Barbara (lobby-chars.js) ============
 * Chargé automatiquement par lobby-extras.js.
 *  - Barbara : tire de loin, le « + » au centre vise le joueur le plus proche du viseur.
 *  - Bouton « Changer » dans la page Personnage : écran plein écran, on glisse de gauche à droite.
 *  - Animation à chaque arrivée sur la page Personnage.
 * Hooks dans game.js : TrugoChar.dress(rig) (lobby + combat) et TrugoChar.shoot(attacker, applyDamage).
 */
(function () {
  'use strict';
  if (window.TrugoChar) return;
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function user() { try { return String(APP.username || ''); } catch (_) { return ''; } }
  function key() { return 'trugo_char_' + user(); }
  function get() { try { return localStorage.getItem(key()) === 'barbara' ? 'barbara' : 'sergio'; } catch (_) { return 'sergio'; } }
  function set(c) { try { localStorage.setItem(key(), c === 'barbara' ? 'barbara' : 'sergio'); } catch (_) {} }
  function toast(t) { try { Shop.toast(t); } catch (_) {} }

  var CHARS = {
    sergio: { id: 'sergio', name: 'SERGIO', role: 'Guerrier à l’épée', ico: '⚔️', c: '#ffb648', c2: '#ff5c3a', d: 'Un combattant au corps à corps. Chaque coup d’épée fait des dégâts lourds.', st: [['Mêlée', 95], ['Distance', 8], ['Vitesse', 70]] },
    barbara: { id: 'barbara', name: 'BARBARA', role: 'Tireuse d’élite', ico: '🔫', c: '#ff4fb8', c2: '#27f3ff', d: 'Elle tire de loin. Vise avec le « + » au centre de l’écran : il se verrouille sur l’adversaire.', st: [['Mêlée', 20], ['Distance', 95], ['Vitesse', 85]] }
  };

  /* ================= 1. Barbara en combat et dans le lobby ================= */
  function dress(rig) {
    try {
      if (!rig || get() !== 'barbara' || rig._barb) return;
      rig._barb = 1;
      var B = { outfit: '#ff4fb8', accent: '#27f3ff', hair: '#ffd76a', bow: '#ff2bd6' }, neon = B.accent;
      try { recolorFighterModel(rig, B.outfit, B.accent); } catch (_) {}
      if (rig.sword) rig.sword.visible = false;
      if (rig.slash) { rig.slash.visible = false; rig.slash.scale.set(0.0001, 0.0001, 0.0001); }
      if (rig.cape) rig.cape.visible = false;
      rig.head.children.slice(3).forEach(function (c) { c.visible = false; });
      var hairMat = new THREE.MeshStandardMaterial({ color: B.hair, roughness: 0.55, metalness: 0.1 });
      var top = new THREE.Mesh(new THREE.SphereGeometry(0.325, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), hairMat); top.position.set(0, 0.2, -0.01); rig.head.add(top);
      var back = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), hairMat); back.scale.set(1.02, 1.12, 0.7); back.position.set(0, 0.08, -0.1); rig.head.add(back);
      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.6, 10), hairMat); tail.position.set(0, -0.05, -0.36); tail.rotation.x = -2.6; rig.head.add(tail);
      var bow = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: B.bow, emissive: new THREE.Color(B.bow).multiplyScalar(0.4) })); bow.position.set(0, 0.3, -0.3); bow.scale.set(1.6, 0.8, 1); rig.head.add(bow);
      var lips = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.02), new THREE.MeshStandardMaterial({ color: '#e0306f' })); lips.position.set(0, 0.03, 0.29); rig.head.add(lips);
      var skirt = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.36, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#ff86cf', roughness: 0.6, side: THREE.DoubleSide })); skirt.position.y = 0.66; rig.body.add(skirt);
      var vm = new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      var vest = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 28), vm); vest.rotation.x = Math.PI / 2; vest.scale.y = 0.8; vest.position.y = 1.08; rig.body.add(vest);
      var chest = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), vm); chest.position.set(0, 1.25, 0.26); rig.body.add(chest);
      var gun = new THREE.Group(); gun.position.set(0, -0.58, 0.02);
      var gb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.15), new THREE.MeshStandardMaterial({ color: '#1b1430', metalness: 0.6, roughness: 0.3 })); gb.position.y = -0.1; gun.add(gb);
      var gs = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.3, 0.03), vm); gs.position.set(0, -0.1, 0.08); gun.add(gs);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), vm); tip.position.y = -0.34; gun.add(tip);
      rig.armR.add(gun);
    } catch (e) { try { console.warn('Barbara', e); } catch (_) {} }
  }

  /* --- visée : le fighter dont la projection écran est la plus proche du « + » --- */
  var audioCtx = null;
  function pew() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audioCtx = audioCtx || new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.14);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.18);
    } catch (_) {}
  }
  function player(ev) { return ev && ev.fighters ? ev.fighters.find(function (f) { return f.isPlayer; }) : null; }
  function lock(ev) {
    var me = player(ev), cam = ev.camera; if (!me || !cam) return null;
    var best = null, bs = 1e9, now = performance.now();
    var d = new THREE.Vector3(); cam.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-6) return null; d.normalize();
    var cx = cam.position.x, cz = cam.position.z;
    ev.fighters.forEach(function (f) {
      if (f === me || !f.alive || f.permanentlyEliminated || f.invisibleUntil > now) return;
      if (Math.hypot(f.pos.x - me.pos.x, f.pos.z - me.pos.z) > 32) return;
      var dx = f.pos.x - cx, dz = f.pos.z - cz, along = dx * d.x + dz * d.z; if (along < 1.5) return;
      var perp = Math.abs(dx * d.z - dz * d.x);                       /* écart latéral au viseur */
      if (perp < 1.3 + 0.055 * along && perp < bs) { bs = perp; best = f; }
    });
    return best;
  }
  function beam(ev, from, to, color) {
    try {
      var dir = new THREE.Vector3().subVectors(to, from), len = dir.length(); if (len < 0.1) return;
      var m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.copy(from).addScaledVector(dir, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      var ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); ball.position.copy(to);
      ev.scene.add(m); ev.scene.add(ball);
      var t0 = performance.now();
      (function fade() { var k = (performance.now() - t0) / 180; if (k >= 1) { ev.scene.remove(m); ev.scene.remove(ball); m.geometry.dispose(); ball.geometry.dispose(); return; } m.material.opacity = 0.95 * (1 - k); ball.material.opacity = 0.9 * (1 - k); ball.scale.setScalar(1 + k * 2.4); requestAnimationFrame(fade); })();
    } catch (_) {}
  }
  function shoot(a, dmgFn) {
    try {
      if (get() !== 'barbara') return false;
      var ev = Match.ev(); if (!ev || !ev.scene) return false;
      var tgt = lock(ev), now = performance.now();
      a.attackAnimAt = now; pew();
      var fx = Math.sin(a.rotY), fz = Math.cos(a.rotY);
      var from = new THREE.Vector3(a.pos.x + fx * 0.55, 1.1, a.pos.z + fz * 0.55);
      if (tgt) {
        a.rotY = Math.atan2(tgt.pos.x - a.pos.x, tgt.pos.z - a.pos.z);
        beam(ev, from, new THREE.Vector3(tgt.pos.x, 1.0, tgt.pos.z), 0x27f3ff);
        dmgFn(a, tgt, Math.max(1, Math.round((a.dmg || 80) * 0.6)));
        return true;
      }
      beam(ev, from, new THREE.Vector3(a.pos.x + fx * 9, 1.1, a.pos.z + fz * 9), 0xff4fb8);
      return !(ev.mode === 'maxitrone' || ev.mode === 'couronne');   // trône / couronne : coup de crosse comme avant
    } catch (e) { return false; }
  }

  /* --- viseur « + » (uniquement Barbara, uniquement en combat) --- */
  var cross = null, ctag = null;
  function ensureCross() {
    if (cross) return;
    cross = document.createElement('div'); cross.id = 'tc-cross';
    cross.innerHTML = '<i class="h"></i><i class="v"></i><b></b><span id="tc-ctag"></span>';
    document.body.appendChild(cross); ctag = $('tc-ctag');
  }
  function loop() {
    try {
      var sm = $('screen-match'), on = get() === 'barbara' && sm && sm.classList.contains('active');
      if (on) {
        var ev = Match.ev();
        if (ev && ev.running !== false && player(ev) && player(ev).alive) {
          ensureCross(); var t = lock(ev);
          cross.classList.add('on'); cross.classList.toggle('lock', !!t);
          if (ctag) ctag.textContent = t ? t.name : '';
          requestAnimationFrame(loop); return;
        }
      }
      if (cross) cross.classList.remove('on', 'lock');
    } catch (_) {}
    requestAnimationFrame(loop);
  }

  /* ================= 2. Écran « Changer de personnage » ================= */
  function art(id) {
    if (id === 'barbara') return '<svg viewBox="0 0 200 270" class="tc-art"><defs><linearGradient id="tcb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7bd0"/><stop offset="1" stop-color="#d11d8e"/></linearGradient></defs>' +
      '<ellipse cx="100" cy="258" rx="62" ry="9" fill="#0007"/>' +
      '<path d="M78 120 L60 200 L140 200 L122 120Z" fill="url(#tcb1)"/><path d="M62 190 Q100 236 138 190 L146 214 Q100 250 54 214Z" fill="#ff86cf"/>' +
      '<rect x="82" y="200" width="14" height="52" rx="6" fill="#2b2250"/><rect x="104" y="200" width="14" height="52" rx="6" fill="#2b2250"/>' +
      '<ellipse cx="100" cy="118" rx="31" ry="9" fill="none" stroke="#27f3ff" stroke-width="5" style="filter:drop-shadow(0 0 6px #27f3ff)"/>' +
      '<circle cx="100" cy="126" r="7" fill="#27f3ff" style="filter:drop-shadow(0 0 8px #27f3ff)"/>' +
      '<rect x="46" y="118" width="14" height="52" rx="7" fill="#ffd9b3" transform="rotate(14 53 118)"/>' +
      '<g transform="rotate(-72 142 128)"><rect x="132" y="116" width="22" height="46" rx="8" fill="#ffd9b3"/><rect x="146" y="150" width="20" height="46" rx="5" fill="#1b1430"/><rect x="161" y="156" width="4" height="34" fill="#27f3ff" style="filter:drop-shadow(0 0 5px #27f3ff)"/><circle cx="156" cy="198" r="6" fill="#27f3ff" style="filter:drop-shadow(0 0 8px #27f3ff)"/></g>' +
      '<circle cx="100" cy="82" r="30" fill="#ffd9b3"/><path d="M68 78 Q70 44 100 44 Q132 44 132 78 Q118 60 100 60 Q82 60 68 78Z" fill="#ffd76a"/><path d="M128 62 Q168 70 156 128 Q148 96 126 82Z" fill="#ffd76a"/>' +
      '<ellipse cx="146" cy="58" rx="13" ry="7" fill="#ff2bd6" transform="rotate(-24 146 58)"/><circle cx="146" cy="58" r="4" fill="#ff8be8"/>' +
      '<circle cx="90" cy="84" r="3.4" fill="#2b2250"/><circle cx="110" cy="84" r="3.4" fill="#2b2250"/><path d="M92 98 Q100 104 108 98" stroke="#e0306f" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
    return '<svg viewBox="0 0 200 270" class="tc-art"><defs><linearGradient id="tcs1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb648"/><stop offset="1" stop-color="#c2561a"/></linearGradient></defs>' +
      '<ellipse cx="100" cy="258" rx="62" ry="9" fill="#0007"/>' +
      '<path d="M70 108 Q40 170 52 232 L92 214 L96 112Z" fill="#b3202f"/>' +
      '<rect x="80" y="200" width="16" height="54" rx="6" fill="#26304a"/><rect x="104" y="200" width="16" height="54" rx="6" fill="#26304a"/>' +
      '<rect x="72" y="108" width="56" height="98" rx="18" fill="url(#tcs1)"/><rect x="72" y="158" width="56" height="10" fill="#26304a"/>' +
      '<rect x="52" y="116" width="16" height="56" rx="8" fill="#e8b98a" transform="rotate(10 60 116)"/>' +
      '<g transform="rotate(26 140 120)"><rect x="132" y="112" width="16" height="52" rx="8" fill="#e8b98a"/><rect x="136" y="26" width="8" height="112" rx="3" fill="#dfe9f5" style="filter:drop-shadow(0 0 8px #ffb648)"/><rect x="124" y="136" width="32" height="8" rx="3" fill="#ffb648"/></g>' +
      '<circle cx="100" cy="76" r="30" fill="#e8b98a"/><path d="M68 74 Q70 40 100 38 Q132 40 132 74 Q118 52 100 54 Q82 52 68 74Z" fill="#2a1a12"/>' +
      '<circle cx="90" cy="80" r="3.4" fill="#1b1430"/><circle cx="110" cy="80" r="3.4" fill="#1b1430"/><path d="M90 96 Q100 100 110 96" stroke="#7a3a22" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>';
  }
  function cardHtml(c) {
    return '<section class="tc-card" data-id="' + c.id + '" style="--c:' + c.c + ';--c2:' + c.c2 + '"><div class="tc-stage"><div class="tc-halo"></div>' + art(c.id) + '</div>' +
      '<div class="tc-info"><small>' + esc(c.role) + '</small><h2>' + c.ico + ' ' + c.name + '</h2><p>' + esc(c.d) + '</p>' +
      '<div class="tc-st">' + c.st.map(function (s) { return '<div><span>' + s[0] + '</span><u><i style="--w:' + s[1] + '%"></i></u></div>'; }).join('') + '</div>' +
      '<button type="button" class="tc-pick" data-id="' + c.id + '"></button></div></section>';
  }
  var selOpen = false;
  function openSelect() {
    if (selOpen) return; selOpen = true;
    var o = document.createElement('div'); o.id = 'tc-sel';
    o.innerHTML = '<div class="tc-bg"></div><button type="button" class="tc-x" aria-label="Fermer">✕</button><div class="tc-top"><b>CHANGER DE PERSONNAGE</b><small>Glisse de gauche à droite</small></div>' +
      '<button type="button" class="tc-arr l" aria-label="Précédent">‹</button><button type="button" class="tc-arr r" aria-label="Suivant">›</button>' +
      '<div class="tc-track" id="tc-track">' + cardHtml(CHARS.sergio) + cardHtml(CHARS.barbara) + '</div>' +
      '<div class="tc-dots"><i></i><i></i></div><div class="tc-hint"><span>‹</span> swipe <span>›</span></div>';
    document.body.appendChild(o);
    var tr = $('tc-track'), dots = o.querySelectorAll('.tc-dots i'), picks = o.querySelectorAll('.tc-pick'), cards = o.querySelectorAll('.tc-card');
    function idx() { return Math.max(0, Math.min(1, Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)))); }
    function paint() {
      var i = idx(), cur = get();
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      cards.forEach(function (c, k) { c.classList.toggle('act', k === i); });
      picks.forEach(function (b) { var id = b.dataset.id, eq = id === cur; b.classList.toggle('eq', eq); b.textContent = eq ? '✓ ÉQUIPÉ' : 'CHOISIR ' + CHARS[id].name; });
      o.querySelector('.tc-arr.l').style.visibility = i === 0 ? 'hidden' : 'visible'; o.querySelector('.tc-arr.r').style.visibility = i === 1 ? 'hidden' : 'visible';
    }
    tr.addEventListener('scroll', function () { paint(); }, { passive: true });
    o.querySelector('.tc-arr.l').addEventListener('click', function () { tr.scrollTo({ left: 0, behavior: 'smooth' }); });
    o.querySelector('.tc-arr.r').addEventListener('click', function () { tr.scrollTo({ left: tr.clientWidth, behavior: 'smooth' }); });
    function close() { selOpen = false; o.classList.add('out'); setTimeout(function () { o.remove(); }, 260); }
    o.querySelector('.tc-x').addEventListener('click', close);
    picks.forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id; if (id === get()) { close(); return; }
        set(id); paint(); toast((id === 'barbara' ? '🔫 ' : '⚔️ ') + CHARS[id].name + ' équipée');
        try { Lobby.setTier(null); } catch (_) {}
        setTimeout(function () { close(); arrive(id); }, 350);
      });
    });
    tr.scrollLeft = get() === 'barbara' ? tr.clientWidth : 0; paint();
    requestAnimationFrame(function () { o.classList.add('in'); });
  }

  /* ================= 3. animation d'arrivée sur la page Personnage ================= */
  function arrive(id) {
    var c = CHARS[id || get()], old = $('tc-arrive'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'tc-arrive'; o.style.setProperty('--c', c.c); o.style.setProperty('--c2', c.c2);
    o.innerHTML = '<div class="tc-sweep"></div><div class="tc-ring"></div><div class="tc-nm">' + c.name.split('').map(function (ch, i) { return '<span style="--i:' + i + '">' + ch + '</span>'; }).join('') + '</div><div class="tc-rl">' + esc(c.role) + '</div>' +
      Array.apply(null, Array(14)).map(function (_, i) { return '<b style="--a:' + (i * 25.7) + 'deg;--d:' + (60 + (i % 4) * 22) + 'px"></b>'; }).join('');
    document.body.appendChild(o);
    try { Lobby.burst(); } catch (_) {}
    setTimeout(function () { o.classList.add('out'); setTimeout(function () { o.remove(); }, 500); }, 1900);
  }
  var wasOpen = false;
  function watchHero() {
    var p = $('panel-hero'); if (!p) return;
    var on = p.classList.contains('open');
    if (on && !wasOpen) { arrive(); }
    wasOpen = on;
    var sheet = $('hero-sheet'); if (!sheet || $('tc-change')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'tc-change'; b.className = 'tc-change';
    b.innerHTML = '<span class="ic">🔄</span><span class="t"><b>Changer de personnage</b><small id="tc-cur"></small></span><span class="go">›</span>';
    b.addEventListener('click', openSelect);
    var eq = $('lv2-char-eq'), head = Q('.hh', sheet);
    if (eq) eq.after(b); else if (head) head.after(b); else sheet.prepend(b);
  }
  function curLabel() { var e = $('tc-cur'); if (e) e.textContent = 'Actuel : ' + CHARS[get()].name; }
  setInterval(function () { try { watchHero(); curLabel(); } catch (_) {} }, 350);
  requestAnimationFrame(loop);
  window.TrugoChar = { lock: function () { return lock(Match.ev()); }, get: get, set: set, dress: dress, shoot: shoot, open: openSelect, arrive: arrive, chars: CHARS };
})();
