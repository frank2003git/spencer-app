/* ===================== classics.js: Hoglet snake + Mushroom memory, remade (v0.5.6) =====================
   Owner: "improve the visuals on snake and memory, improve the mechanics of memory; perfect versions, professional, flowing".
   Snake: a garden board drawn once (grass, flowers, a hedge frame), Spencer leading a train of baby hoglets that glide
   between squares (not jump), buffered turns, nothing moves until the first swipe, three kinds of food, crumbs and pop-ups,
   a dizzy crash. Memory: 3D flip cards, four levels with a peek at the start, stars by moves, combos, a golden acorn that
   shows every card for a moment, and three decks: forest friends, the garden, and word pairs (a picture and its Dutch or
   Bulgarian word, from the School courses). Both replace the old versions in core.html. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), esc = SP.esc, EXT = SP.EXT, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const css = document.createElement("style");
css.textContent = `
.snk{position:absolute;inset:0 10px;display:flex;flex-direction:column}.snk canvas{flex:1;min-height:0;width:100%;border-radius:22px;touch-action:none;display:block}
/* v0.6.1 owner: the thumb joystick is back (v0.5.2): drag the knob, the strongest direction turns the train */
.snk-joy{display:grid;place-items:center;padding:10px 0 8px}
.snk-stick{position:relative;width:128px;height:128px;border-radius:50%;touch-action:none;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--moss) 22%,var(--btn)),color-mix(in srgb,var(--btn) 72%,#000));box-shadow:inset 0 3px 10px #0005,inset 0 -2px 0 #fff2,0 2px 0 #fff1}
.snk-stick::before{content:"";position:absolute;inset:16px;border-radius:50%;border:2px dashed color-mix(in srgb,var(--ink) 14%,transparent)}
.snk-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#ffb07a,#e0702e 55%,#a2481a);box-shadow:0 6px 14px #0006,inset 0 -4px 0 #0003,inset 0 2px 0 #fff5;transition:transform .14s cubic-bezier(.3,1.6,.5,1)}
.snk-knob::after{content:"";position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle,#0000 40%,#0002 41%,#0002 55%,#0000 56%)}
.snk-stick.drag .snk-knob{transition:none}
.snk-a{position:absolute;font-size:13px;color:var(--soft);opacity:.5;transition:opacity .1s,color .1s,transform .1s}.snk-a.u{left:50%;top:5px;transform:translateX(-50%)}.snk-a.d{left:50%;bottom:5px;transform:translateX(-50%)}
.snk-a.l{top:50%;left:7px;transform:translateY(-50%)}.snk-a.r{top:50%;right:7px;transform:translateY(-50%)}.snk-a.on{opacity:1;color:#e0702e}
.mm2{position:absolute;inset:0 10px;display:flex;flex-direction:column}
.mm2-top{display:flex;gap:6px;align-items:center;padding:0 0 8px;flex-wrap:wrap}.mm2-top .pill{font-size:14px;padding:5px 11px}.mm2-top .sp{flex:1}
.mm2-top .combo{background:#e0a21b;color:#fff;transition:transform .15s}.mm2-top .combo.pop{transform:scale(1.25)}
.mm2-mid{flex:1;display:grid;place-items:center;min-height:0;position:relative}
.mm2-grid{display:grid;gap:8px;perspective:900px}
.mc{position:relative;padding:0;min-height:0;border-radius:14px;background:none;touch-action:manipulation}
.mc-in{position:absolute;inset:0;transition:transform .42s cubic-bezier(.3,1.35,.5,1);transform-style:preserve-3d}
.mc.up .mc-in,.mc.done .mc-in{transform:rotateY(180deg)}
.mc-f,.mc-b{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;overflow:hidden}
.mc-b{background:radial-gradient(circle at 30% 25%,#7d9b3e,#4f6b24 70%);box-shadow:inset 0 0 0 3px #ffffff30,0 3px 0 #2f4416,0 6px 12px #0002}
.mc-b svg{width:56%;height:56%;opacity:.95}
.mc-f{transform:rotateY(180deg);background:linear-gradient(160deg,#fffdf6,#f3ead6);box-shadow:inset 0 0 0 2px #e2d6b8,0 3px 0 #d6c8a6,0 6px 12px #0002;color:#2b2418}
.mc-f .em{font-size:calc(var(--cw)*.5);line-height:1}.mc-f .wd{font:600 calc(var(--cw)*.2)/1.1 Fredoka,sans-serif;padding:0 6px;text-align:center;word-break:break-word}
.mc-f .wd small{display:block;font-weight:500;font-size:.62em;opacity:.6;margin-top:2px}
.mc.done .mc-f{box-shadow:inset 0 0 0 3px #7fb24a,0 3px 0 #5f8f2d,0 0 18px #9fd36a88;animation:mcDone .5s ease-out}
.mc.gold .mc-f{background:linear-gradient(160deg,#fff4c9,#f2cf6a)}
@keyframes mcDone{40%{transform:rotateY(180deg) scale(1.12)}}
.mc.miss .mc-f{animation:mcMiss .35s}@keyframes mcMiss{25%{transform:rotateY(180deg) translateX(-5px)}75%{transform:rotateY(180deg) translateX(5px)}}
.mm2-bar{display:flex;gap:8px;padding:10px 0 6px}.mm2-bar button{flex:1;font-size:14px}
.mm2-menu{overflow:auto;flex:1;padding:2px 2px 16px}.mm2-menu h3{margin:12px 0 6px;font-size:16px;font-weight:600}.mm2-lead{color:var(--soft);font-size:14px;margin:2px 0 8px}
.mm2-decks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mm2-decks button{min-height:78px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;font-weight:600}
.mm2-decks button span{font-size:26px}.mm2-decks button.on{background:var(--ink);color:var(--panel)}
.mm2-lvls{display:grid;gap:8px}.mm2-lvls button{display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;border-radius:16px;min-height:64px}
.mm2-lvls b{display:block;font-size:16px;font-weight:600}.mm2-lvls small{color:var(--soft)}.mm2-lvls .st{margin-left:auto;color:#e0a21b;font-size:18px;letter-spacing:2px}.mm2-lvls .st i{font-style:normal;color:var(--line)}
.mm2-lvls button:disabled{opacity:.45}
.mm2-win{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:color-mix(in srgb,var(--bg) 55%,transparent)}
.mm2-card{background:var(--panel);border-radius:22px;padding:20px;box-shadow:0 10px 40px #0004;text-align:center;width:min(100%,340px)}
.mm2-card h2{margin:4px 0;font-size:24px;font-weight:600}.mm2-card .stars{font-size:34px;color:#e0a21b;letter-spacing:6px}.mm2-card .stars i{font-style:normal;color:var(--line)}
.mm2-card .go{background:var(--red);color:#fff;font-weight:600;padding:0 18px}
`;
document.head.appendChild(css);

/* ===================== Hoglet snake ===================== */
const FOOD = {worm: {pts: 1}, berry: {pts: 2}, acorn: {pts: 5, ttl: 7}};
function snake() {
  const cv = $("#cv"); let c, w, h, cols = 11, rows, cs, ox, oy, bg = null;
  const st = {sn: [], prev: [], dir: [1, 0], q: [], moving: false, step: 0.17, acc: 0, foods: [], eaten: 0, parts: [], pops: [], shake: 0, dead: 0, blink: 0, t: 0, bump: 0};
  function layout() {
    [c, w, h] = SP.fitCanvas(cv);
    rows = clamp(Math.round(cols * (h - 20) / (w - 20)), 13, 19);
    cs = Math.floor(Math.min((w - 22) / cols, (h - 54) / rows)); ox = Math.round((w - cs * cols) / 2); oy = Math.round(42 + (h - 42 - cs * rows) / 2);
    paintBg();
  }
  function paintBg() {   // grass, flowers and the hedge: drawn once per size
    const d = Math.min(2, devicePixelRatio || 1); bg = document.createElement("canvas"); bg.width = w * d; bg.height = h * d;
    const g = bg.getContext("2d"); g.scale(d, d); const R = rng(7), dk = dark();
    g.fillStyle = dk ? "#1d2b17" : "#cfe3a8"; g.fillRect(0, 0, w, h);
    // the hedge frame
    g.fillStyle = dk ? "#21391a" : "#4f7a2a"; rr(g, ox - 10, oy - 10, cs * cols + 20, cs * rows + 20, 18); g.fill();
    for (let i = 0; i < (cols + rows) * 3; i++) { const side = R() * 4 | 0, k = R(); let x, y;
      if (side === 0) { x = ox - 6 + k * (cs * cols + 12); y = oy - 6; } else if (side === 1) { x = ox - 6 + k * (cs * cols + 12); y = oy + cs * rows + 6; }
      else if (side === 2) { x = ox - 6; y = oy - 6 + k * (cs * rows + 12); } else { x = ox + cs * cols + 6; y = oy - 6 + k * (cs * rows + 12); }
      g.fillStyle = dk ? (R() < .5 ? "#2d4a22" : "#26401d") : (R() < .5 ? "#5f8f33" : "#6b9c3a"); g.beginPath(); g.arc(x, y, 5 + R() * 6, 0, TAU); g.fill(); }
    // the lawn
    g.save(); rr(g, ox, oy, cs * cols, cs * rows, 10); g.clip();
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { g.fillStyle = dk ? ((x + y) % 2 ? "#2f4a24" : "#2b4421") : ((x + y) % 2 ? "#9ccb5c" : "#93c255"); g.fillRect(ox + x * cs, oy + y * cs, cs, cs); }
    for (let i = 0; i < cols * rows * 1.4; i++) { const x = ox + R() * cs * cols, y = oy + R() * cs * rows; g.strokeStyle = dk ? "#ffffff10" : "#ffffff40"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 3, y - 3 - R() * 3); g.stroke(); }
    for (let i = 0; i < cols * rows / 9; i++) { const x = ox + R() * cs * cols, y = oy + R() * cs * rows, col = ["#fff6d6", "#ffd1e0", "#fff1a0", "#d9e8ff"][R() * 4 | 0];
      g.fillStyle = dk ? "#ffffff22" : col; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.6, 0, TAU); g.fill(); }
      g.fillStyle = dk ? "#ffffff33" : "#f2b93b"; g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill(); }
    const sh = g.createLinearGradient(0, oy, 0, oy + 14); sh.addColorStop(0, "#0003"); sh.addColorStop(1, "#0000"); g.fillStyle = sh; g.fillRect(ox, oy, cs * cols, 14);
    g.restore();
  }
  function rr(g, x, y, ww, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); }
  const free = () => { let p, n = 0; do { p = [Math.random() * cols | 0, Math.random() * rows | 0]; n++; } while (n < 500 && (st.sn.some(s => s[0] === p[0] && s[1] === p[1]) || st.foods.some(f => f.x === p[0] && f.y === p[1]))); return p; };
  const spawn = kind => { const [x, y] = free(); st.foods.push({x, y, kind, t0: st.t}); };
  function reset() {
    const y = rows >> 1; st.sn = [[4, y], [3, y], [2, y]]; st.prev = st.sn.map(s => s.slice()); st.dir = [1, 0]; st.q = []; st.moving = false; st.acc = 0; st.step = 0.17; st.foods = []; st.eaten = 0; st.dead = 0;
    spawn("worm");
  }
  const turn = d => { const v = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[d]; if (!v || st.dead) return;
    const last = st.q.length ? st.q[st.q.length - 1] : st.dir; if ((v[0] === -last[0] && v[1] === -last[1]) || (v[0] === last[0] && v[1] === last[1])) { if (!st.moving) st.moving = true; return; }
    if (st.q.length < 2) st.q.push(v); st.moving = true; };
  function step() {
    if (st.q.length) st.dir = st.q.shift();
    st.prev = st.sn.map(s => s.slice());
    const hd = [st.sn[0][0] + st.dir[0], st.sn[0][1] + st.dir[1]];
    const hitSelf = st.sn.slice(0, -1).some(s => s[0] === hd[0] && s[1] === hd[1]);
    if (hd[0] < 0 || hd[1] < 0 || hd[0] >= cols || hd[1] >= rows || hitSelf) return crash();
    st.sn.unshift(hd);
    const fi = st.foods.findIndex(f => f.x === hd[0] && f.y === hd[1]);
    if (fi >= 0) {
      const f = st.foods.splice(fi, 1)[0], pts = FOOD[f.kind].pts; SP.G.score += pts; st.eaten++; $("#g-score").textContent = SP.G.score; st.bump = 1;
      st.prev.push(st.prev[st.prev.length - 1].slice());   // the new hoglet appears at the tail
      for (let k = 0; k < 10; k++) { const a = Math.random() * TAU, v = 30 + Math.random() * 70; st.parts.push({x: hd[0] + .5, y: hd[1] + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .6, col: f.kind === "acorn" ? "#f2c94c" : f.kind === "berry" ? "#5b6fd6" : "#f1dca6"}); }
      st.pops.push({x: hd[0] + .5, y: hd[1] + .5, txt: "+" + pts, life: .9});
      if (f.kind === "acorn") { SP.SND.coin(); } else { SP.tone(520 + st.eaten * 6, 900 + st.eaten * 6, .07, "triangle", .1); }
      st.step = Math.max(0.085, 0.17 - st.eaten * 0.004);
      if (f.kind === "worm") { spawn("worm"); if (st.eaten % 5 === 0) spawn("berry"); if (Math.random() < .14 && !st.foods.some(x => x.kind === "acorn")) spawn("acorn"); }
    } else st.sn.pop();
  }
  function crash() { st.dead = st.t; st.moving = false; st.shake = .45; SP.SND.no(); if (navigator.vibrate) navigator.vibrate([30, 40, 60]); setTimeout(() => { if (SP.G.on) SP.endGame(); }, 1100); }
  // input: swipe on the board, the pad, the keys
  let sx = 0, sy = 0, swiped = false;
  cv.onpointerdown = e => { sx = e.clientX; sy = e.clientY; swiped = false; };
  cv.onpointermove = e => { if (swiped || e.buttons === 0) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) { swiped = true; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")); } };
  cv.onpointerup = () => { if (!swiped && !st.moving && !st.dead) turn("right"); };
  { // the joystick: the knob follows the thumb up to the rim; past 14 px the strongest axis turns the train
    const joy = $("#snk-stick"), knob = joy.querySelector(".snk-knob"), arrows = {up: joy.querySelector(".u"), down: joy.querySelector(".d"), left: joy.querySelector(".l"), right: joy.querySelector(".r")};
    let id = null, lastD = "";
    const show = d => { for (const k in arrows) arrows[k].classList.toggle("on", k === d); };
    const move = e => {
      const r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy), R = r.width / 2 - 26;
      const k = m > R ? R / m : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      if (m < 14) return;
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      if (d !== lastD) { lastD = d; turn(d); show(d); if (navigator.vibrate) navigator.vibrate(8); }
    };
    joy.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { joy.setPointerCapture(id); } catch (x) {} joy.classList.add("drag"); lastD = ""; move(e); };
    joy.onpointermove = e => { if (e.pointerId === id) move(e); };
    joy.onpointerup = joy.onpointercancel = e => { if (e.pointerId !== id) return; id = null; joy.classList.remove("drag"); knob.style.transform = ""; show(""); };
  }
  SP.G.key = e => { const k = {ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right"}[e.key]; if (k) { e.preventDefault(); turn(k); } };
  // drawing
  const P = (x, y) => [ox + x * cs, oy + y * cs];
  function hoglet(x, y, ang, r, i, head) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const bob = reduced() ? 0 : Math.sin(st.t * 12 - i * .9) * r * .06;
    c.translate(0, bob);
    c.fillStyle = "#0002"; c.beginPath(); c.ellipse(-r * .1, r * .62, r * .95, r * .3, 0, 0, TAU); c.fill();
    const n = head ? 16 : 12; c.fillStyle = head ? "#6b4628" : (i % 2 ? "#8a6240" : "#7d5636"); c.beginPath();
    for (let k = 0; k <= n; k++) { const a = Math.PI * .45 + k / n * Math.PI * 1.1, rr2 = k % 2 ? r * 1.2 : r * .92; c.lineTo(Math.cos(a) * rr2 - r * .15, Math.sin(a) * rr2); }
    c.closePath(); c.fill();
    c.fillStyle = head ? "#8a603a" : "#9d7350"; c.beginPath(); c.ellipse(-r * .25, -r * .05, r * .55, r * .5, 0, 0, TAU); c.fill();
    c.fillStyle = "#ead2ab"; c.beginPath(); c.ellipse(r * .35, 0, r * .6, r * .55, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(r * .7, -r * .32); c.quadraticCurveTo(r * 1.35, -r * .08, r * 1.4, 0); c.quadraticCurveTo(r * 1.35, r * .08, r * .7, r * .32); c.fill();
    c.fillStyle = "#1d1712"; c.beginPath(); c.arc(r * 1.4, 0, r * (head ? .17 : .14), 0, TAU); c.fill();
    const blink = head && (st.t % 3.2) < .12;
    for (const sgn of [-1, 1]) { if (blink) { c.strokeStyle = "#1d1712"; c.lineWidth = r * .08; c.beginPath(); c.moveTo(r * .5, sgn * r * .3 - r * .05); c.lineTo(r * .5, sgn * r * .3 + r * .05); c.stroke(); }
      else { c.fillStyle = "#1d1712"; c.beginPath(); c.arc(r * .55, sgn * r * .28, r * (head ? .13 : .1), 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(r * .59, sgn * r * .28 - r * .04, r * .04, 0, TAU); c.fill(); } }
    if (head) { c.fillStyle = "#f2a3a066"; for (const sgn of [-1, 1]) { c.beginPath(); c.arc(r * .3, sgn * r * .42, r * .12, 0, TAU); c.fill(); } }
    if (head && st.dead) { for (let k = 0; k < 3; k++) { const a = st.t * 5 + k * TAU / 3; c.fillStyle = "#f2c94c"; c.font = `${r * .7}px sans-serif`; c.textAlign = "center"; c.fillText("★", Math.cos(a) * r * .9, Math.sin(a) * r * .5 - r * 1.1); } }
    c.restore();
  }
  function food(f) {
    const [x, y] = P(f.x + .5, f.y + .5), age = st.t - f.t0, s = Math.min(1, age * 5) * cs;
    c.save(); c.translate(x, y);
    if (f.kind === "acorn") { const left = FOOD.acorn.ttl - age; if (left < 2 && Math.floor(age * 8) % 2) { c.restore(); return; }
      c.rotate(Math.sin(st.t * 3) * .15); c.fillStyle = "#c9862c"; c.beginPath(); c.ellipse(0, s * .08, s * .27, s * .3, 0, 0, TAU); c.fill(); c.fillStyle = "#7a4e1f"; c.beginPath(); c.ellipse(0, -s * .12, s * .3, s * .15, 0, 0, TAU); c.fill(); c.fillRect(-1, -s * .38, 2, s * .14);
      c.fillStyle = "#fff8"; c.beginPath(); c.arc(-s * .08, s * .02, s * .06, 0, TAU); c.fill();
      c.strokeStyle = "#f2c94c"; c.globalAlpha = .5 + .5 * Math.sin(st.t * 6); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, s * .46, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    else if (f.kind === "berry") { for (const [dx, dy] of [[-.12, .06], [.12, .04], [0, -.12]]) { c.fillStyle = "#4558c2"; c.beginPath(); c.arc(dx * s, dy * s, s * .16, 0, TAU); c.fill(); c.fillStyle = "#ffffff70"; c.beginPath(); c.arc(dx * s - s * .05, dy * s - s * .05, s * .045, 0, TAU); c.fill(); }
      c.fillStyle = "#5f8f33"; c.beginPath(); c.ellipse(0, -s * .3, s * .12, s * .06, -.5, 0, TAU); c.fill(); }
    else { const wig = reduced() ? 0 : Math.sin(st.t * 7 + f.x) * .25; c.strokeStyle = "#e9cf94"; c.lineCap = "round"; c.lineWidth = s * .22;
      c.beginPath(); c.moveTo(-s * .3, s * .05); c.quadraticCurveTo(0, -s * (.2 + wig * .3), s * .3, s * .02 + wig * s * .1); c.stroke();
      c.strokeStyle = "#c8a865"; c.lineWidth = 1; for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * s * .1, -s * .04, s * .1, Math.PI * .2, Math.PI * .8); c.stroke(); }
      c.fillStyle = "#2b2418"; c.beginPath(); c.arc(s * .3, s * .0 + wig * s * .1, s * .03, 0, TAU); c.fill(); }
    c.restore();
  }
  function frame(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.05, (now - (frame.l || now)) / 1000); frame.l = now; st.t += dt;
    if (st.moving && !st.dead && !document.hidden) { st.acc += dt; while (st.acc >= st.step && st.moving && !st.dead) { st.acc -= st.step; step(); } }
    st.foods = st.foods.filter(f => !FOOD[f.kind].ttl || st.t - f.t0 < FOOD[f.kind].ttl);
    const k = st.moving && !st.dead ? clamp(st.acc / st.step, 0, 1) : (st.dead ? 0 : 1);
    c.save(); if (st.shake > 0) { st.shake -= dt; c.translate((Math.random() - .5) * 10 * st.shake, (Math.random() - .5) * 10 * st.shake); }
    c.clearRect(-20, -20, w + 40, h + 40); c.drawImage(bg, 0, 0, w, h);
    st.foods.forEach(food);
    // the train: each hoglet glides from its last square to the new one
    const pts = st.sn.map((s, i) => { const p = st.prev[i] || s; return [p[0] + (s[0] - p[0]) * k + .5, p[1] + (s[1] - p[1]) * k + .5]; });
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, y] = P(pts[i][0], pts[i][1]), ahead = pts[i - 1] || [pts[i][0] + st.dir[0], pts[i][1] + st.dir[1]];
      const ang = Math.atan2(ahead[1] - pts[i][1], ahead[0] - pts[i][0]) || 0;
      const r = i === 0 ? cs * .5 * (1 + st.bump * .15) : cs * Math.max(.3, .42 - i * .005);
      hoglet(x, y, i === 0 ? Math.atan2(st.dir[1], st.dir[0]) : ang, r, i, i === 0);
    }
    st.bump = Math.max(0, st.bump - dt * 5);
    for (const p of st.parts) { p.life -= dt; p.x += p.vx * dt / cs; p.y += p.vy * dt / cs; p.vy += 160 * dt; const [x, y] = P(p.x, p.y); c.globalAlpha = clamp(p.life * 2, 0, 1); c.fillStyle = p.col; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
    st.parts = st.parts.filter(p => p.life > 0); c.globalAlpha = 1;
    for (const p of st.pops) { p.life -= dt; const [x, y] = P(p.x, p.y - (.9 - p.life) * 1.2); c.globalAlpha = clamp(p.life * 2, 0, 1); c.font = `700 ${cs * .5}px Fredoka, sans-serif`; c.textAlign = "center"; c.fillStyle = "#fff"; c.strokeStyle = "#3b2a1c"; c.lineWidth = 3; c.strokeText(p.txt, x, y); c.fillText(p.txt, x, y); }
    st.pops = st.pops.filter(p => p.life > 0); c.globalAlpha = 1;
    c.restore();
    // top line: length and best
    c.font = "600 14px Fredoka, sans-serif"; c.textAlign = "left"; c.fillStyle = dark() ? "#f1ecdd" : "#2b2418";
    c.fillText(`🦔 ${st.sn.length} hoglets`, ox, 26); c.textAlign = "right"; c.fillText(`best ${Math.max(SP.S.best.snake || 0, SP.G.score)}`, ox + cs * cols, 26);
    if (!st.moving && !st.dead) {
      const msg = "Push the joystick or swipe to start", tw = c.measureText(msg).width + 32, y = oy + cs * rows * .72;
      c.fillStyle = "#1b2418dd"; rr(c, w / 2 - tw / 2, y - 20, tw, 36, 18); c.fill(); c.fillStyle = "#f1ecdd"; c.textAlign = "center"; c.font = "600 15px Fredoka, sans-serif"; c.fillText(msg, w / 2, y + 3);
    }
    SP.G.loop = requestAnimationFrame(frame);
  }
  layout(); reset(); $("#g-score").textContent = 0;
  const onR = () => { if (SP.G.on && SP.G.id === "snake") layout(); }; window.addEventListener("resize", onR); snake.off = () => window.removeEventListener("resize", onR);
  EXT.snake.peek = () => ({sn: st.sn.map(s => s.slice()), dir: st.dir.slice(), moving: st.moving, foods: st.foods.map(f => ({...f})), score: SP.G.score, dead: !!st.dead, cols, rows});
  EXT.snake.ctl = {turn, step, place: (x, y, kind) => { st.foods = [{x, y, kind: kind || "worm", t0: st.t}]; }};
  SP.G.loop = requestAnimationFrame(frame);
}
EXT.snake = {title: "Hoglet snake", html: `<div class="snk"><canvas id="cv"></canvas><div class="snk-joy"><div class="snk-stick" id="snk-stick" role="application" aria-label="Joystick: drag up, down, left or right"><b class="snk-knob"></b>
    <span class="snk-a u">▲</span><span class="snk-a d">▼</span><span class="snk-a l">◀</span><span class="snk-a r">▶</span></div></div></div>`,
  intro: "Steer with the joystick (or swipe). Lead Spencer's hoglet train around the garden. Every mealworm adds a hoglet; blueberries are worth 2, a golden acorn 5 (grab it before it's gone). Don't bump into the hedge or your own train.",
  start: snake, stop: () => { if (snake.off) snake.off(); }, reward: s => s * 2, sub: () => "best " + (SP.S.best.snake || 0)};

/* ===================== Mushroom memory ===================== */
const LEVELS = [{n: "Sprout", cols: 3, rows: 4, peek: 2.2}, {n: "Meadow", cols: 4, rows: 4, peek: 1.6}, {n: "Forest", cols: 4, rows: 5, peek: 1.2, gold: true}, {n: "Deep woods", cols: 5, rows: 6, peek: 0.9, gold: true}];
const DECKS = {forest: {n: "Forest friends", icon: "🦔", cards: ["🦔", "🐿️", "🦉", "🐸", "🦊", "🐌", "🐞", "🦋", "🐝", "🦡", "🐇", "🦌", "🐢", "🐛", "🐦"]},
  garden: {n: "The garden", icon: "🍄", cards: ["🍄", "🌰", "🍓", "🫐", "🍎", "🍐", "🌻", "🍂", "🌼", "🍁", "🍇", "🍒", "🥕", "🌽", "🥜"]},
  words: {n: "Word pairs", icon: "🔤", cards: []}};
const MUSH = `<svg viewBox="0 0 40 40"><path d="M6 20C6 11 12 5 20 5s14 6 14 15z" fill="#d23a2c"/><path d="M14 20h12l-2 13h-8z" fill="#f6f1e4"/><circle cx="13" cy="14" r="2.5" fill="#fff"/><circle cx="22" cy="10" r="2.2" fill="#fff"/><circle cx="27" cy="16" r="2" fill="#fff"/><circle cx="19" cy="16" r="1.5" fill="#fff"/></svg>`;
function MS() { const S = SP.S; if (!S.memo || S.memo.v !== 1) S.memo = {v: 1, deck: "forest", stars: {}, best: {}, lang: ""}; return S.memo; }
function lang() { const m = MS(); if (m.lang) return m.lang; const me = window.NET && NET.me; return me === "frank" ? "bg" : "nl"; }
function wordCards() {   // picture + word pairs from the School course she's learning
  const C = window.SPENCER_COURSE && SPENCER_COURSE.COURSES[lang()]; if (!C) return [];
  return Object.values(C.items).filter(it => it.pic && !it.letter && [...it.pic].length <= 3 && it.t.length <= 12 && !/\s/.test(it.t.trim())).slice(0, 40);
}
const totalStars = () => Object.values(MS().stars).reduce((a, b) => a + b, 0);
function memory() { menu(); }
function menu() {
  const m = MS(), box = $("#mm2"); clearInterval(memory.tick);
  const deckOk = k => k !== "words" || wordCards().length >= 6;
  box.innerHTML = `<div class="mm2-menu"><p class="mm2-lead">Turn over two cards at a time and find the pairs. Fewer moves, more stars.</p>
    <h3>Deck</h3><div class="mm2-decks">${Object.entries(DECKS).map(([k, d]) => `<button data-deck="${k}" class="${m.deck === k ? "on" : ""}" ${deckOk(k) ? "" : "disabled"}><span>${d.icon}</span>${d.n}</button>`).join("")}</div>
    ${m.deck === "words" ? `<p class="mm2-lead" style="margin-top:8px">Match each picture with its word. <button id="mm2-lang" style="min-height:32px;font-size:13px;padding:0 10px">${lang() === "bg" ? "Bulgarian ⇄ Dutch" : "Dutch ⇄ Bulgarian"}</button></p>` : ""}
    <h3>Level</h3><div class="mm2-lvls">${LEVELS.map((L, i) => { const s = m.stars[m.deck + i] || 0, open = i === 0 || (m.stars[m.deck + (i - 1)] || 0) > 0;
      return `<button data-lv="${i}" ${open ? "" : "disabled"}><span style="font-size:26px">${["🌱", "🌼", "🌳", "🌲"][i]}</span><span><b>${L.n}</b><small>${L.cols * L.rows / 2} pairs${m.best[m.deck + i] ? ` · best ${m.best[m.deck + i]} moves` : ""}</small></span><span class="st">${"★".repeat(s)}<i>${"★".repeat(3 - s)}</i></span></button>`; }).join("")}</div></div>`;
  box.querySelectorAll("[data-deck]").forEach(b => b.onclick = () => { m.deck = b.dataset.deck; SP.save(); menu(); });
  const lb = $("#mm2-lang"); if (lb) lb.onclick = () => { m.lang = lang() === "bg" ? "nl" : "bg"; SP.save(); menu(); };
  box.querySelectorAll("[data-lv]").forEach(b => b.onclick = () => play(+b.dataset.lv));
  $("#g-score").textContent = "★ " + totalStars();
}
function play(li) {
  const m = MS(), L = LEVELS[li], pairs = L.cols * L.rows / 2, box = $("#mm2"), deck = m.deck;
  let faces;
  if (deck === "words") { const wc = wordCards().sort(() => Math.random() - .5).slice(0, pairs - (L.gold ? 1 : 0));
    faces = wc.flatMap((it, k) => [{key: "p" + k, html: `<span class="em">${it.pic}</span>`, say: it.en}, {key: "p" + k, html: `<span class="wd">${esc(it.t)}${it.tr ? `<small>${esc(it.tr)}</small>` : ""}</span>`, say: it.t}]); }
  else { const pool = DECKS[deck].cards.slice().sort(() => Math.random() - .5).slice(0, pairs - (L.gold ? 1 : 0)); faces = pool.flatMap(e => [0, 1].map(() => ({key: e, html: `<span class="em">${e}</span>`}))); }
  if (L.gold) faces.push(...[0, 1].map(() => ({key: "gold", html: `<span class="em">🌰</span>`, gold: true})));
  faces.sort(() => Math.random() - .5);
  let open = [], moves = 0, found = 0, combo = 0, best = 0, busy = true, t = 0, done = false;
  box.innerHTML = `<div class="mm2-top"><span class="pill">${["🌱", "🌼", "🌳", "🌲"][li]} ${L.n}</span><span class="pill" id="mm2-mv">0 moves</span><span class="pill" id="mm2-t">0:00</span><span class="sp"></span><span class="pill combo" id="mm2-cb" style="visibility:hidden">combo ×2</span></div>
    <div class="mm2-mid" id="mm2-mid"><div class="mm2-grid" id="mm2-g"></div></div>
    <div class="mm2-bar"><button id="mm2-back" data-back>‹ Levels</button><button id="mm2-re">↻ Restart</button></div>`;
  const g = $("#mm2-g"), mid = $("#mm2-mid");
  const fitGrid = () => { const W = mid.clientWidth, H = mid.clientHeight, gap = 8, cw = Math.floor(Math.min((W - gap * (L.cols - 1)) / L.cols, ((H - gap * (L.rows - 1)) / L.rows) * .78, 110));
    g.style.gridTemplateColumns = `repeat(${L.cols},${cw}px)`; g.style.gridAutoRows = Math.round(cw / .78) + "px"; g.style.setProperty("--cw", cw + "px"); };
  g.innerHTML = faces.map((f, i) => `<button class="mc${f.gold ? " gold" : ""}" data-i="${i}" aria-label="card ${i + 1}"><span class="mc-in"><span class="mc-b">${MUSH}</span><span class="mc-f">${f.html}</span></span></button>`).join("");
  fitGrid(); const ro = new ResizeObserver(fitGrid); ro.observe(mid);
  const cards = [...g.children];
  $("#mm2-back").onclick = () => { ro.disconnect(); menu(); }; $("#mm2-re").onclick = () => { ro.disconnect(); play(li); };
  // a peek at the start: every card shows, then turns over
  cards.forEach(cd => cd.classList.add("up"));
  setTimeout(() => { cards.forEach(cd => cd.classList.remove("up")); busy = false; }, L.peek * 1000 + 300);
  clearInterval(memory.tick); memory.tick = setInterval(() => { if (done || busy && !moves || document.hidden) return; t++; const e = $("#mm2-t"); if (e) e.textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, "0")}`; }, 1000);
  const comboShow = () => { const e = $("#mm2-cb"); if (!e) return; e.style.visibility = combo >= 2 ? "visible" : "hidden"; e.textContent = `combo ×${combo}`; e.classList.add("pop"); setTimeout(() => e.classList.remove("pop"), 160); };
  cards.forEach((cd, i) => cd.onclick = () => {
    if (busy || done || cd.classList.contains("up") || cd.classList.contains("done")) return;
    cd.classList.add("up"); open.push(i); SP.tone(700, 900, .05, "sine", .08);
    if (open.length < 2) return;
    moves++; $("#mm2-mv").textContent = moves + (moves === 1 ? " move" : " moves");
    const [a, b] = open; open = [];
    if (faces[a].key === faces[b].key) {
      combo++; best = Math.max(best, combo); found++;
      setTimeout(() => { cards[a].classList.add("done"); cards[b].classList.add("done"); }, 260);
      SP.tone(660 + combo * 60, 990 + combo * 60, .12, "triangle", .12); if (combo >= 2) comboShow();
      if (faces[a].gold) { busy = true; setTimeout(() => { cards.forEach(c2 => c2.classList.add("up")); SP.SND.coin(); }, 450); setTimeout(() => { cards.forEach(c2 => { if (!c2.classList.contains("done")) c2.classList.remove("up"); }); busy = false; }, 1700); SP.toast("Golden acorn: a quick look at every card!"); }
      if (found === pairs) win();
    } else {
      combo = 0; comboShow(); busy = true;
      setTimeout(() => { cards[a].classList.add("miss"); cards[b].classList.add("miss"); }, 380);
      setTimeout(() => { cards[a].classList.remove("up", "miss"); cards[b].classList.remove("up", "miss"); busy = false; }, 900);
    }
  });
  function win() {
    done = true; clearInterval(memory.tick); ro.disconnect();
    const par = pairs * 1.5, s = moves <= par ? 3 : moves <= pairs * 2.2 ? 2 : 1, key = deck + li, first = !m.stars[key];
    const prevS = m.stars[key] || 0; m.stars[key] = Math.max(prevS, s); if (!m.best[key] || moves < m.best[key]) m.best[key] = moves;
    const acorns = first ? 4 + pairs + s * 2 : Math.max(0, (s - prevS) * 3);
    SP.S.best.memory = totalStars(); if (acorns) { SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin(); }
    SP.S.fun = SP.clamp(SP.S.fun + 12); SP.save(); setTimeout(() => SP.SND.level(), 300);
    setTimeout(() => {
      const o = document.createElement("div"); o.className = "mm2-win";
      o.innerHTML = `<div class="mm2-card" role="dialog"><div style="font-size:44px">${["🌱", "🌼", "🌳", "🌲"][li]}</div><h2>${s === 3 ? "Perfect memory!" : s === 2 ? "Well remembered!" : "All pairs found!"}</h2>
        <div class="stars">${"★".repeat(s)}<i>${"★".repeat(3 - s)}</i></div><p>${moves} moves · ${t / 60 | 0}:${String(t % 60).padStart(2, "0")}${best >= 3 ? ` · best combo ×${best}` : ""}${acorns ? ` · +${acorns} acorns` : ""}</p>
        <p class="mm2-lead">${s < 3 ? `Three stars: ${Math.floor(par)} moves or fewer.` : ""}</p>
        <div class="row" style="justify-content:center;margin-top:8px">${li < LEVELS.length - 1 ? `<button class="go" id="mm2-next">Next level</button>` : ""}<button id="mm2-again">Again</button><button id="mm2-lv">Levels</button></div></div>`;
      box.appendChild(o);
      const nb = $("#mm2-next"); if (nb) nb.onclick = () => play(li + 1);
      $("#mm2-again").onclick = () => play(li); $("#mm2-lv").onclick = menu;
    }, 900);
  }
  $("#g-score").textContent = "★ " + totalStars();
  EXT.memory.peek = () => ({faces: faces.map(f => f.key), moves, found, pairs, combo, busy, done});
}
EXT.memory = {title: "Mushroom memory", noIntro: true, html: `<div class="mm2" id="mm2"></div>`, start: memory, stop: () => clearInterval(memory.tick), reward: () => 0,
  sub: () => { const s = totalStars(); return s ? `★ ${s}` : "find the pairs"; }};
})();
