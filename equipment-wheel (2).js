/* CSS embarqué : les roues restent stylées même si equipment-wheel.css ne se charge pas (cache / fichier absent) */
(function(){try{if(document.getElementById("ew-css-embed"))return;var st=document.createElement("style");st.id="ew-css-embed";st.textContent="/* TRUGO - equipment-wheel.css : panneau Equipement en roulettes de casino */\n#panel-equipment.ew-on .equipment-list,\n#panel-equipment.ew-on .equipment-intro,\n#panel-equipment.ew-on .equipment-count{display:none!important}\n#panel-equipment.ew-on .equipment-panel{max-width:560px}\n\n.ew-root{--ew-gold:#ffd56b;--ew-gold-d:#b8791b;--ew-red:#b3122b;user-select:none;-webkit-user-select:none}\n.ew-hint{margin:.1rem 0 .9rem;text-align:center;font-size:.85rem;color:var(--text-dim,#93a3b5)}\n.ew-hint b{color:var(--gold-soft,#ffd58a);font-weight:600}\n.ew-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px;align-items:start}\n.ew-wheel:first-child{grid-column:1/-1;width:min(100%,320px);justify-self:center}\n\n.ew-plaque{display:flex;align-items:center;justify-content:center;gap:.4rem;margin:0 auto -9px;position:relative;z-index:3;width:max-content;max-width:92%;\n  padding:.18rem .85rem;border-radius:99px;font:700 .72rem/1.3 var(--font-display,'Rajdhani',sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#2a1403;\n  background:linear-gradient(#ffe9a8,#e0a93a);box-shadow:0 3px 8px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.7)}\n.ew-frame{position:relative;padding:7px;border-radius:24px;\n  background:linear-gradient(145deg,#ffe28a,#b8791b 42%,#ffd66b 58%,#7d4a0c);\n  box-shadow:0 10px 26px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.6),0 0 22px rgba(255,170,40,.18)}\n.ew-frame::after{content:\"\";position:absolute;inset:2.5px;border-radius:22px;border:2px dotted rgba(255,255,255,.8);pointer-events:none;opacity:.85}\n.ew-wheel.spin .ew-frame::after{animation:ewBlink .28s steps(2) infinite}\n.ew-wheel.spin .ew-frame{box-shadow:0 10px 26px rgba(0,0,0,.55),0 0 30px rgba(255,190,60,.55)}\n@keyframes ewBlink{50%{border-color:rgba(255,80,80,.95);opacity:1}}\n\n.ew-win{position:relative;height:var(--ew-h,230px);border-radius:17px;overflow:hidden;touch-action:none;cursor:grab;outline:none;\n  background:linear-gradient(#150811,#2e1020 50%,#150811);\n  box-shadow:inset 0 0 0 2px rgba(0,0,0,.65),inset 0 10px 24px rgba(0,0,0,.75),inset 0 -10px 24px rgba(0,0,0,.75)}\n.ew-win:active{cursor:grabbing}\n.ew-win:focus-visible{box-shadow:inset 0 0 0 2px rgba(0,0,0,.65),0 0 0 3px var(--teal,#45d6c4)}\n.ew-wheel.small .ew-win{--ew-h:190px}\n.ew-band{position:absolute;left:0;right:0;top:50%;height:var(--ew-row,58px);transform:translateY(-50%);pointer-events:none;z-index:1;\n  background:linear-gradient(90deg,rgba(255,200,80,.04),rgba(255,200,80,.2),rgba(255,200,80,.04));\n  border-top:2px solid rgba(255,213,107,.85);border-bottom:2px solid rgba(255,213,107,.85)}\n.ew-ptr{position:absolute;top:50%;width:0;height:0;transform:translateY(-50%);z-index:4;pointer-events:none;border-style:solid}\n.ew-ptr.l{left:0;border-width:9px 0 9px 11px;border-color:transparent transparent transparent #ff3b57;filter:drop-shadow(0 0 4px rgba(255,59,87,.8))}\n.ew-ptr.r{right:0;border-width:9px 11px 9px 0;border-color:transparent #ff3b57 transparent transparent;filter:drop-shadow(0 0 4px rgba(255,59,87,.8))}\n.ew-shade{position:absolute;left:0;right:0;height:36%;pointer-events:none;z-index:3}\n.ew-shade.t{top:0;background:linear-gradient(#0c0409,rgba(12,4,9,0))}\n.ew-shade.b{bottom:0;background:linear-gradient(rgba(12,4,9,0),#0c0409)}\n.ew-gloss{position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(100deg,rgba(255,255,255,.1),rgba(255,255,255,0) 28%,rgba(255,255,255,0) 72%,rgba(255,255,255,.05))}\n\n.ew-it{position:absolute;left:50%;top:50%;width:90%;height:var(--ew-row,58px);display:flex;align-items:center;justify-content:center;gap:.6rem;\n  will-change:transform,opacity;color:#c9b9bf;font:700 1rem/1.1 var(--font-display,'Rajdhani',sans-serif);letter-spacing:.03em;white-space:nowrap}\n.ew-it .ic{font-size:1.9rem;line-height:1;flex:none;filter:saturate(.8)}\n.ew-it .nm{overflow:hidden;text-overflow:ellipsis;max-width:62%}\n.ew-wheel.small .ew-it{gap:.4rem;font-size:.9rem}\n.ew-wheel.small .ew-it .ic{font-size:1.55rem}\n.ew-it.center{color:#fff1c2}\n.ew-it.center .ic{filter:none;text-shadow:0 0 14px var(--c,#ffd56b),0 0 28px var(--c,#ffd56b)}\n.ew-it.taken .nm{opacity:.55}\n.ew-it.taken .ic{opacity:.45}\n.ew-it .tk{position:absolute;right:0;top:50%;transform:translateY(-50%);font:700 .58rem/1 var(--font-body,Inter,sans-serif);letter-spacing:.05em;padding:.18rem .35rem;border-radius:6px;background:rgba(255,255,255,.1);color:#d9c7ce}\n.ew-wheel.small .ew-it .tk{display:none}\n\n.ew-nav{position:absolute;left:50%;transform:translateX(-50%);z-index:6;width:34px;height:20px;border:0;border-radius:8px;cursor:pointer;padding:0;\n  background:rgba(0,0,0,.35);color:#ffd56b;font-size:.7rem;line-height:1;display:flex;align-items:center;justify-content:center}\n.ew-nav:hover{background:rgba(255,213,107,.2)}\n.ew-nav.up{top:5px}.ew-nav.dn{bottom:5px}\n\n.ew-info{margin-top:.55rem;text-align:center;min-height:4.4em}\n.ew-info b{display:block;font:700 1.05rem/1.15 var(--font-display,'Rajdhani',sans-serif);color:var(--gold-soft,#ffd58a);letter-spacing:.03em}\n.ew-info small{display:block;margin-top:.15rem;font-size:.74rem;line-height:1.35;color:var(--text-dim,#93a3b5)}\n.ew-wheel.small .ew-info small{font-size:.68rem}\n\n.ew-actions{display:flex;gap:.6rem;justify-content:center;margin:1rem 0 .3rem}\n.ew-draw{flex:1;max-width:260px;border:0;border-radius:14px;padding:.75rem 1rem;cursor:pointer;font:700 1rem/1 var(--font-display,'Rajdhani',sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#2a1403;\n  background:linear-gradient(#ffe28a,#e0a02f);box-shadow:0 6px 0 #8a5410,0 10px 18px rgba(0,0,0,.45);transition:transform .08s,box-shadow .08s}\n.ew-draw:active{transform:translateY(4px);box-shadow:0 2px 0 #8a5410,0 4px 10px rgba(0,0,0,.45)}\n.ew-draw[disabled]{opacity:.6;cursor:default}\n.ew-snd{width:46px;border:1px solid var(--panel-border,#232f3d);border-radius:14px;background:var(--panel,#131a23);color:var(--text,#eaf0f6);cursor:pointer;font-size:1.1rem}\n.ew-chips{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;margin:.7rem 0 .2rem}\n.ew-chip{display:inline-flex;align-items:center;gap:.3rem;padding:.25rem .6rem;border-radius:99px;font-size:.76rem;background:rgba(255,213,107,.1);border:1px solid rgba(255,213,107,.35);color:var(--gold-soft,#ffd58a)}\n@media (max-width:380px){.ew-wheel.small .ew-it .nm{max-width:56%}.ew-wheel.small .ew-it{font-size:.8rem}}\n@media (prefers-reduced-motion:reduce){.ew-wheel.spin .ew-frame::after{animation:none}}\n.ew-it .tk:empty{display:none}\n\n/* ===== animations v2 ===== */\n.ew-land .ew-frame{animation:ewGlow .65s ease-out}\n.ew-land .ew-it.center .ic{animation:ewPopIc .6s cubic-bezier(.2,1.6,.4,1)}\n@keyframes ewGlow{0%{box-shadow:0 0 0 0 var(--land,#fff)}35%{box-shadow:0 0 28px 6px var(--land,#fff),inset 0 0 22px var(--land,#fff)}100%{box-shadow:0 0 0 0 transparent}}\n@keyframes ewPopIc{0%{transform:scale(.6) rotate(-14deg)}60%{transform:scale(1.35) rotate(8deg)}100%{transform:none}}\n.ew-root{position:relative}\n.ew-conf{position:absolute;left:50%;top:38%;width:0;height:0;pointer-events:none;z-index:6}\n.ew-conf i{position:absolute;width:7px;height:11px;border-radius:2px;opacity:0;animation:ewConf 1.1s cubic-bezier(.15,.8,.3,1) forwards}\n@keyframes ewConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),calc(var(--y) + 90px)) rotate(var(--r))}}\n.ew-draw:not(:disabled){animation:ewDrawPulse 2.2s ease-in-out infinite}\n@keyframes ewDrawPulse{50%{box-shadow:0 0 22px rgba(255,200,60,.75)}}\n.ability-btn{--efx:#45d6c4;transition:transform .15s,filter .3s}\n.ability-btn:not(.used){box-shadow:0 0 0 1px color-mix(in srgb,var(--efx) 70%,transparent),0 0 14px color-mix(in srgb,var(--efx) 55%,transparent);animation:ewReady 2.4s ease-in-out infinite}\n.ability-btn:not(.used):active{transform:scale(.9)}\n.ability-btn.used{filter:grayscale(.85) brightness(.6)}\n@keyframes ewReady{50%{box-shadow:0 0 0 1px var(--efx),0 0 26px var(--efx)}}\n.ew-fx{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden}\n.ew-fx-vig{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,transparent 38%,color-mix(in srgb,var(--c) 55%,transparent) 100%);animation:ewVig 1s ease-out forwards}\n@keyframes ewVig{0%{opacity:0}18%{opacity:1}100%{opacity:0}}\n.ew-fx-big{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:.2rem;animation:ewBig 1.1s cubic-bezier(.2,1.4,.4,1) forwards}\n.ew-fx-big span{font-size:4.2rem;filter:drop-shadow(0 0 18px var(--c)) drop-shadow(0 0 6px #fff)}\n.ew-fx-big b{font:800 1.5rem/1 var(--font-display,Rajdhani,sans-serif);letter-spacing:.22em;text-transform:uppercase;color:#fff;text-shadow:0 0 6px var(--c),0 0 18px var(--c),0 0 34px var(--c)}\n@keyframes ewBig{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}25%{transform:translate(-50%,-50%) scale(1.15);opacity:1}70%{transform:translate(-50%,-58%) scale(1);opacity:1}100%{transform:translate(-50%,-80%) scale(.9);opacity:0}}\n.ew-fx-ring{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid var(--c);box-shadow:0 0 14px var(--c),inset 0 0 10px var(--c);animation:ewRing .8s ease-out forwards}\n.ew-fx-ring.r2{animation-delay:.14s;border-width:2px}\n@keyframes ewRing{to{transform:scale(14);opacity:0}}\n.ew-fx-p{position:absolute;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);animation:ewP .8s ease-out forwards}\n@keyframes ewP{to{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}\n@media (prefers-reduced-motion:reduce){.ability-btn:not(.used),.ew-draw:not(:disabled){animation:none}.ew-fx-ring,.ew-fx-p{display:none}}\n";document.head.insertBefore(st,document.head.firstChild);}catch(e){}})();
/* TRUGO - equipment-wheel.js : choix des 3 equipements avec 3 roulettes de casino.
   Charge APRES game.js. Utilise APP.equipment / Store de game.js (aucune autre modification). */
(function () {
  "use strict";
  var ITEMS = [
    { id: "ice", name: "Glace", icon: "❄️", color: "#6fd3ff", desc: "Gèle le combattant le plus proche pendant 3 secondes." },
    { id: "fog", name: "Brouillard", icon: "🌫️", color: "#c4ccd8", desc: "Aveugle les adversaires pendant 7 secondes." },
    { id: "heal", name: "Soin", icon: "💚", color: "#3de08a", desc: "Restaure tous les points de vie immédiatement." },
    { id: "cow", name: "Vache enragée", icon: "🐄", color: "#ff9b54", desc: "Une vache broute 9 secondes, puis fonce sur un membre au hasard : 10 000 dégâts." },
    { id: "bolt", name: "Éclair", icon: "⚡", color: "#ffe14d", desc: "La foudre s'abat sur le combattant le plus proche." },
    { id: "mortar", name: "Mortier de lion", icon: "🦁", color: "#ffb648", desc: "1 321 PV. Tire toutes les 5 s sur un membre au hasard (456 dégâts)." },
    { id: "dancing", name: "Dancing", icon: "💗", color: "#ff6fb5", desc: "Rond lumineux qui change de joueur pendant 19 secondes." },
    { id: "nightark", name: "Nightark", icon: "🌙", color: "#9d8cff", desc: "12 squelettes chassent les joueurs pendant 20 secondes." },
    { id: "bluwer", name: "Bluwer", icon: "🔵", color: "#4d8dff", desc: "10 001 PV, 1 000 dégâts et vitesse ×2 pendant 31 secondes." },
    { id: "animo", name: "Animo", icon: "🐆", color: "#ff7a2b", desc: "Dash éclair sur 5 joueurs : ils sont tués instantanément." },
    { id: "archi", name: "Archi bombé", icon: "💣", color: "#8fd16a", desc: "Compte à rebours, puis une bombe élimine tout le monde. Brouillard mortel 5 s. Recharge 45 s." },
    { id: "conceric", name: "Conceric", icon: "🎤", color: "#ff3df0", desc: "Concert de 15 s : tout le monde danse, sauf toi qui fais 1 000 dégâts." },
    { id: "invisible", name: "Invisible", icon: "👻", color: "#bfefff", plus: true, desc: "Invisible pendant 5 secondes. Réservé au Pass Trugo+ (palier 15)." }
  ];
  /* 01/01/2027 00h (Paris) : nouvelle saison, 4 equipements retires */
  try {
    if (Date.now() >= Date.parse("2027-01-01T00:00:00+01:00") || localStorage.getItem("trugo_event_preview") === "retired")
      ITEMS = ITEMS.filter(function (i) { return ["dancing", "nightark", "bluwer", "conceric"].indexOf(i.id) < 0; });
  } catch (e) {}
  /* Retrait echelonne : grise (non selectionnable) a partir de la date, retire le 01/01/2027 */
  var GREY_AT = { conceric: "2026-12-26T00:00:00+01:00", dancing: "2026-12-29T00:00:00+01:00", nightark: "2026-12-30T00:00:00+01:00" };
  function greyed(id) {
    try {
      var p = localStorage.getItem("trugo_event_preview");
      if (p === "greyall") return id in GREY_AT || id === "bluwer";
      return !!GREY_AT[id] && Date.now() >= Date.parse(GREY_AT[id]);
    } catch (e) { return false; }
  }
  try { var st = document.createElement("style"); st.textContent = ".ew-it.grey{filter:grayscale(1) brightness(.65)}.ew-it.grey .nm{color:#ffb35c}"; document.head.appendChild(st); } catch (e) {}
  function locked(id) {
    if (greyed(id)) return true;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id && ITEMS[i].plus) {
      try { return !(typeof Shop !== "undefined" && Shop.hasInvisible()); } catch (e) { return true; }
    }
    return false;
  }
  var N = ITEMS.length, DEFAULT_SEL = ["ice", "fog", "heal"];
  var STEP = 0.62; // angle (rad) entre deux equipements sur le tambour
  var sel = DEFAULT_SEL.slice(), wheels = [], root = null, sound = true, actx = null, spinning = 0;

  function mod(a, n) { return ((a % n) + n) % n; }
  function idxOf(id) { for (var i = 0; i < N; i++) if (ITEMS[i].id === id) return i; return 0; }
  function nearestIdx(p, id) { var ti = idxOf(id); return ti + N * Math.round((p - ti) / N); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  try { sound = localStorage.getItem("trugo_ew_sound") !== "0"; } catch (e) {}

  /* ----- son & vibration ----- */
  function tick(strong) {
    try { if (navigator.vibrate) navigator.vibrate(strong ? 14 : 6); } catch (e) {}
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = "square"; o.frequency.setValueAtTime(strong ? 700 : 1250, t);
      g.gain.setValueAtTime(strong ? 0.06 : 0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.06);
    } catch (e) {}
  }

  /* ----- etat <-> jeu ----- */
  function readGame() {
    var list = [];
    try { if (typeof APP !== "undefined" && Array.isArray(APP.equipment)) list = APP.equipment.slice(); } catch (e) {}
    var out = [];
    list.forEach(function (t) { if (ITEMS.some(function (i) { return i.id === t; }) && out.indexOf(t) < 0 && !locked(t)) out.push(t); });
    ITEMS.forEach(function (i) { if (out.length < 3 && out.indexOf(i.id) < 0 && !locked(i.id)) out.push(i.id); });
    return out.slice(0, 3);
  }
  function save() {
    try {
      APP.equipment = sel.slice();
      Store.save("trugo_equipment", APP.equipment);
      if (typeof refreshEquipmentCards === "function") refreshEquipmentCards();
    } catch (e) {}
    refreshAll();
  }
  function takenBy(id, slot) { for (var j = 0; j < 3; j++) if (j !== slot && sel[j] === id) return j; return -1; }

  /* ----- une roulette ----- */
  function Wheel(slot) {
    var self = this, big = slot === 0;
    this.slot = slot; this.p = idxOf(sel[slot]); this.anim = null; this.last = Math.round(this.p);
    this.H = big ? 58 : 50;
    this.node = el("div", "ew-wheel " + (big ? "big" : "small"));
    this.node.style.setProperty("--ew-row", this.H + "px");
    if (big) this.node.style.setProperty("--ew-h", "240px");
    this.node.innerHTML =
      '<div class="ew-plaque">Équipement ' + (slot + 1) + "</div>" +
      '<div class="ew-frame"><div class="ew-win" tabindex="0" role="listbox" aria-label="Équipement ' + (slot + 1) + '">' +
      '<div class="ew-band"></div><i class="ew-ptr l"></i><i class="ew-ptr r"></i><div class="ew-shade t"></div><div class="ew-shade b"></div><div class="ew-gloss"></div>' +
      '<button class="ew-nav up" aria-label="Précédent">▲</button><button class="ew-nav dn" aria-label="Suivant">▼</button>' +
      '<div class="ew-drum"></div></div></div><div class="ew-info"><b></b><small></small></div>';
    this.win = this.node.querySelector(".ew-win");
    this.drum = this.node.querySelector(".ew-drum");
    this.pool = [];
    for (var k = -3; k <= 3; k++) { var it = el("div", "ew-it"); it.dataset.k = k; this.drum.appendChild(it); this.pool.push(it); }
    this.bind();
    this.render();
  }
  Wheel.prototype.render = function () {
    var c = Math.round(this.p), R = this.H / STEP;
    for (var n = 0; n < this.pool.length; n++) {
      var it = this.pool[n], k = +it.dataset.k, idx = c + k, d = this.p - idx, th = d * STEP;
      var cos = Math.cos(th), item = ITEMS[mod(idx, N)];
      if (it._id !== item.id) {
        it._id = item.id; it.style.setProperty("--c", item.color);
        it.innerHTML = '<span class="ic">' + item.icon + '</span><span class="nm">' + esc(item.name) + '</span><span class="tk"></span>';
      }
      var tk = takenBy(item.id, this.slot);
      it.classList.toggle("taken", tk >= 0);
      if (tk >= 0) it.querySelector(".tk").textContent = "N°" + (tk + 1);
      else if (locked(item.id)) { var gy = greyed(item.id); it.querySelector(".tk").textContent = gy ? "⏳ Retiré le 1er janv." : "🔒 Trugo+"; it.classList.add("taken"); }
      it.classList.toggle("grey", greyed(item.id));
      var vis = Math.abs(th) < 1.45;
      it.style.opacity = vis ? Math.max(0, Math.pow(Math.max(0, cos), 1.6)) : 0;
      it.style.transform = "translate(-50%,-50%) translateY(" + (R * Math.sin(th)).toFixed(1) + "px) scale(" + (0.72 + 0.28 * Math.max(0, cos)).toFixed(3) + "," + Math.max(0.05, cos).toFixed(3) + ")";
      it.classList.toggle("center", Math.abs(d) < 0.5);
      it.style.zIndex = Math.abs(d) < 0.5 ? 2 : 0;
    }
  };
  Wheel.prototype.info = function () {
    var it = ITEMS[idxOf(sel[this.slot])];
    var b = this.node.querySelector(".ew-info b"), s = this.node.querySelector(".ew-info small");
    b.textContent = it.icon + " " + it.name; s.textContent = it.desc;
  };
  Wheel.prototype.setP = function (p) {
    this.p = p; var r = Math.round(p);
    if (r !== this.last) { this.last = r; tick(false); }
    this.render();
  };
  Wheel.prototype.stop = function () { if (this.anim) { cancelAnimationFrame(this.anim.raf); this.anim = null; this.node.classList.remove("spin"); } };
  Wheel.prototype.animateTo = function (target, dur, ease, done) {
    var self = this; this.stop();
    var from = this.p, t0 = performance.now(), delta = target - from;
    if (Math.abs(delta) < 1e-4) { this.setP(target); if (done) done(); return; }
    this.node.classList.add("spin");
    var a = this.anim = { raf: 0 };
    (function frame(now) {
      if (self.anim !== a) return;
      var t = Math.min(1, (now - t0) / dur);
      self.setP(from + delta * ease(t));
      if (t < 1) a.raf = requestAnimationFrame(frame);
      else { self.anim = null; self.node.classList.remove("spin"); self.setP(target); if (done) done(); }
    })(t0);
  };
  Wheel.prototype.go = function (target, dur) {
    var self = this;
    target = Math.round(target);
    var steps = Math.abs(target - this.p);
    this.animateTo(target, dur || Math.min(900, 260 + steps * 90), function (t) { return 1 - Math.pow(1 - t, 3); }, function () { settle(self); tick(true); land(self); });
  };
  Wheel.prototype.bind = function () {
    var self = this, win = this.win, drag = null, wheelAcc = 0, wheelT = 0;
    win.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".ew-nav") || spinning) return;
      self.stop(); win.focus({ preventScroll: true });
      try { win.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { y0: e.clientY, p0: self.p, t: performance.now(), y: e.clientY, v: 0, moved: false, id: e.pointerId };
      tick(false);
    });
    win.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.y0; if (Math.abs(dy) > 4) drag.moved = true;
      var now = performance.now(), dt = Math.max(1, now - drag.t);
      var inst = ((e.clientY - drag.y) / self.H) / (dt / 1000);
      drag.v = drag.v * 0.6 + inst * 0.4; drag.t = now; drag.y = e.clientY;
      self.setP(drag.p0 + dy / self.H);          // glisser vers le bas = equipement suivant
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      if (!d.moved) {                              // simple appui : on va vers l'equipement touche
        var r = win.getBoundingClientRect(), off = Math.round((e.clientY - (r.top + r.height / 2)) / self.H);
        return self.go(Math.round(self.p) - off);
      }
      var v = Math.max(-14, Math.min(14, d.v));
      self.go(Math.round(self.p + v * 0.14));
    }
    win.addEventListener("pointerup", end); win.addEventListener("pointercancel", end);
    win.addEventListener("wheel", function (e) {
      e.preventDefault(); if (spinning) return;
      var now = performance.now(); if (now - wheelT < 110) return; wheelT = now;
      self.go(Math.round(self.p) + (e.deltaY > 0 ? 1 : -1), 260);
    }, { passive: false });
    win.addEventListener("keydown", function (e) {
      if (spinning) return;
      if (e.key === "ArrowDown") { e.preventDefault(); self.go(Math.round(self.p) + 1, 260); }
      else if (e.key === "ArrowUp") { e.preventDefault(); self.go(Math.round(self.p) - 1, 260); }
    });
    this.node.querySelector(".ew-nav.up").addEventListener("click", function () { if (!spinning) self.go(Math.round(self.p) - 1, 260); });
    this.node.querySelector(".ew-nav.dn").addEventListener("click", function () { if (!spinning) self.go(Math.round(self.p) + 1, 260); });
  };

  /* ----- validation d'un choix (jamais deux fois le meme equipement) ----- */
  function settle(w) {
    var type = ITEMS[mod(Math.round(w.p), N)].id, slot = w.slot, old = sel[slot];
    if (old === type) { refreshAll(); return; }
    if (locked(type)) {                              // Invisible : Trugo+ ; ou equipement grise (bientot retire)
      try { Shop.toast(greyed(type) ? "⏳ Cet équipement est bientôt retiré : il ne peut plus être choisi" : "🔒 Invisible : réservé au Pass Trugo+ (palier 15)"); } catch (e) {}
      w.go(nearestIdx(w.p, old), 450); return;
    }
    var j = takenBy(type, slot);
    sel[slot] = type;
    if (j >= 0) {                                   // echange : l'autre roulette prend l'ancien equipement
      sel[j] = old;
      wheels[j].go(nearestIdx(wheels[j].p, old), 650);
    }
    save();
  }
  function refreshAll() {
    wheels.forEach(function (w) { w.info(); w.render(); });
    var chips = root && root.querySelector(".ew-chips");
    if (chips) chips.innerHTML = sel.map(function (id) { var it = ITEMS[idxOf(id)]; return '<span class="ew-chip">' + it.icon + " " + esc(it.name) + "</span>"; }).join("");
  }

  /* ----- tirage au sort (machine a sous) ----- */
  function draw() {
    if (spinning) return;
    var pool = ITEMS.filter(function (i) { return !locked(i.id); }).map(function (i) { return i.id; });
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    sel = pool.slice(0, 3); spinning = 3;
    var btn = root.querySelector(".ew-draw"); btn.disabled = true;
    wheels.forEach(function (w, n) {
      var target = nearestIdx(w.p, sel[n]) + N * (2 + n);           // plusieurs tours complets
      var dur = 1800 + n * 650;
      w.animateTo(target, dur, function (t) { return 1 - Math.pow(1 - t, 4); }, function () {
        tick(true); land(w); spinning--;
        if (spinning === 0) { btn.disabled = false; save(); confetti(); }
      });
    });
  }

  /* ----- construction ----- */
  function build() {
    var panel = document.getElementById("panel-equipment");
    var inner = panel && panel.querySelector(".equipment-panel");
    if (!inner || inner.querySelector(".ew-root")) return !!(inner && inner.querySelector(".ew-root"));
    panel.classList.add("ew-on");
    sel = readGame();
    root = el("div", "ew-root");
    root.innerHTML = '<p class="ew-hint"><b>Glisse une roue vers le bas</b> pour passer à l\'équipement suivant.</p><div class="ew-grid"></div>' +
      '<div class="ew-chips"></div><div class="ew-actions"><button class="ew-draw">🎰 Tirage au sort</button><button class="ew-snd" title="Son"></button></div>';
    var grid = root.querySelector(".ew-grid");
    for (var s = 0; s < 3; s++) { var w = new Wheel(s); wheels.push(w); grid.appendChild(w.node); }
    var anchor = inner.querySelector(".equipment-list");
    if (anchor) anchor.parentNode.insertBefore(root, anchor); else inner.appendChild(root);
    root.querySelector(".ew-draw").addEventListener("click", draw);
    var snd = root.querySelector(".ew-snd");
    function paintSnd() { snd.textContent = sound ? "🔊" : "🔇"; }
    snd.addEventListener("click", function () { sound = !sound; try { localStorage.setItem("trugo_ew_sound", sound ? "1" : "0"); } catch (e) {} paintSnd(); tick(false); });
    paintSnd(); refreshAll();
    // remet les roues sur le choix enregistre a chaque ouverture du panneau
    new MutationObserver(function () { if (panel.classList.contains("open")) resync(); }).observe(panel, { attributes: true, attributeFilter: ["class"] });
    return true;
  }
  function resync() {
    if (spinning) return;
    sel = readGame();
    wheels.forEach(function (w, n) { w.stop(); w.setP(nearestIdx(w.p, sel[n])); });
    refreshAll();
  }

  /* ----- animations ----- */
  function colorOf(id) { return ITEMS[idxOf(id)].color; }
  function land(w) {
    w.node.style.setProperty("--land", colorOf(sel[w.slot]));
    w.node.classList.remove("ew-land"); void w.node.offsetWidth; w.node.classList.add("ew-land");
    setTimeout(function () { w.node.classList.remove("ew-land"); }, 700);
  }
  function confetti() {
    if (!root) return;
    var box = el("div", "ew-conf"); root.appendChild(box);
    var cols = sel.map(colorOf).concat(["#fff", "#ffd34d"]);
    for (var i = 0; i < 46; i++) {
      var p = el("i"), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 150;
      p.style.cssText = "--x:" + (Math.cos(a) * d).toFixed(0) + "px;--y:" + (Math.sin(a) * d - 40).toFixed(0) + "px;--r:" + Math.floor(Math.random() * 720 - 360) + "deg;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * 120).toFixed(0) + "ms";
      box.appendChild(p);
    }
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1400);
  }
  /* en partie : explosion coloree a chaque utilisation d'un equipement + boutons qui brillent */
  function gameFx() {
    var bar = document.getElementById("equipment-actions");
    if (!bar) return false;
    function paintBtns() {
      Array.prototype.forEach.call(bar.querySelectorAll(".ability-btn"), function (b) {
        var id = b.id.replace("ability-", ""), it = ITEMS[idxOf(id)];
        if (it && it.id === id) b.style.setProperty("--efx", it.color);
      });
    }
    function burst(btn) {
      var id = btn.id.replace("ability-", ""), it = ITEMS[idxOf(id)]; if (!it || it.id !== id) return;
      var r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var fx = el("div", "ew-fx"); fx.style.setProperty("--c", it.color);
      var html = '<div class="ew-fx-vig"></div><div class="ew-fx-big"><span>' + it.icon + "</span><b>" + esc(it.name) + "</b></div>" +
        '<div class="ew-fx-ring" style="left:' + cx + "px;top:" + cy + 'px"></div><div class="ew-fx-ring r2" style="left:' + cx + "px;top:" + cy + 'px"></div>';
      for (var i = 0; i < 18; i++) {
        var a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 110;
        html += '<i class="ew-fx-p" style="left:' + cx + "px;top:" + cy + "px;--x:" + (Math.cos(a) * d).toFixed(0) + "px;--y:" + (Math.sin(a) * d).toFixed(0) + 'px"></i>';
      }
      fx.innerHTML = html; document.body.appendChild(fx);
      try { if (navigator.vibrate) navigator.vibrate(id === "animo" ? [30, 20, 30, 20, 60] : 25); } catch (e) {}
      setTimeout(function () { if (fx.parentNode) fx.parentNode.removeChild(fx); }, 1300);
    }
    var seen = new WeakMap();
    new MutationObserver(function (muts) {
      paintBtns();
      muts.forEach(function (m) {
        if (m.type !== "attributes") return;
        var b = m.target; if (!b.classList || !b.classList.contains("ability-btn")) return;
        var u = b.classList.contains("used");
        if (u && !seen.get(b)) burst(b);
        seen.set(b, u);
      });
    }).observe(bar, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });
    paintBtns();
    return true;
  }
  if (!gameFx()) { document.addEventListener("DOMContentLoaded", gameFx); setTimeout(gameFx, 1200); }

  if (!build()) {
    document.addEventListener("DOMContentLoaded", build);
    setTimeout(build, 800);
  }
})();
