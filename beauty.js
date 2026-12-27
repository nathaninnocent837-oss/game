/* TRUGO — mode « 2026 Beauty » (26/12/2026 12h → 01/01/2027 00h, heure de Paris)
   Frappe Dolling de 4 min 30, sans équipements musicaux (Bluwer, Nightark, Conceric, Dancing),
   10 musiques aléatoires, feux d'artifice calés sur le rythme, séries d'éliminations,
   compte à rebours de foule pendant les 10 dernières secondes.
   Fichiers : beauty.js + beauty.css + beauty-beats.js + beauty-*.mp3 (10 musiques) + beauty-crowd-0..10.mp3 */
(function () {
  'use strict';
  var START = Date.UTC(2026, 11, 26, 11, 0, 0), END = Date.UTC(2026, 11, 31, 23, 0, 0);   // 26/12 12h00 Paris → 01/01 00h00 Paris
  var DUR = 270, BAN = ['bluwer', 'nightark', 'conceric', 'dancing'];
  var TRACKS = [['ctl', 'CTL'], ['sanfrancisco', 'San Francisco'], ['hurricane', 'Hurricane'], ['moonlight', 'Moonlight'], ['wefoundlove', 'We found love'],
    ['dontwannawait', "Don't wanna wait"], ['pump', 'Pump'], ['morethanyouknow', 'More than you know'], ['soleil', 'Soleil'], ['himalaya', 'Himalaya']];
  var KEY = 'trugo_beauty_sel';
  var $ = function (i) { return document.getElementById(i); };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} return null; }
  function active() { var n = Date.now(); return n >= START && n < END; }
  function selected() { return active() && ls(KEY) === '1'; }
  var live = false;

  /* ---------- données : cartes, dessin du mode ---------- */
  function left() { var d = Math.max(0, END - Date.now()), j = Math.floor(d / 864e5), h = Math.floor(d % 864e5 / 36e5); return j > 0 ? j + ' j ' + h + ' h' : h + ' h ' + Math.floor(d % 36e5 / 6e4) + ' min'; }
  function modeCards() {
    if (!active()) return [];
    return [{ id: 'beauty', ico: '🎆', name: '2026 Beauty', tag: 'Événement · encore ' + left(), c: '#ff2bd6', c2: '#ffd04a', q: true, beauty: true,
      d: 'Frappe Dolling de 4 min 30 sous les feux d’artifice, rythmés par 10 musiques. Équipements musicaux interdits (Bluwer, Nightark, Conceric, Dancing). Séries d’éliminations et compte à rebours de foule.' }];
  }
  function scene(W, def, bg) {
    var burst = function (x, y, r, col, n) { var s = ''; for (var i = 0; i < n; i++) { var a = i / n * 6.283, c = Math.cos(a), si = Math.sin(a); s += '<line x1="' + (x + c * r * .35).toFixed(1) + '" y1="' + (y + si * r * .35).toFixed(1) + '" x2="' + (x + c * r).toFixed(1) + '" y2="' + (y + si * r).toFixed(1) + '" stroke="' + col + '" stroke-width="2.4" stroke-linecap="round"/><circle cx="' + (x + c * r * 1.12).toFixed(1) + '" cy="' + (y + si * r * 1.12).toFixed(1) + '" r="2" fill="' + col + '"/>'; } return s; };
    var stars = ''; for (var k = 0; k < 26; k++) stars += '<circle cx="' + ((k * 97) % 320) + '" cy="' + ((k * 53) % 120) + '" r="' + (k % 3 ? 0.9 : 1.5) + '" fill="#fff" opacity="' + (0.4 + (k % 4) * 0.15) + '"/>';
    var crowd = ''; for (var j = 0; j < 14; j++) { var x = 12 + j * 22.5, h = 8 + (j * 7) % 9; crowd += '<g class="fl' + (j % 3 ? ' f2' : '') + '"><circle cx="' + x + '" cy="' + (196 - h) + '" r="5" fill="#05060f"/><rect x="' + (x - 6) + '" y="' + (201 - h) + '" width="12" height="' + (h + 20) + '" rx="5" fill="#05060f"/><path d="M' + (x - 5) + ' ' + (204 - h) + ' L' + (x - 12) + ' ' + (190 - h) + ' M' + (x + 5) + ' ' + (204 - h) + ' L' + (x + 12) + ' ' + (190 - h) + '" stroke="#05060f" stroke-width="3.4" stroke-linecap="round"/></g>'; }
    return W + def('#0a0630', '#000008') + bg + stars +
      '<g class="spark">' + burst(80, 64, 34, '#ff4d8d', 16) + burst(238, 50, 40, '#ffd04a', 18) + burst(160, 96, 26, '#27f3ff', 12) + '</g>' +
      '<text x="160" y="138" text-anchor="middle" font-size="34" font-weight="900" fill="#fff" stroke="#ff2bd6" stroke-width="1.6" style="filter:drop-shadow(0 0 8px #ff2bd6)">2026</text>' +
      '<text x="160" y="160" text-anchor="middle" font-size="15" font-weight="800" letter-spacing="6" fill="#ffd04a">BEAUTY</text>' + crowd + '</svg>';
  }

  /* ---------- son : feux d'artifice / séries (WebAudio) ---------- */
  var ac = null, master = null;
  function actx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); } catch (_) {} } if (ac && ac.state === 'suspended') try { ac.resume(); } catch (_) {} return ac; }
  function noiseBuf(sec) { var c = actx(), n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
  var nb = null;
  function sfxLaunch() {
    var c = actx(); if (!c) return; nb = nb || noiseBuf(2);
    var s = c.createBufferSource(); s.buffer = nb; var f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + 0.8);
  }
  function sfxBoom(p) {
    var c = actx(); if (!c) return; nb = nb || noiseBuf(2); var t = c.currentTime;
    var s = c.createBufferSource(); s.buffer = nb; var f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(140, t + 0.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * p, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + 1.15);
    var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.5);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.55 * p, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.65);
    var n = Math.round(10 + 14 * p);                                  // crépitement
    for (var i = 0; i < n; i++) {
      var tt = t + 0.25 + Math.random() * 1.3, cs = c.createBufferSource(), cg = c.createGain(), cf = c.createBiquadFilter();
      cs.buffer = nb; cf.type = 'highpass'; cf.frequency.value = 2500 + Math.random() * 3000;
      cg.gain.setValueAtTime(0.09 * Math.random() * p + 0.01, tt); cg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.05);
      cs.connect(cf); cf.connect(cg); cg.connect(master); cs.start(tt, Math.random() * 1.5); cs.stop(tt + 0.06);
    }
  }
  function sfxBlip(freqs, dur, type, vol) {
    var c = actx(); if (!c) return; var t = c.currentTime;
    freqs.forEach(function (fr, i) {
      var o = c.createOscillator(), g = c.createGain(), tt = t + i * dur * 0.55; o.type = type || 'square'; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(vol || 0.12, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
      o.connect(g); g.connect(master); o.start(tt); o.stop(tt + dur + 0.02);
    });
  }

  /* ---------- ciel de nuit ---------- */
  var saved = null, stars = null, moon = null;
  function night(on) {
    var E; try { E = Match.ev(); } catch (_) { return; } var sc = E.scene; if (!sc) return;
    if (on && !saved) {
      saved = { bg: sc.background, fogc: sc.fog ? sc.fog.color.clone() : null, lights: [], sky: E.skyGroup ? E.skyGroup.visible : null };
      sc.background = new THREE.Color('#04061a');
      if (sc.fog) sc.fog.color.set('#060a24');
      sc.traverse(function (o) { if (o.isLight) { saved.lights.push([o, o.intensity, o.color.clone()]); o.intensity *= 0.42; o.color.lerp(new THREE.Color('#7f98ff'), 0.5); } });
      if (E.skyGroup) E.skyGroup.visible = false;
      var N = 900, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), c = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var th = Math.random() * 6.283, ph = Math.acos(0.04 + Math.random() * 0.96), r = 160;
        p[i * 3] = r * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = r * Math.cos(ph); p[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
        var w = 0.55 + Math.random() * 0.45, tint = Math.random(); c[i * 3] = w * (0.85 + 0.15 * tint); c[i * 3 + 1] = w * 0.92; c[i * 3 + 2] = w;
      }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true }));
      stars.frustumCulled = false; stars.renderOrder = -5; sc.add(stars);
      moon = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: '#e8efff', fog: false }));
      moon.userData.off = new THREE.Vector3(-70, 85, -120); sc.add(moon);
    } else if (!on && saved) {
      sc.background = saved.bg; if (saved.fogc && sc.fog) sc.fog.color.copy(saved.fogc);
      saved.lights.forEach(function (l) { l[0].intensity = l[1]; l[0].color.copy(l[2]); });
      if (E.skyGroup && saved.sky !== null) E.skyGroup.visible = saved.sky;
      if (stars) { sc.remove(stars); stars.geometry.dispose(); stars = null; } if (moon) { sc.remove(moon); moon.geometry.dispose(); moon = null; }
      saved = null;
    }
  }

  /* ---------- moteur de feux d'artifice (particules GPU additives) ---------- */
  var FW = null, shells = [], timed = [], N = 12000, head = 0;
  var PAL = ['#ff2e4d', '#ff8a1e', '#ffd04a', '#38ff7a', '#27f3ff', '#3a6bff', '#9b5cff', '#ff2bd6', '#ffffff', '#ff7ab8'];
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function fwInit(sc) {
    var g = new THREE.BufferGeometry();
    FW = { P: new Float32Array(N * 3), V: new Float32Array(N * 3), L: new Float32Array(N), ML: new Float32Array(N), S0: new Float32Array(N), C0: new Float32Array(N * 3), C1: new Float32Array(N * 3),
      D: new Float32Array(N), G: new Float32Array(N), TR: new Float32Array(N), GL: new Uint8Array(N), aC: new Float32Array(N * 3), aS: new Float32Array(N), aA: new Float32Array(N) };
    g.setAttribute('position', new THREE.BufferAttribute(FW.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(FW.aC, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(FW.aS, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(FW.aA, 1).setUsage(THREE.DynamicDrawUsage));
    FW.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 400 } },
      vertexShader: 'attribute vec3 color;attribute float size;attribute float alpha;varying vec3 vC;varying float vA;uniform float uScale;void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(size*uScale/-mv.z,0.,90.);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.2);float core=pow(1.-d,7.);gl_FragColor=vec4(vC*a*1.3+vec3(core)*.7,a*vA);}' });
    FW.pts = new THREE.Points(g, FW.mat); FW.pts.frustumCulled = false; FW.pts.renderOrder = 10; FW.geo = g; sc.add(FW.pts); FW.sc = sc;
    for (var i = 0; i < N; i++) FW.L[i] = 0;
  }
  function emit(x, y, z, vx, vy, vz, life, size, c0, c1, drag, grav, trail, glit) {
    var i, k = 0; for (; k < 400; k++) { i = (head + k) % N; if (FW.L[i] <= 0) break; } if (k >= 400) return; head = (i + 1) % N;
    var j = i * 3; FW.P[j] = x; FW.P[j + 1] = y; FW.P[j + 2] = z; FW.V[j] = vx; FW.V[j + 1] = vy; FW.V[j + 2] = vz;
    FW.L[i] = life; FW.ML[i] = life; FW.S0[i] = size * 1.8; FW.D[i] = drag; FW.G[i] = grav; FW.TR[i] = trail || 0; FW.GL[i] = glit ? 1 : 0;
    FW.C0[j] = c0[0]; FW.C0[j + 1] = c0[1]; FW.C0[j + 2] = c0[2]; FW.C1[j] = c1[0]; FW.C1[j + 1] = c1[1]; FW.C1[j + 2] = c1[2];
  }
  function fwUpdate(dt) {
    if (!FW) return; var P = FW.P, V = FW.V, L = FW.L, any = false;
    for (var i = 0; i < N; i++) {
      var l = L[i]; if (l <= 0) { FW.aA[i] = 0; continue; } any = true;
      l -= dt; L[i] = l; var j = i * 3, k = Math.exp(-FW.D[i] * dt);
      V[j] *= k; V[j + 1] = V[j + 1] * k - FW.G[i] * dt; V[j + 2] *= k; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
      var t = 1 - l / FW.ML[i], u = t * t * (3 - 2 * t);
      FW.aC[j] = FW.C0[j] + (FW.C1[j] - FW.C0[j]) * u; FW.aC[j + 1] = FW.C0[j + 1] + (FW.C1[j + 1] - FW.C0[j + 1]) * u; FW.aC[j + 2] = FW.C0[j + 2] + (FW.C1[j + 2] - FW.C0[j + 2]) * u;
      var a = (t < 0.04 ? t / 0.04 : 1) * Math.pow(Math.max(0, 1 - t), 1.15);
      if (FW.GL[i] && t > 0.35) a *= 0.25 + 0.75 * Math.random();
      FW.aA[i] = a; FW.aS[i] = FW.S0[i] * (1 - 0.45 * t);
      if (FW.TR[i] > 0 && Math.random() < FW.TR[i] * dt) emit(P[j], P[j + 1], P[j + 2], (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2 - 0.6, (Math.random() - .5) * 1.2, 0.5 + Math.random() * 0.45, FW.S0[i] * 0.55,
        [FW.aC[j], FW.aC[j + 1], FW.aC[j + 2]], [FW.aC[j] * 0.7, FW.aC[j + 1] * 0.35, FW.aC[j + 2] * 0.2], 2.4, 2.2, 0, 0);
    }
    var g = FW.geo; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = g.attributes.alpha.needsUpdate = true;
    FW.pts.visible = any;
  }
  function alive() { if (!FW) return 0; var c = 0; for (var i = 0; i < N; i += 7) if (FW.L[i] > 0) c++; return c * 7; }

  var camB = { f: new THREE.Vector3(0, 0, -1), r: new THREE.Vector3(1, 0, 0), p: new THREE.Vector3() };
  function camBasis(cam) { var f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize(); camB.f.copy(f); camB.r.set(-f.z, 0, f.x); camB.p.copy(cam.position); }
  function dirsSphere(n) { var o = [], ga = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), th = i * ga + Math.random() * 0.2; o.push([Math.cos(th) * r, y, Math.sin(th) * r]); } return o; }
  function pick() { return PAL[Math.floor(Math.random() * PAL.length)]; }
  function hot(c) { return [Math.min(1, c[0] * 0.55 + 0.45), Math.min(1, c[1] * 0.55 + 0.45), Math.min(1, c[2] * 0.55 + 0.45)]; }

  function burst(type, x, y, z, p) {
    var ca = col(pick()), cb = col(pick()), gold = col('#ffb43a'), white = col('#ffffff'), dark = [0.35, 0.05, 0.02];
    var i, d, s, v, n;
    if (type === 'peony' || type === 'chrys') {
      n = Math.round((type === 'chrys' ? 210 : 170) * (0.7 + p * 0.4)); d = dirsSphere(n);
      for (i = 0; i < n; i++) { s = (15 + Math.random() * 7) * p * (type === 'chrys' ? 1.05 : 1); var c = i % 2 ? ca : cb; emit(x, y, z, d[i][0] * s, d[i][1] * s, d[i][2] * s, 1.8 + Math.random() * 1.1, 2.6 * p, hot(c), c, 1.55, 6.5, type === 'chrys' ? 3 : 0, Math.random() < 0.25); }
    } else if (type === 'willow') {
      n = Math.round(110 * (0.7 + p * 0.5)); d = dirsSphere(n);
      for (i = 0; i < n; i++) { s = (10 + Math.random() * 8) * p; emit(x, y, z, d[i][0] * s, d[i][1] * s * 0.9 + 3, d[i][2] * s, 3.4 + Math.random() * 1.4, 2.5 * p, hot(gold), dark, 1.15, 5.2, 6, true); }
    } else if (type === 'ring') {
      var nx = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .2, Math.random() - .5).normalize(), u = new THREE.Vector3(0, 1, 0).cross(nx).normalize(), w = nx.clone().cross(u);
      n = Math.round(96 * (0.7 + p * 0.4));
      for (i = 0; i < n; i++) { var a = i / n * 6.283, cc = Math.cos(a), ss = Math.sin(a); s = 19 * p; emit(x, y, z, (u.x * cc + w.x * ss) * s, (u.y * cc + w.y * ss) * s, (u.z * cc + w.z * ss) * s, 1.9 + Math.random() * 0.4, 2.8 * p, hot(ca), ca, 1.4, 3.2, 2, false); }
      for (i = 0; i < 46; i++) { d = dirsSphere(46)[i]; s = (4 + Math.random() * 6) * p; emit(x, y, z, d[0] * s, d[1] * s, d[2] * s, 1.4, 2.2 * p, hot(white), cb, 1.6, 4, 0, true); }
    } else if (type === 'heart') {
      n = Math.round(130 * (0.8 + p * 0.3)); var rx = camB.r, sk = 0.86 * p;
      for (i = 0; i < n; i++) { var t = i / n * 6.283, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); emit(x, y, z, rx.x * hx * sk, hy * sk * 0.95, rx.z * hx * sk, 2.1 + Math.random() * 0.4, 3.1 * p, hot(col('#ff4f9a')), col('#ff1f5a'), 1.9, 1.2, 0, false); }
    } else if (type === 'palm') {
      var arms = 9;
      for (var a2 = 0; a2 < arms; a2++) { var th = a2 / arms * 6.283 + Math.random() * 0.2, el = 0.55 + Math.random() * 0.4; for (i = 0; i < 12; i++) { s = (13 + i * 0.9) * p; emit(x, y, z, Math.cos(th) * Math.cos(el) * s, Math.sin(el) * s * 0.9 + 4, Math.sin(th) * Math.cos(el) * s, 2.9 + Math.random() * 0.5, 3.1 * p, hot(gold), dark, 1.35, 6, 7, true); } }
    } else if (type === 'crackle') {
      n = 140; d = dirsSphere(n);
      for (i = 0; i < n; i++) { s = (10 + Math.random() * 9) * p; emit(x, y, z, d[i][0] * s, d[i][1] * s, d[i][2] * s, 1.5 + Math.random() * 0.8, 2.5 * p, hot(white), ca, 1.7, 6, 0, true); }
      timed.push({ t: now() + 1.0, f: function () { for (var q = 0; q < 26; q++) { var r = (3 + Math.random() * 12) * p, dd = dirsSphere(1)[0]; mini(x + dd[0] * r * 1.4, y + dd[1] * r * 1.4 - 3, z + dd[2] * r * 1.4); } } });
    }
    if (type !== 'heart' && type !== 'ring') { for (i = 0; i < 18; i++) { d = dirsSphere(18)[i]; emit(x, y, z, d[0] * 3, d[1] * 3, d[2] * 3, 0.5, 4.2 * p, white, ca, 5, 0, 0, false); } }
    else emit(x, y, z, 0, 0, 0, 0.45, 5 * p, white, ca, 5, 0, 0, false);
    flash(ca, 0.07 + 0.08 * p); sfxBoom(Math.min(1.4, p));
  }
  function mini(x, y, z) { var d = dirsSphere(9); for (var i = 0; i < 9; i++) emit(x, y, z, d[i][0] * 5, d[i][1] * 5, d[i][2] * 5, 0.45 + Math.random() * 0.3, 1.6, [1, 1, 1], [1, 0.8, 0.5], 3, 2, 0, true); }
  var flEl = null;
  function flash(c, a) { if (!flEl) return; flEl.style.background = 'radial-gradient(ellipse at 50% 30%, rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ') 0%, transparent 70%)'; flEl.style.transition = 'none'; flEl.style.opacity = Math.min(0.32, a); void flEl.offsetWidth; flEl.style.transition = 'opacity .7s ease-out'; flEl.style.opacity = 0; }
  function now() { return performance.now() / 1000; }

  var slot = 0, SLOTS = [-0.75, 0.3, -0.25, 0.75, 0.05, -0.55, 0.55, -0.05, 0.4, -0.4];
  function launch(type, p, T, slotAng) {
    if (!FW) return; var cam = FW.cam; camBasis(cam);
    var ang = (slotAng !== undefined ? slotAng : SLOTS[slot++ % SLOTS.length]) + (Math.random() - .5) * 0.2, dist = 82 + Math.random() * 38;
    cam.updateMatrixWorld(); var rv = new THREE.Vector3(Math.max(-0.86, Math.min(0.86, ang * 1.15)), 0.4 + Math.random() * 0.42, 0.5).unproject(cam).sub(cam.position).normalize();
    var ax = cam.position.x + rv.x * dist, az = cam.position.z + rv.z * dist, ay = cam.position.y + rv.y * dist;
    shells.push({ x0: ax + (Math.random() - .5) * 14, y0: ay - 62 - Math.random() * 20, z0: az + (Math.random() - .5) * 14, x1: ax, y1: ay, z1: az, t0: now(), T: Math.max(0.2, T), type: type, p: p, ph: Math.random() * 6 });
    sfxLaunch();
  }
  function shellsUpdate(dt) {
    var t = now(), gold = col('#ffcf6a'), hotc = col('#fff4cf');
    for (var i = shells.length - 1; i >= 0; i--) {
      var s = shells[i], k = Math.min(1, (t - s.t0) / s.T), e = 1 - Math.pow(1 - k, 2.2);
      var x = s.x0 + (s.x1 - s.x0) * e + Math.sin(k * 9 + s.ph) * 0.5, y = s.y0 + (s.y1 - s.y0) * e, z = s.z0 + (s.z1 - s.z0) * e;
      emit(x, y, z, 0, 0, 0, 0.07, 5.2, hotc, gold, 1, 0, 0, false);
      for (var q = 0; q < 2; q++) emit(x, y, z, (Math.random() - .5) * 2.4, -3 - Math.random() * 3, (Math.random() - .5) * 2.4, 0.5 + Math.random() * 0.45, 2.1, gold, [0.5, 0.15, 0.03], 2.6, 3, 0, true);
      if (k >= 1) { shells.splice(i, 1); burst(s.type, s.x1, s.y1, s.z1, s.p); }
    }
    for (var m = timed.length - 1; m >= 0; m--) if (timed[m].t <= t) { var fn = timed[m].f; timed.splice(m, 1); try { fn(); } catch (_) {} }
  }
  var T1 = ['peony', 'ring', 'crackle'], T2 = ['chrys', 'ring', 'heart', 'willow', 'peony', 'palm', 'crackle'], T3 = ['willow', 'palm', 'chrys', 'heart', 'crackle'];
  function fire(level, T) {
    if (shells.length > 14 || alive() > 9200) return;
    var r = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    if (level <= 1) launch(r(T1), 0.78, T);
    else if (level === 2) launch(r(T2), 1.0, T);
    else { launch(r(T3), 1.35, T); if (Math.random() < 0.45) launch(r(T2), 1.05, T + 0.05); bigCount++; if (bigCount % 8 === 0) { launch('palm', 1.2, T + 0.1, -0.7); launch('heart', 1.2, T + 0.12, 0.7); launch('willow', 1.4, T + 0.08, 0); } }
  }
  var bigCount = 0;

  /* ---------- chargement des sons intégrés (beauty-a-*.js / beauty-crowd.js) ---------- */
  var JSQ = {};
  function loadJs(src, cb) { if (JSQ[src]) { JSQ[src].push(cb); return; } JSQ[src] = [cb]; var s = document.createElement('script'); s.src = src; var done = function (ok) { var l = JSQ[src]; delete JSQ[src]; l.forEach(function (f) { try { f(ok); } catch (_) {} }); }; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); }
  function ensureTrack(slug, cb) { window.BEAUTY_AUDIO = window.BEAUTY_AUDIO || {}; if (BEAUTY_AUDIO[slug]) return cb(); loadJs('beauty-a-' + slug + '.js', function () { cb(); }); }
  function trackSrc(slug) { return (window.BEAUTY_AUDIO && BEAUTY_AUDIO[slug]) || ('beauty-' + slug + '.mp3'); }
  function ensureCrowd(cb) { if (window.BEAUTY_CROWD) return cb(); loadJs('beauty-crowd.js', function () { cb(); }); }
  function crowdSrc(n) { return (window.BEAUTY_CROWD && BEAUTY_CROWD[n]) || ('beauty-crowd-' + n + '.mp3'); }
  function prime() { if (!queue.length) shuffle(); ensureTrack(TRACKS[queue[0]][0], function () {}); ensureCrowd(function () {}); try { actx(); } catch (_) {} }

  /* ---------- musique + battements ---------- */
  var music = null, trk = null, bi = 0, queue = [], playedIds = {}, synth = { t: 0, next: 0 }, crowd = {}, musicFailed = false, beats = null;
  function shuffle() { queue = TRACKS.map(function (x, i) { return i; }); for (var i = queue.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = queue[i]; queue[i] = queue[j]; queue[j] = t; } }
  /* La musique passe par WebAudio (comme la musique des équipements) : pas de lecteur, pas de pause possible,
     ni par la touche média du téléphone/clavier, ni par la notification du navigateur. Elle ne s'arrête qu'à la fin de la partie. */
  var DEC = {}, DECQ = {};
  function b64buf(uri) { var s = atob(uri.slice(uri.indexOf(',') + 1)), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  function decodeTrack(slug, cb) {
    if (DEC[slug]) return cb(DEC[slug]); if (DECQ[slug]) { DECQ[slug].push(cb); return; } DECQ[slug] = [cb];
    ensureTrack(slug, function () {
      var c = actx(), fin = function (b) { var l = DECQ[slug]; delete DECQ[slug]; if (b) DEC[slug] = b; l.forEach(function (f) { try { f(b); } catch (_) {} }); };
      if (!c) return fin(null);
      var done = false, ab; try { ab = b64buf(trackSrc(slug)); } catch (_) { return fin(null); }
      var ok = function (b) { if (!done) { done = true; fin(b); } }, ko = function () { if (!done) { done = true; fin(null); } };
      try { var pr = c.decodeAudioData(ab, ok, ko); if (pr && pr.then) pr.then(ok, ko); } catch (_) { ko(); }
    });
  }
  function stopMusic() { if (!music) return; var m = music; music = null; m.dead = true; try { m.src.onended = null; m.src.stop(); } catch (_) {} try { m.src.disconnect(); m.gain.disconnect(); } catch (_) {} }
  function nextTrack() {
    if (!queue.length) shuffle(); var ti = queue.shift(), tr = TRACKS[ti]; trk = tr; bi = 0;
    beats = window.BEAUTY_BEATS && BEAUTY_BEATS[tr[0]] || null;
    stopMusic(); showNow(tr[1]);
    decodeTrack(tr[0], function (buf) {
      if (!live || trk !== tr) return; var c = actx();
      if (!buf || !c) { musicFailed = true; return; }
      var src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.value = vol; src.connect(g); g.connect(c.destination);
      var m = { src: src, gain: g, t0: c.currentTime + 0.05, dead: false }; music = m;
      src.onended = function () { if (live && !m.dead) { m.dead = true; delete DEC[tr[0]]; nextTrack(); } };
      src.start(m.t0);
      var pre = function () { if (!live || m.dead) return; if (!queue.length) shuffle(); decodeTrack(TRACKS[queue[0]][0], function () {}); };   // prépare la suivante
      setTimeout(pre, Math.max(1000, (buf.duration - 35) * 1000));
    });
  }
  var vol = 0.85;
  function setVol(v) { vol = v; if (music) try { music.gain.gain.value = Math.max(0, Math.min(1, v)); } catch (_) {} }
  function mtime() { if (!music || !ac || ac.state !== 'running') return -1; var t = ac.currentTime - music.t0; return t > 0 ? t : -1; }
  function beatLoop(dt) {
    var mt = mtime();
    if (mt >= 0 && beats) {
      var tt = beats.t, st = beats.s, LEAD = 0.72;
      while (bi < tt.length && tt[bi] / 100 < mt - 0.2) bi++;                    // saute le passé
      while (bi < tt.length && tt[bi] / 100 <= mt + LEAD) { var T = tt[bi] / 100 - mt, lv = +st[bi]; if (finale) lv = Math.min(3, lv + 1); fire(lv, Math.max(0.25, T)); bi++; }
    } else if (mt < 0 || !beats) {                                                  // pas de musique chargée : métronome de secours
      synth.t += dt; if (synth.t >= synth.next) { synth.next = synth.t + 0.55 + Math.random() * 0.3; fire(Math.random() < 0.2 ? 3 : Math.random() < 0.5 ? 2 : 1, 0.7); }
    }
    if (finale && now() > finNext) { finNext = now() + 0.32; launch(['chrys', 'peony', 'willow', 'ring'][Math.floor(Math.random() * 4)], 1.15, 0.45); }
  }
  var finale = false, finNext = 0;

  /* ---------- interface : intro, musique en cours, flash ---------- */
  var root = null;
  function build() {
    if (root) root.remove(); root = document.createElement('div'); root.id = 'bx';
    root.innerHTML = '<div id="bx-flash"></div><div id="bx-vig"></div><div id="bx-intro"><small>ÉVÉNEMENT</small><b>2026</b><em>BEAUTY</em><span>🎆 Pas d’équipement musical · 4 min 30</span></div>' +
      '<div id="bx-now"></div><div id="bx-streak"></div><div id="bx-feed"></div><div id="bx-count"></div><div id="bx-crowd"></div>';
    document.body.appendChild(root); flEl = $('bx-flash');
    var cr = ''; for (var i = 0; i < 22; i++) cr += '<i class="bxc" style="--x:' + (i * 4.6 - 2).toFixed(1) + '%;--h:' + (44 + (i * 37) % 30) + 'px;--d:' + ((i * 53) % 700) + 'ms;--s:' + (0.85 + (i % 4) * 0.1) + '"><b></b><u></u><s></s><s class="r"></s></i>';
    $('bx-crowd').innerHTML = cr;
    setTimeout(function () { var e = $('bx-intro'); if (e) e.classList.add('out'); }, 5600);
  }
  function showNow(name) { var e = $('bx-now'); if (!e) return; e.innerHTML = '<span class="eq"><i></i><i></i><i></i><i></i></span> ' + name.replace(/</g, '&lt;'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  /* ---------- séries d'éliminations ---------- */
  var seen = null, chain = {}, spree = {}, wasAlive = {};
  var LAB = { 2: ['DOUBLE KILL', '#ffd04a'], 3: ['TRIPLE KILL', '#ff9a2e'], 4: ['QUADRA KILL', '#ff5c3a'], 5: ['PENTA KILL', '#ff2e4d'], 6: ['MEGA KILL', '#ff2bd6'], 7: ['MONSTER KILL', '#9b5cff'], 8: ['LÉGENDAIRE', '#27f3ff'] };
  function fid(f, i) { if (!f._bx) f._bx = ++uid; return f._bx; }
  var uid = 0;
  function killsLoop() {
    var E; try { E = Match.ev(); } catch (_) { return; } if (!E.fighters) return; var me = E.getPlayer && E.getPlayer(), t = now();
    E.fighters.forEach(function (f, i) {
      var id = fid(f, i), k = f.kills || 0, was = seen[id] === undefined ? k : seen[id];
      if (wasAlive[id] && !f.alive) spree[id] = 0; wasAlive[id] = f.alive;
      for (var q = was; q < k; q++) onKill(f, id, t, f === me || f.isPlayer);
      seen[id] = k;
    });
  }
  function onKill(f, id, t, mine) {
    var c = chain[id]; c = (c && t - c.t < 7) ? { n: c.n + 1, t: t } : { n: 1, t: t }; chain[id] = c; spree[id] = (spree[id] || 0) + 1;
    if (c.n >= 2) {
      var L = LAB[Math.min(8, c.n)];
      if (mine) { streakBanner(L[0], L[1], c.n, spree[id]); sfxBlip([440 + c.n * 60, 554 + c.n * 70, 659 + c.n * 80, 880 + c.n * 90].slice(0, Math.min(4, c.n + 1)), 0.18, 'square', 0.1); if (c.n >= 3 && FW) { fire(3, 0.45); } }
      else feedChip(f.name, L[0], L[1]);
    } else if (mine) sfxBlip([660], 0.1, 'triangle', 0.08);
    var s = spree[id]; if ([5, 8, 12, 16, 20].indexOf(s) >= 0) { if (mine) { streakBanner('EN SÉRIE ×' + s, '#27f3ff', 0, s, true); sfxBlip([523, 659, 784, 1046], 0.2, 'sawtooth', 0.07); } else feedChip(f.name, '🔥 série ×' + s, '#27f3ff'); }
  }
  function streakBanner(txt, color, n, sp, sub) {
    var e = $('bx-streak'); if (!e) return;
    e.innerHTML = '<div class="bxs" style="--c:' + color + ';--n:' + Math.min(8, n || 4) + '"><b>' + txt + '</b><small>' + (sub ? 'Aucune élimination subie' : n + ' éliminations enchaînées' + (sp > n ? ' · série de ' + sp : '')) + '</small></div>';
    var b = e.firstChild; setTimeout(function () { if (b && b.parentNode) b.classList.add('out'); }, 1900); setTimeout(function () { if (b && b.parentNode) b.remove(); }, 2400);
  }
  function feedChip(name, txt, color) {
    var e = $('bx-feed'); if (!e) return; var d = document.createElement('div'); d.className = 'bxf'; d.style.setProperty('--c', color);
    d.innerHTML = '<b>' + String(name || '?').replace(/</g, '&lt;') + '</b> ' + txt; e.appendChild(d); while (e.children.length > 3) e.firstChild.remove(); setTimeout(function () { d.classList.add('out'); }, 2600); setTimeout(function () { d.remove(); }, 3100);
  }

  /* ---------- compte à rebours de foule (10 dernières secondes) ---------- */
  var lastSec = -1;
  function countdown(sec) {
    if (sec === lastSec) return; lastSec = sec;
    if (sec <= 10 && sec >= 1) {
      if (!finale) { finale = true; setVol(0.42); $('bx-crowd').classList.add('on'); root.classList.add('fin'); }
      var e = $('bx-count'); e.innerHTML = '<div class="bxn n' + (sec > 6 ? 'a' : sec > 3 ? 'b' : 'c') + '"><i></i><b>' + sec + '</b></div>'; if (sec === 10) e.dataset.cap = 'FIN DANS';
      var cl = crowd[sec]; if (cl) { try { cl.currentTime = 0; cl.volume = 0.32; var pr = cl.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (_) {} }
      sfxBlip([sec <= 3 ? 880 : 660], 0.16, 'square', 0.035); flash(col(sec <= 3 ? '#ff2e4d' : '#27f3ff'), 0.16);
      for (var i = 0; i < (sec <= 3 ? 3 : 1); i++) launch(['chrys', 'peony', 'ring'][i % 3], 1.1, 0.4 + i * 0.07);
    } else if (sec === 0) {
      var c0 = crowd[0]; if (c0) { try { c0.currentTime = 0; c0.volume = 0.6; var p0 = c0.play(); if (p0 && p0.catch) p0.catch(function () {}); } catch (_) {} }
      var e0 = $('bx-count'); if (e0) e0.innerHTML = '<div class="bxn nd"><b>🎆</b></div>';
      ['willow', 'palm', 'chrys', 'heart', 'willow', 'ring', 'crackle'].forEach(function (t, i) { launch(t, 1.5, 0.35 + i * 0.06, SLOTS[i]); });
    }
  }

  /* ---------- boucle principale ---------- */
  var raf = 0, last = 0, ivK = 0;
  function frame() {
    if (!live) return; raf = requestAnimationFrame(frame);
    var t = now(), dt = Math.min(0.05, t - last || 0.016); last = t;
    var E; try { E = Match.ev(); } catch (_) { return; }
    if (!FW && E.scene) { fwInit(E.scene); }
    if (FW) {
      FW.cam = E.camera; var h = E.renderer && E.renderer.domElement ? E.renderer.domElement.height : 600; FW.mat.uniforms.uScale.value = h * 0.62;
      if (stars) stars.position.copy(E.camera.position); if (moon) moon.position.copy(E.camera.position).add(moon.userData.off);
      if (!E.running) { /* pause : on laisse figer */ } else { beatLoop(dt); }
      shellsUpdate(dt); fwUpdate(dt);
    }
    var sec = Math.ceil(E.timeLeft); if (E.running && sec <= 10) countdown(Math.max(0, sec));
  }
  function startLive() {
    if (live) return; live = true; document.body.classList.add('bx-live');
    build(); finale = false; lastSec = -1; chain = {}; spree = {}; wasAlive = {}; seen = {}; shells = []; timed = []; bigCount = 0; slot = Math.floor(Math.random() * 6);
    BAN.forEach(function (id) { var b = $('ability-' + id); if (b) b.style.display = 'none'; });
    try { AudioEngine.stopCombatMusic(); } catch (_) {}
    actx(); ensureCrowd(function () { if (!live) return; for (var i = 0; i <= 10; i++) { var a = new Audio(crowdSrc(i)); a.preload = 'auto'; crowd[i] = a; } });
    night(true);
    var pre = function () { if (!window.BEAUTY_BEATS) return false; return true; };
    if (!pre()) { var s = document.createElement('script'); s.src = 'beauty-beats.js'; s.onload = function () { if (live && trk) beats = BEAUTY_BEATS[trk[0]] || null; }; document.head.appendChild(s); }
    musicFailed = false; synth = { t: 0, next: 1.2 }; setVol(0.85); nextTrack();
    var resume = function () { actx(); };
    document.addEventListener('pointerdown', resume, { once: true });
    last = now(); raf = requestAnimationFrame(frame); ivK = setInterval(killsLoop, 130);
  }
  function stopLive() {
    if (!live) return; live = false; cancelAnimationFrame(raf); clearInterval(ivK); document.body.classList.remove('bx-live');
    stopMusic(); DEC = {};
    Object.keys(crowd).forEach(function (k) { if (k !== '0') try { crowd[k].pause(); } catch (_) {} }); crowd = {};
    night(false);
    if (FW) { try { FW.sc.remove(FW.pts); FW.geo.dispose(); FW.mat.dispose(); } catch (_) {} FW = null; }
    shells = []; timed = []; if (root) { root.remove(); root = null; } finale = false;
  }

  /* ---------- branchements ---------- */
  var wrapped = false;
  function wrapRetired() {
    if (wrapped || !window.TrugoEv) return; wrapped = true; var o = TrugoEv.retired;
    TrugoEv.retired = function (t) { return (live && BAN.indexOf(t) >= 0) || o.apply(this, arguments); };
  }
  function wrapAudio() { try { if (AudioEngine._bx) return; AudioEngine._bx = 1; var o = AudioEngine.startCombatMusic; AudioEngine.startCombatMusic = function () { if (live) return; return o.apply(this, arguments); }; } catch (_) {} }
  document.addEventListener('trugo:match-start', function (e) {
    var d = e.detail || {}; wrapRetired(); wrapAudio();
    if (selected() && d.mode === 'frappe' && !d.ranked) { wrapRetired(); startLive(); } else stopLive();
  });
  document.addEventListener('trugo:match-end', function () { if (live && finale && crowd[0]) { try { crowd[0].currentTime = 0; crowd[0].volume = 0.6; var p0 = crowd[0].play(); if (p0 && p0.catch) p0.catch(function () {}); } catch (_) {} } stopLive(); });
  setTimeout(wrapRetired, 1500); setTimeout(wrapAudio, 1500);

  window.TrugoBeauty = {
    active: active, selected: selected, modeCards: modeCards, scene: scene, ban: BAN,
    dur: function () { return selected() ? DUR : 0; },
    select: function (on) { ls(KEY, on ? '1' : null); if (on && active()) prime(); },
    isLive: function () { return live; },
    _dbg: function () { return { t: mtime(), trk: trk && trk[0], bi: bi, failed: musicFailed, shells: shells.length, alive: alive(), vol: music && music.gain.gain.value, paused: !music }; }, _fire: function (lv) { if (FW) fire(lv, 0.5); }, _count: countdown, _launch: launch, _kill: onKill
  };
})();
