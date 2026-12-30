/* ============================================================================================================
   sky.js (v0.8.4): the real weather in the meadow (idea 44 of the big round).
   Default: the weather where the other one is (Sofia on his phone, Enschede on hers); the Weather sheet can change that or
   switch it off. Rain: a few light streaks, puddles with rings (they stay for a while after the rain) and now and then a drop
   that slides down the screen. Snow: slow flakes and a thin layer on the ground, the cap, the branch and his spines (it falls
   off when he hops). Wind moves the branch and slants the rain, fog hangs over the hills, thunder is a soft glow in the clouds:
   never a hard flash, never a sound. Quiet on purpose: owner didn't want the mushroom to change (30 Dec).
   Everything that stands still is SVG in the scene; what falls is one small canvas at 30 frames, off while a game is open.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, WX = window.SPENCER_WEATHER, $ = s => document.querySelector(s), PI = Math.PI, TAU = PI * 2;
if (!SP || !WX) return;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const css = document.createElement("style"); css.textContent = `
#wx-fall{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#wx-glass{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.wx-in{animation:wxIn 1.6s ease-out both}@keyframes wxIn{from{opacity:0}}
.wx-cl{animation:wxCl 46s ease-in-out infinite alternate}.wx-cl.b{animation-duration:61s;animation-direction:alternate-reverse}@keyframes wxCl{from{transform:translateX(-16px)}to{transform:translateX(18px)}}
.wx-rg{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:wxRg 2.6s ease-out infinite}@keyframes wxRg{0%{opacity:0;transform:scale(.08)}12%{opacity:.85}70%,100%{opacity:0;transform:scale(1)}}
.wx-fg{animation:wxFg 38s ease-in-out infinite alternate}.wx-fg.b{animation-duration:52s;animation-direction:alternate-reverse}@keyframes wxFg{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
.scene.wx-grey #sun,.scene.wx-grey #sun-halo,.scene.wx-wet #tod-moon,.scene.wx-wet #tod-stars,.scene.under #tod-moon,.scene.under #tod-stars{visibility:hidden}#w-land{transition:filter 1.6s}.scene.wx-rain #w-land{filter:saturate(.82) brightness(.93)}.wx-th{opacity:0;transition:opacity .5s ease-out}.wx-th.on{opacity:.5}#wx-fog{transition:opacity .6s}.scene.dusk #wx-fog,.scene.night #wx-fog{opacity:.35}
#wx-hog,#wx-hog>*{transition:opacity .5s}.wx-seg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}.wx-seg button{min-height:44px;padding:4px 14px;font-size:15px}.wx-seg button[aria-pressed=true]{background:var(--ink);color:var(--panel)}
@media (prefers-reduced-motion:reduce){.wx-cl,.wx-fg,.wx-in{animation:none}.wx-rg{animation:none;opacity:.5;transform:scale(.7)}}`; document.head.appendChild(css);

/* ---------- which weather ---------- */
const NAMES = {frank: "Enschede", kalina: "Sofia"}, DRY = 45 * 6e4;     // puddles dry up in 45 minutes
const who = () => { const m = SP.S.sky; return m === "off" ? "" : NAMES[m] ? m : NET.partner || "kalina"; };
const LV = {51: .25, 53: .3, 55: .4, 56: .25, 57: .4, 61: .5, 63: .75, 65: 1, 66: .5, 67: .8, 80: .55, 81: .75, 82: 1, 95: .9, 96: 1, 99: 1, 71: .4, 73: .7, 75: 1, 77: .35, 85: .5, 86: 1};
let faded = "";
let forced = null;     // tests: SPENCER_SKY.force({code: 63, wind: 10})
function now() {       // {k: kind, lv: 0..1, wind: 0..1} or null
  if (SP.S.wear.bg === "sea" || !who()) return null;      // under water there is no weather
  const w = WX.W(), c = forced || (w && w.c && Date.now() - w.t < 6 * 36e5 && w.c[who()]); if (!c) return null;
  return {k: WX.kind(c.code), lv: LV[c.code] || 0, wind: clamp(((c.wind || 0) - 8) / 40)};
}
const wetKey = () => "spencer-wet-" + who(), wet = () => { try { const t = +localStorage.getItem(wetKey()) || 0; return clamp(1 - (Date.now() - t) / DRY); } catch (e) { return 0; } };
let cur = null;        // what's painted
const rains = s => !!s && (s.k === "rain" || s.k === "drizzle" || s.k === "storm");

/* ---------- what stands still (SVG) ---------- */
const cloud = (x, y, s, f, d) => window.SP_ART.cloud(x, y, s * 1.080, f, d || "#9dafbb");
const PUD = [[58, 278, 42, 10], [196, 288, 52, 10.5], [325, 263, 27, 6.5]];
function puddle([x, y, rx, ry], i, rain, size) {
  const k = .45 + .55 * size, a = rx * k, b = ry * k, P = (u, v) => `${(a * u).toFixed(1)} ${(b * v).toFixed(1)}`;
  const d = i % 2 ? `M${P(-1, .1)}C${P(-1, -.55)} ${P(-.62, -.62)} ${P(-.42, -.8)}S${P(.1, -1.1)} ${P(.38, -.78)}S${P(1, -.75)} ${P(1, -.02)}S${P(.72, .62)} ${P(.42, .72)}S${P(-.05, 1.12)} ${P(-.4, .86)}S${P(-1, .75)} ${P(-1, .1)}z`
    : `M${P(-1, -.1)}C${P(-1, -.8)} ${P(-.55, -1.02)} ${P(-.2, -.86)}S${P(.3, -.72)} ${P(.56, -.7)}S${P(1, -.4)} ${P(1, .12)}S${P(.6, .98)} ${P(.22, .86)}S${P(-.2, .6)} ${P(-.5, .7)}S${P(-1, .55)} ${P(-1, -.1)}z`;
  return `<g class="wx-pd" data-p="${i}" transform="translate(${x} ${y})" opacity="${Math.min(1, size * 3).toFixed(2)}"><path d="${d}" fill="#34481c" stroke="#34481c" stroke-width="2.400" stroke-linejoin="round" opacity=".5"/><path d="${d}" fill="#4d6470"/><path d="${d}" transform="translate(0 ${(b * .13).toFixed(1)}) scale(.985 .87)" fill="url(#g-pud)"/><path d="M${P(-.5, .5)}Q${P(-.2, .66)} ${P(.08, .52)}M${P(.24, .5)}l${(a * .1).toFixed(1)} ${(-b * .05).toFixed(1)}" stroke="#fff" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".7"/>
    ${rain ? [[-.4, .1, 0], [.35, -.2, .9], [.05, .35, 1.7]].map(([u, v, t]) => `<ellipse class="wx-rg" cx="${(a * u).toFixed(1)}" cy="${(b * v).toFixed(1)}" rx="${(a * .3).toFixed(1)}" ry="${(b * .42).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1" style="animation-delay:${(t + i * .37).toFixed(2)}s;animation-duration:${(3.4 - cur.lv * 1.4).toFixed(2)}s"/>`).join("") : ""}
    <ellipse rx="${a + 5}" ry="${Math.max(12, b + 6)}" fill="transparent" style="cursor:pointer"/></g>`;
}
const SNOWCAP = `<path d="M27 122C33 104 52 93.500 73 92.500C97 93 114 104 121 121C118 127 113 125 110 120C106 115 101 118 98 121C93 127 87 122 83 117C78 112 72 116 69 120C64 126 58 123 55 118C51 113 46 116 43 121C39 128 29 128 27 122z" fill="#fff"/><path d="M34 118C41 104 55 98 70 97" stroke="#dbe8f3" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>`;
const SNOWHOG = (() => { const at = (a, q) => [-8 + Math.cos(a * PI) * 60 * q, -50 + Math.sin(a * PI) * 46 * q], N = 12, up = [], dn = [];
  for (let i = 0; i <= N; i++) { const a = 1.13 + i / N * .56, e = Math.sin(i / N * PI); up.push(at(a, 1.200 + .13 * Math.sqrt(e) + (i % 2 ? .015 : -.01))); dn.unshift(at(a, 1.190 - .075 * Math.sqrt(e) + (i % 2 ? -.065 : .045) * Math.sqrt(e))); }
  const L = up.concat(dn), M = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = p => p[0].toFixed(1) + " " + p[1].toFixed(1); let d = "M" + f(M(L[L.length - 1], L[0])); L.forEach((p, i) => { d += "Q" + f(p) + " " + f(M(p, L[(i + 1) % L.length])); });
  let o = `<path d="${d}z" fill="#fff"/>`; for (const [x, y, r] of [[-46, -72, 2.1], [-28, -80, 1.6], [-8, -78, 2.1], [-36, -60, 1.5], [6, -82, 1.5], [-56, -56, 1.7], [-18, -66, 1.3]]) o += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`; return o; })();
const HL = window.SP_ART.HILL;
let shook = 0;         // when the snow last fell off his back
function paint() {
  if (!$("#wx-back")) return; const s = cur = now(), kind = s ? s.k : "", same = kind === faded; faded = kind; const rain = rains(s), snow = !!s && s.k === "snow", grey = rain || snow || !!s && (s.k === "cloudy" || s.k === "fog"), set = (id, h) => { const g = $(id); if (g && g.dataset.h !== h) { g.dataset.h = h; g.innerHTML = same ? h.replace(/ class="wx-in"/g, "") : h; } };
  const sc = $("#scene").classList; sc.toggle("wx-grey", grey && s.k !== "fog"); sc.toggle("wx-wet", grey && s.k !== "cloudy"); sc.toggle("wx-rain", rain); sc.toggle("under", SP.S.wear.bg === "sea");
  if (rain) try { localStorage.setItem(wetKey(), Date.now()); } catch (e) {}
  const w = !s ? 0 : rain ? 1 : snow ? 0 : wet(), size = rain ? .35 + s.lv * .65 : w * .8, f = snow ? "#f2f6fa" : rain ? "#b9c6cf" : "#dbe3e8";
  set("#wx-back", grey ? `<g class="wx-in"><rect y="-390" width="360" height="606" fill="${snow ? "#dde6ee" : rain ? "#8398a6" : "#a9b7bf"}" opacity="${snow ? .5 : rain ? (.24 + s.lv * .16).toFixed(2) : .3}"/><g opacity="${rain ? .8 : .9}"><g class="wx-cl">${cloud(64, -196, 1.25, f)}${cloud(286, -112, 1, f)}</g><g class="wx-cl b">${cloud(190, -212, 1.05, f)}${cloud(40, -92, .8, f)}</g></g>${s.k === "storm" ? `<g class="wx-th" id="wx-th">${cloud(64, -196, 1.25, "#efe9ff", "#d9d2ff")}${cloud(190, -212, 1.05, "#efe9ff", "#d9d2ff")}<rect y="-390" width="360" height="606" fill="#d9d2ff" opacity=".25"/></g>` : ""}</g>` : "");
  set("#wx-hills", snow && SP.S.wear.bg !== "snow" ? `<g class="wx-in" fill="#fff"><path d="${HL.left}" opacity="${(.45 + s.lv * .3).toFixed(2)}"/><path d="${HL.right}" opacity="${(.5 + s.lv * .3).toFixed(2)}"/></g>` : "");
  set("#wx-ground", snow && SP.S.wear.bg !== "snow" ? `<g class="wx-in"><path d="${HL.ground}" fill="url(#g-snw)" opacity="${(.7 + s.lv * .25).toFixed(2)}"/><path d="M20 252q34-9 70 0M236 282q40-9 82 1M96 300q30-7 58 0" stroke="#c4d4e2" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/></g>`
    : w > .02 ? `<g class="wx-in">${PUD.map((p, i) => puddle(p, i, rain, size)).join("")}</g>` : "");
  document.querySelectorAll("#wx-ground .wx-pd").forEach(p => p.onpointerdown = e => { e.stopPropagation(); splash(PUD[+p.dataset.p]); });
  set("#wx-fog", s && s.k === "fog" ? `<g class="wx-in" fill="url(#g-fog)"><g class="wx-fg"><ellipse cx="90" cy="176" rx="190" ry="26"/><ellipse cx="300" cy="150" rx="150" ry="20"/></g><g class="wx-fg b"><ellipse cx="240" cy="204" rx="220" ry="22"/><ellipse cx="60" cy="140" rx="130" ry="16"/></g></g>` : "");
  set("#wx-cap", snow ? `<g class="wx-in">${SNOWCAP}</g>` : ""); set("#wx-hog", snow ? SNOWHOG : ""); const h = $("#wx-hog"); if (h) h.setAttribute("opacity", Date.now() - shook < 12e4 ? 0 : 1);
  let bs = $("#branch-snow"); const wood = $("#branch-wood");
  if (snow && wood && !bs) { bs = document.createElementNS("http://www.w3.org/2000/svg", "path"); bs.id = "branch-snow"; for (const [k, v] of Object.entries({stroke: "#fff", "stroke-width": 4.5, fill: "none", "stroke-linecap": "round", transform: "translate(0 -1)", d: $("#branch-hit").getAttribute("d"), "pointer-events": "none"})) bs.setAttribute(k, v); wood.after(bs); }
  else if (!snow && bs) bs.remove();
  if (window.SPENCER_NATURE) SPENCER_NATURE.B.wind = s ? s.wind : 0;
  run();
}

/* ---------- what falls ---------- */
let fall = null, glass = null, raf = 0, last = 0, w = 0, h = 0, S1 = 1, ox = 0, oy = 0, drops = [], flakes = [], bits = [], beads = [], nextTh = 0;
const X = x => x * S1 + ox, Y = y => (y + 390) * S1 + oy;       // scene units → pixels, like the SVG's "xMidYMax slice"
function size() {
  const sc = $("#scene"); w = sc.clientWidth; h = sc.clientHeight; S1 = Math.max(w / 360, h / 780); ox = (w - 360 * S1) / 2; oy = h - 780 * S1;
  const d = Math.min(2, devicePixelRatio || 1); for (const c of [fall, glass]) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.getContext("2d").setTransform(d, 0, 0, d, 0, 0); }
}
const newDrop = (d, first) => { d.far = R() < .6; d.x = R() * (w + 120) - 20; d.y = first ? R() * h : -30 - R() * 120; d.v = d.far ? 520 + R() * 120 : 760 + R() * 160; d.l = d.far ? 9 + R() * 5 : 16 + R() * 7; d.end = Y(d.far ? 206 + R() * 22 : 236 + R() * 70); return d; };
const newFlake = (f, first) => { f.r = 1.2 + R() * R() * 3.2; f.x = R() * (w + 80) - 40; f.y = first ? R() * h : -10; f.v = 16 + f.r * 11 + R() * 8; f.p = R() * TAU; f.end = Y(212 + (f.r - 1.2) / 3.2 * 90); return f; };
const newBead = (b, first) => { b.x = 14 + R() * (w - 28); b.y = h * (.04 + R() * .6); b.r = 2.6 + R() * R() * 4.4; b.wait = first ? R() * 7 : 1 + R() * 6; b.s = 0; b.stay = 1.500 + R() * 6; b.v = 0; b.tr = []; b.go = 0; b.a = 1; return b; };
const dark = () => { const c = $("#scene").classList; return c.contains("dusk") || c.contains("night"); };
function splash([x, y]) {     // tap a puddle
  SP.tone(520, 180, .16, "sine", .05); SP.tone(900, 420, .1, "triangle", .025); if (calm.matches) return;
  for (let i = 0; i < 16; i++) { const a = -PI / 2 + (R() - .5) * 1.900, v = 90 + R() * 130; bits.push({x: X(x + (R() - .5) * 20), y: Y(y), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, r: 1.300 + R() * 1.700, t: 0, T: .75, c: "215,234,245"}); } run();
}
function shake() {            // he hops: the snow slides off his back and comes back after two minutes
  if (!cur || cur.k !== "snow" || Date.now() - shook < 12e4) return; shook = Date.now(); const g = $("#wx-hog"); if (g) g.setAttribute("opacity", 0); setTimeout(paint, 121e3); if (calm.matches) return;
  for (let i = 0; i < 26; i++) { const a = (1.15 + R() * .57) * PI; bits.push({x: X(197 + Math.cos(a) * 70), y: Y(186 + Math.sin(a) * 56), vx: Math.cos(a) * 60 + (R() - .5) * 70, vy: -50 - R() * 80, g: 260, r: 1.500 + R() * 2.200, t: 0, T: 1.100, c: "255,255,255"}); } run();
}
function wanted() { const r = !calm.matches && rains(cur), s = !calm.matches && cur && cur.k === "snow"; return {rain: r ? Math.round(10 + cur.lv * 46) : 0, snow: s ? Math.round(18 + cur.lv * 40) : 0, glass: r ? Math.round(1.500 + cur.lv * 3) : 0}; }
const paused = () => document.hidden || $("#game").classList.contains("on");
function run() {
  const n = wanted(), on = n.rain || n.snow || bits.length;
  if (on && !fall) { fall = document.createElement("canvas"); fall.id = "wx-fall"; $("#world").after(fall); glass = document.createElement("canvas"); glass.id = "wx-glass"; glass.setAttribute("aria-hidden", "true"); $("#app").appendChild(glass); size(); }
  if (on && !raf && !paused()) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function fit(list, n, make) { while (list.length < n) list.push(make({}, true)); if (list.length > n) list.length = n; }
function frame(t) {
  raf = 0; if (paused()) return; const dt0 = (t - last) / 1000; if (dt0 < .03) { raf = requestAnimationFrame(frame); return; } last = t; const dt = Math.min(.06, dt0), n = wanted();
  fit(drops, n.rain, newDrop); fit(flakes, n.snow, newFlake); fit(beads, n.glass, newBead);
  const c = fall.getContext("2d"), g = glass.getContext("2d"), D = dark(), wind = cur ? cur.wind : 0, sl = -(.07 + wind * .42); c.clearRect(0, 0, w, h); g.clearRect(0, 0, w, h);
  if (drops.length) {
    c.lineCap = "round";
    for (const far of [true, false]) { c.beginPath(); for (const d of drops) { if (d.far !== far) continue; d.y += d.v * dt; d.x += d.v * sl * dt;
        if (d.y >= d.end) { if (!far || R() < .35) for (const q of [-1, 1]) bits.push({x: d.x, y: d.end, vx: q * (14 + R() * 20), vy: -34 - R() * 26, g: 330, r: far ? .7 : 1, t: 0, T: .24, c: D ? "170,200,225" : "240,248,252"}); newDrop(d); continue; }
        c.moveTo(d.x, d.y); c.lineTo(d.x - d.l * sl, d.y - d.l); }
      c.lineWidth = far ? 1.100 : 1.700; c.strokeStyle = D ? `rgba(160,195,225,${far ? .3 : .45})` : `rgba(86,126,156,${far ? .34 : .5})`; c.stroke(); }
  }
  if (flakes.length) { c.fillStyle = D ? "rgba(225,235,248,.8)" : "rgba(255,255,255,.95)"; c.beginPath();
    for (const f of flakes) { f.p += dt * 1.300; f.y += f.v * dt; f.x += (Math.sin(f.p) * 9 - wind * 90) * dt; if (f.y > f.end || f.x < -50) newFlake(f); c.moveTo(f.x + f.r, f.y); c.arc(f.x, f.y, f.r, 0, TAU); } c.fill();
    if (!D) { c.strokeStyle = "rgba(120,150,180,.28)"; c.lineWidth = .7; c.stroke(); } }
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.T) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.fillStyle = `rgba(${b.c},${(.9 * (1 - b.t / b.T)).toFixed(2)})`; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); }
  for (const b of beads) bead(g, b, dt);
  if (cur && cur.k === "storm") { const th = $("#wx-th"); if (!nextTh) nextTh = t + 6000 + R() * 9000; if (th && t > nextTh) { nextTh = t + 15000 + R() * 22000; th.classList.add("on"); setTimeout(() => th.classList.remove("on"), 550); } }
  if (n.rain || n.snow || bits.length) raf = requestAnimationFrame(frame); else { fall.remove(); glass.remove(); fall = glass = null; drops = []; flakes = []; beads = []; }
}
function bead(g, b, dt) {     // a drop on the glass: it appears, hangs, then slides down in little steps and leaves a wet track
  if (b.wait > 0) { b.wait -= dt; return; }
  b.s = Math.min(1, b.s + dt * 2.500);
  if (b.stay > 0) b.stay -= dt; else { b.go -= dt; if (b.go <= 0) { b.go = .25 + R() * .9; b.want = R() < .28 ? 6 : 50 + b.r * (14 + R() * 26); b.side = (R() - .5) * 16; }
    b.v += (b.want - b.v) * Math.min(1, dt * 5); b.y += b.v * dt; b.x += b.side * dt * Math.min(1, b.v / 60);
    if (!b.tr.length || b.y - b.tr[b.tr.length - 1].y > 5) b.tr.push({x: b.x, y: b.y, t: 0, r: R() < .22 ? .8 + R() * 1.100 : 0}); b.r = Math.max(2.200, b.r - dt * .12); if (b.y > h * .86) b.a -= dt * 1.600; }
  for (const q of b.tr) q.t += dt; while (b.tr.length && b.tr[0].t > 2.600) b.tr.shift();
  if (b.y > h + 12 || b.a <= 0) { newBead(b); return; }
  g.lineCap = "butt"; for (let i = 1; i < b.tr.length; i++) { const p = b.tr[i - 1], q = b.tr[i], a = (1 - q.t / 2.600) * (dark() ? .09 : .16) * b.a; g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.lineWidth = b.r * 1.050; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); if (q.r) { g.fillStyle = `rgba(255,255,255,${(a * 3).toFixed(3)})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fill(); } }
  const r = b.r * b.s, L = r * (1.150 + Math.min(.9, b.v / 150)); g.globalAlpha = b.a;
  g.beginPath(); g.moveTo(b.x, b.y - L * 1.250); g.bezierCurveTo(b.x + r * .75, b.y - L * .45, b.x + r, b.y - r * .1, b.x + r, b.y + r * .15); g.arc(b.x, b.y + r * .15, r, 0, PI); g.bezierCurveTo(b.x - r, b.y - r * .1, b.x - r * .75, b.y - L * .45, b.x, b.y - L * 1.250); g.closePath();
  const q = g.createLinearGradient(b.x, b.y - L, b.x, b.y + r * 1.200); q.addColorStop(0, "rgba(40,62,80,.26)"); q.addColorStop(.55, "rgba(190,214,230,.22)"); q.addColorStop(1, "rgba(255,255,255,.62)"); g.fillStyle = q; g.fill(); g.strokeStyle = "rgba(38,58,74,.3)"; g.lineWidth = .7; g.stroke();
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(b.x - r * .36, b.y - r * .2, r * .17, r * .3, .3, 0, TAU); g.fill(); g.globalAlpha = 1;
}
addEventListener("resize", () => { if (fall) { size(); drops = []; flakes = []; } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
setInterval(() => { if (!document.hidden) { const s = now(); if (JSON.stringify(s) !== JSON.stringify(cur) || (s && !rains(s))) paint(); else { if (rains(s)) try { localStorage.setItem(wetKey(), Date.now()); } catch (e) {} run(); } } }, 3000);
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#hog")) setTimeout(shake, 120); });
SP.gameCloseHooks.push(() => setTimeout(run, 300));

/* ---------- the choice, in the Weather sheet ---------- */
const seg = () => { const m = SP.S.sky || "", d = NET.partner || "kalina", on = m === "off" ? "off" : NAMES[m] ? m : d;
  return `<h3>In Spencer's meadow</h3><div class="wx-seg">${[[d, NAMES[d]], [d === "kalina" ? "frank" : "kalina", NAMES[d === "kalina" ? "frank" : "kalina"]], ["off", "Off"]].map(([k, t]) => `<button data-sky="${k}" aria-pressed="${k === on}">${t}</button>`).join("")}</div>`; };
function wire() { SP.sheet.querySelectorAll("[data-sky]").forEach(b => b.onclick = () => { SP.S.sky = b.dataset.sky; SP.save(); SP.sheet.querySelectorAll("[data-sky]").forEach(x => x.setAttribute("aria-pressed", x === b)); paint(); }); }
window.SPENCER_SKY = {paint, seg, wire, now, shake, force: f => { forced = f; paint(); }, get on() { return {raf: !!raf, drops: drops.length, flakes: flakes.length, beads: beads.length}; }};
paint();
})();
