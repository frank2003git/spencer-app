/* ===================== bath.js: bath time (v0.6.2) =====================
   Owner: "add an interactive cleaning / showering menu (with the real hedgehog: think of ingenious ways to use the motion
   sensor and the button), and a bar for cleanliness at the top; multiple elements of cleaning, out of the box, creative".
   Five things to do, each with its own trick on the real hedgehog (and all of them with a finger too):
     Bubble scrub   tilt him to steer the sponge, scrub him in quick little circles: the wobble is the scrubbing
     Rinse          he IS the watering can: his nose is the spout, tip it down to pour, turn him to aim
     Dry off        shake him like a wet dog, pat his back like a towel (he feels the pat), hold his nose for the hair dryer
     Spine spa      steer the tweezers, hold the nose and tug to pluck leaves and burrs (gently for Shelly the snail),
                    then comb with the grain: sweep him from nose to tail (the other way: ouch!)
     Brush teeth    tilt to pick the teeth, brush with tiny fast wiggles, tip him forward to rinse and spit
   Cleanliness drains slowly (faster after games outside), mud, leaves, smells and flies show on Spencer at home.
   The game screen hosts the bath (SP.startGame("bath")); motion from arcade.js (window.SPENCER_ARC). */
(() => {
const SP = window.SP, ARC = window.SPENCER_ARC, NET = window.NET; if (!SP) return;
const MO = ARC ? ARC.MO : {h: {}}, live = () => !!ARC && ARC.live();
const $ = s => document.querySelector(s), TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pc = v => Math.max(0, Math.min(100, +v || 0)), lerp = (a, b, t) => a + (b - a) * t;
const ang = (a, b) => { let d = a - b; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const quiet = () => MO.hogSound && MO.hogSound();
const tone = (...a) => { if (!quiet()) SP.tone(...a); };
/* v0.6.4 owner: "more vibration". Every cue goes to the hedgehog (sound + his vibration motor, firmware cues: brush = purr,
   dry = shiver, wobble = a silent tick, grab, drop, crunch, splash, polish, oops, win). On a phone without him, a short buzz. */
const PHONE = {grab: 10, drop: 18, crunch: 30, ding: 14, polish: [12, 50, 12], oops: 45, splash: 8, win: [20, 60, 20, 60, 40], dry: 25, hover: 6};
const last = {};
const cue = (n, gap = 0) => { const now = performance.now(); if (gap && now - (last[n] || 0) < gap * 1000) return; last[n] = now;
  if (live()) { if (MO.cue) MO.cue(n); } else if (PHONE[n] && navigator.vibrate) { try { navigator.vibrate(PHONE[n]); } catch (e) {} } };
function mix(a, b, t) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); }

/* ---------- state: SP.S.clean (0..100) and SP.S.bath ---------- */
function B() {
  const S = SP.S; if (!S.bath || typeof S.bath !== "object") S.bath = {}; const b = S.bath, now = Date.now();
  if (!(S.clean >= 0)) S.clean = 80;
  if (b.leaves == null) b.leaves = 2; if (!b.leafT) b.leafT = now; if (b.foam == null) b.foam = 0; if (b.wet == null) b.wet = 0;
  if (!b.teethAt) b.teethAt = 0; if (!b.shine) b.shine = 0; if (!b.full) b.full = "";
  const add = Math.floor((now - b.leafT) / (9 * 3.6e6)); if (add > 0) { b.leaves = Math.min(5, b.leaves + add); b.leafT += add * 9 * 3.6e6; }   // a leaf every 9 hours
  if (b.wet && now - (b.wetT || 0) > 40 * 6e4) b.wet = 0;          // he dries by himself after 40 minutes
  if (b.foam && now - (b.foamT || 0) > 2 * 3.6e6) b.foam = 0;      // bubbles pop after two hours
  return b;
}
/* v0.6.12 owner: "after the scrubbing is fully done it still says needs it at the scrubbing". The mud came only from the
   clean %, which only reaches full after rinsing and drying. Scrubbing now earns a credit of spots that stay gone; the credit
   shrinks as he gets cleaner anyway, and new mud (the clean % dropping again later) shows up as before. */
const mudRaw = () => clamp(Math.round((100 - SP.S.clean) / 11), 0, 8);
const mudCount = () => { const b = SP.S.bath || {}, raw = mudRaw(); if (b.mudCredit > raw) b.mudCredit = raw; return Math.max(0, raw - (b.mudCredit || 0)); };
const teethDue = () => Date.now() - B().teethAt > 20 * 3.6e6;
// mud spots on Spencer, in the units of his drawing (feet at 0,0, nose at about 87,-38)
const MUD = [[-46, -64, 12], [-20, -88, 10], [6, -94, 9], [-6, -62, 13], [-38, -38, 10], [22, -76, 8], [34, -34, 7], [-58, -26, 9]];
const SLOTS = [0.92, 0.8, 0.68, 0.56, 0.44, 0.36];               // where leaves sit along his back (angles × π)

/* ---------- Spencer on canvas (same shapes as the home screen; spines flatten when wet, puff up when dry) ---------- */
const tip = (a, out = 1) => [-8 + (60 + 20 * out) * Math.cos(a * PI), -50 - (46 + 20 * out) * Math.sin(a * PI)];
/* v0.9.0: the same Spencer as at home (art.js): the same rows of spines, only longer when he's fluffy, short and dark when he's wet,
   and up on end when he bristles. The flat shapes are made once. */
const ART = window.SP_ART, P2 = {}, shape = k => P2[k] || (P2[k] = new Path2D(ART[k])), EARS = () => P2.ears || (P2.ears = ART.EAR.map(([d, f]) => [new Path2D(d), f]));
function spines(c, row, wet, fl, br, t, D) {
  const S = wet * -.42 + fl * .42, body = new Path2D(), tip = new Path2D();
  for (let i = 0; i < row.list.length; i++) { const [bx, by, a0, L0, w0] = row.list[i], L = L0 * (1 + S), w = w0 * (1 - wet * .28 + fl * .12), a = a0 + wet * .22 + (fl * .05 + br * .06) * Math.sin(t * 5 + i * 1.7) - br * .05, x = Math.cos(a), y = Math.sin(a), p = (u, v) => [bx + x * u - y * v, by + y * u + x * v];
    body.moveTo(...p(-6, w * .5)); body.quadraticCurveTo(...p(0, w * 1.15), ...p(L * .3, w * .95)); body.quadraticCurveTo(...p(L * .7, w * .5), ...p(L, -w * .25)); body.quadraticCurveTo(...p(L * .62, -w * .95), ...p(L * .25, -w)); body.quadraticCurveTo(...p(0, -w * 1.1), ...p(-6, -w * .5)); body.closePath();
    tip.moveTo(...p(L * .56, 0)); tip.lineTo(...p(L * .7, w * .42)); tip.lineTo(...p(L, -w * .25)); tip.lineTo(...p(L * .7, -w * .74)); tip.closePath(); }
  c.fillStyle = D(row.col); c.fill(body); c.fillStyle = D(row.tip); c.globalAlpha = .88 - wet * .3; c.fill(tip); c.globalAlpha = 1;
}
function drawHog(c, x, y, k, o = {}) {
  const wet = o.wet || 0, fl = o.fluff || 0, t = o.t || 0, D = v => wet ? mix(v, "#140d06", wet * .38) : v, W = v => wet ? mix(v, "#7a5836", wet * .3) : v, paw = (px, py, s, f) => { c.save(); c.translate(px, py); c.scale(s, s); c.fillStyle = D(f); c.fill(shape("PAW")); c.restore(); };
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(k, k); c.lineJoin = "round"; c.lineCap = "round";
  if (!o.noShadow) { c.fillStyle = "#00000033"; c.beginPath(); c.ellipse(4, 2.5, 66, 6.5, 0, 0, TAU); c.fill(); }
  paw(-24, -2, .9, "#3d2917"); paw(38, -2, .85, "#3d2917");
  c.fillStyle = D("#432c1a"); c.beginPath(); c.ellipse(-8, -50, 58, 44.5, 0, 0, TAU); c.fill();
  c.fillStyle = W("#e6c9a0"); c.fill(shape("BELLY")); c.globalAlpha = .55; c.fillStyle = W("#d2ad7d"); c.fill(shape("BELLY2")); c.globalAlpha = 1;
  const R = ART.COAT.rows, N = R.length; if (!P2.under) P2.under = new Path2D(ART.COAT.under);
  R.forEach((row, i) => { if (i === N - 2) { c.fillStyle = D("#75522f"); c.fill(P2.under); } spines(c, row, wet, fl, o.bristle || 0, t, D); });
  if (fl > .25) { c.strokeStyle = `rgba(232,206,160,${(fl - .25) * .6})`; c.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const a = PI * (1.06 - i * .033), [px, py] = tip(a / PI, .8 + .25 * fl); c.beginPath(); c.arc(px, py, 2.4 + Math.sin(t * 3 + i) * .4, 0, PI); c.stroke(); } }
  if (o.sheen) { c.strokeStyle = `rgba(255,255,255,${.4 * o.sheen})`; c.lineWidth = 4; c.beginPath(); c.ellipse(-8, -50, 50, 37, 0, PI * 1.12, PI * 1.62); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.ellipse(-8, -50, 42, 30, 0, PI * 1.18, PI * 1.5); c.stroke(); }
  if (wet > .05) { c.strokeStyle = `rgba(200,230,255,${.45 * wet})`; c.lineWidth = 2.2; for (const [a0, a1, r] of [[1.1, 1.35, 44], [1.4, 1.62, 50], [1.25, 1.45, 30]]) { c.beginPath(); c.ellipse(-8, -50, r, r * .78, 0, PI * a0, PI * a1); c.stroke(); } }
  c.globalAlpha = .36; c.fillStyle = W("#b98f5e"); c.fill(shape("CHIN")); c.globalAlpha = 1; paw(-37, -2, 1, "#5a3f28"); paw(27, -2, 1, "#5a3f28");
  if (!P2.fur) P2.fur = new Path2D(ART.COAT.fur); c.fillStyle = W("#dfc096"); c.fill(P2.fur); c.fillStyle = W("#e6c9a0"); c.fill(shape("FACE")); c.globalAlpha = .5; c.fillStyle = W("#cfa877"); c.fill(shape("JAW")); c.globalAlpha = .55; c.strokeStyle = W("#f6e4c8"); c.lineWidth = 2.2; c.stroke(shape("BROW")); c.globalAlpha = 1;
  c.save(); c.translate(-2.5, 5.5); for (const [d, f] of EARS()) { c.fillStyle = f === "#dcb98c" ? W(f) : f; c.fill(d); } c.restore();
  c.fillStyle = `rgba(255,140,165,${.45 + (o.blush || 0) * .45})`; c.beginPath(); c.ellipse(52, -33, 10 + (o.blush || 0) * 3, 6.5 + (o.blush || 0) * 2, 0, 0, TAU); c.fill();
  c.strokeStyle = "#1d1712"; c.fillStyle = "#1d1712"; c.lineWidth = 3;
  const eye = o.eye || "open";
  if (eye === "open") { c.beginPath(); c.ellipse(48, -50, 5.5, 6.8, 0, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(50, -53, 2, 0, TAU); c.fill(); }
  else if (eye === "happy") { c.beginPath(); c.moveTo(42, -50); c.quadraticCurveTo(48, -58, 54, -50); c.stroke(); }
  else if (eye === "closed") { c.beginPath(); c.moveTo(42, -50); c.quadraticCurveTo(48, -45, 54, -50); c.stroke(); }
  else if (eye === "squint") { c.beginPath(); c.moveTo(42, -54); c.lineTo(54, -50); c.lineTo(42, -46); c.stroke(); }
  if (o.mouth !== "open") { c.strokeStyle = "#3a2a1a"; c.lineWidth = 2; c.beginPath(); if (o.mouth === "o") { c.ellipse(69, -26, 3.2, 3.8, 0, 0, TAU); c.fillStyle = "#6a2a2a"; c.fill(); } else if (o.mouth === "grin") { c.moveTo(62, -29); c.quadraticCurveTo(69, -21, 76, -29); } else { c.moveTo(64, -28); c.quadraticCurveTo(69, -24, 74, -28); } c.stroke(); }
  c.fillStyle = "#1d1712"; c.beginPath(); c.arc(87, -38, 7.5, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(85, -41, 2.2, 0, TAU); c.fill();
  c.restore();
}
const smoothC = (c, pts, x, y) => { const N = pts.length, m = (a, b) => [(a[0] + b[0]) / 2 + x, (a[1] + b[1]) / 2 + y]; c.beginPath(); c.moveTo(...m(pts[N - 1], pts[0])); pts.forEach((p, k) => c.quadraticCurveTo(p[0] + x, p[1] + y, ...m(p, pts[(k + 1) % N]))); c.closePath(); };
function mud(c, x, y, r, a, seed) { if (a <= .01) return; const [out, inn, dr] = ART.splash(Math.round(seed * 3) % 40, r); c.globalAlpha = Math.min(1, a * 1.1); c.fillStyle = "#3f2812"; smoothC(c, out, x, y); c.fill(); for (const [u, v, q] of dr) { c.beginPath(); c.arc(x + u, y + v, q, 0, TAU); c.fill(); } c.fillStyle = "#5e3f20"; smoothC(c, inn, x, y); c.fill(); c.strokeStyle = "#9a7850"; c.lineWidth = Math.max(1, r * .1); c.lineCap = "round"; c.beginPath(); c.moveTo(x - r * .4, y - r * .28); c.quadraticCurveTo(x - r * .15, y - r * .5, x + r * .15, y - r * .4); c.stroke(); c.globalAlpha = 1; }
function bubble(c, x, y, r, a = 1) { c.globalAlpha = a; c.fillStyle = "rgba(255,255,255,.82)"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "rgba(150,200,230,.7)"; c.lineWidth = 1; c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x - r * .35, y - r * .35, r * .22, 0, TAU); c.fill(); c.globalAlpha = 1; }
function leafItem(c, it, x, y, s, t) {
  c.save(); c.translate(x, y); c.rotate((it.rot || 0) + Math.sin(t * 9) * (it.wig || 0) * .25); c.scale(s, s);
  if (it.k === "leaf" || it.k === "maple") {
    c.fillStyle = it.k === "leaf" ? "#e08a2a" : "#c8402a"; c.beginPath();
    if (it.k === "leaf") { c.moveTo(-13, 0); c.bezierCurveTo(-9, -1, -7, -7, -.5, -8); c.bezierCurveTo(6, -8.500, 11, -4.500, 14, 0); c.bezierCurveTo(10, 4.500, 5, 7.500, -1, 7); c.bezierCurveTo(-7, 6, -9, 1, -13, 0); }
    else { for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * .62, r = i % 2 ? 8 : 12; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 3); c.lineTo(Math.cos(a + .31) * 5, Math.sin(a + .31) * 5 + 3); } }
    c.fill(); c.strokeStyle = "#7a3a14"; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 0); c.lineTo(10, 0); c.stroke();
  } else if (it.k === "twig") { c.strokeStyle = "#7a5a3a"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-13, 3); c.lineTo(13, -3); c.moveTo(2, 0); c.lineTo(8, -8); c.stroke(); c.fillStyle = "#6a9a3a"; c.beginPath(); c.ellipse(9, -9, 3, 1.6, -.6, 0, TAU); c.fill(); }
  else if (it.k === "burr") { c.fillStyle = "#8a7a3a"; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 6 : 10; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = "#a8964a"; c.beginPath(); c.arc(-1, -1, 4, 0, TAU); c.fill(); }
  else if (it.k === "berry") { c.fillStyle = "#4a4a9a"; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.fillStyle = "#8a8ad8"; c.beginPath(); c.arc(-2, -2, 1.6, 0, TAU); c.fill(); c.strokeStyle = "#3a5a2a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -6); c.lineTo(2, -10); c.stroke(); }
  else if (it.k === "snail") {
    const hid = it.hide > 0;
    if (!hid) { c.fillStyle = "#c8b48a"; c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(6, 8, 13, 2); c.quadraticCurveTo(14, -2, 10, -2); c.lineTo(-6, 2); c.fill();
      c.strokeStyle = "#c8b48a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(11, -1); c.lineTo(13, -8); c.moveTo(9, -1); c.lineTo(9, -7); c.stroke(); c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(13, -8, 1.2, 0, TAU); c.arc(9, -7, 1.1, 0, TAU); c.fill(); }
    c.fillStyle = "#b8743a"; c.beginPath(); c.arc(-1, -2, 8, 0, TAU); c.fill(); c.strokeStyle = "#7a4a1e"; c.lineWidth = 1.4; c.beginPath(); for (let a = 0; a < TAU * 2; a += .2) { const r = 7 - a * .5; c.lineTo(-1 + Math.cos(a) * r, -2 + Math.sin(a) * r); } c.stroke();
  }
  c.restore();
}

/* ---------- the bathroom (painted once per size) ---------- */
let lay = null;
function room(w, h, kind) {
  const key = `${kind}:${w}x${h}:${dark()}`; if (lay && lay.key === key) return lay.cv;
  const d = Math.min(2, devicePixelRatio || 1), cv = document.createElement("canvas"); cv.width = w * d; cv.height = h * d; const c = cv.getContext("2d"); c.scale(d, d);
  const D = dark(), floorY = h * (kind === "mat" ? .66 : .8);
  const g = c.createLinearGradient(0, 0, 0, floorY); g.addColorStop(0, D ? "#24333b" : "#e4f2ee"); g.addColorStop(1, D ? "#1c2930" : "#cfe6df"); c.fillStyle = g; c.fillRect(0, 0, w, floorY);
  const T = 34; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < floorY; y += T) for (let x = (y / T % 2) * -T / 2; x < w; x += T) { c.fillStyle = D ? `rgba(255,255,255,${.015 + rnd() * .03})` : `rgba(255,255,255,${.12 + rnd() * .2})`; c.fillRect(x + 1.5, y + 1.5, T - 3, T - 3); }
  c.fillStyle = D ? "#2c3f48" : "#a9d3c8"; c.fillRect(0, floorY - h * .2, w, 10); c.fillStyle = D ? "#ffffff10" : "#ffffff70"; c.fillRect(0, floorY - h * .2, w, 3);
  // a shelf with a plant, soap and bath salts
  const sy = h * .2, sx = w * .06; c.fillStyle = D ? "#6a5038" : "#c99a6a"; c.fillRect(sx, sy, w * .34, 7); c.fillStyle = "#00000022"; c.fillRect(sx, sy + 7, w * .34, 4);
  c.fillStyle = "#d26a4a"; c.beginPath(); c.moveTo(sx + 10, sy); c.lineTo(sx + 34, sy); c.lineTo(sx + 30, sy - 20); c.lineTo(sx + 14, sy - 20); c.fill();
  c.fillStyle = "#5f8a3a"; for (let i = 0; i < 7; i++) { c.save(); c.translate(sx + 22, sy - 20); c.rotate(-1.2 + i * .4); c.beginPath(); c.ellipse(0, -12, 4.5, 12, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = "#f2a8c0"; c.beginPath(); c.roundRect(sx + 50, sy - 30, 20, 30, 6); c.fill(); c.fillStyle = "#fff"; c.fillRect(sx + 56, sy - 38, 8, 9); c.fillRect(sx + 58, sy - 42, 10, 4);
  c.fillStyle = "#ffffff99"; c.fillRect(sx + 54, sy - 20, 12, 10);
  c.fillStyle = D ? "#b8d0e8aa" : "#d8ecf8"; c.beginPath(); c.roundRect(sx + 82, sy - 24, 26, 24, 4); c.fill(); c.fillStyle = "#c8a8e8"; c.fillRect(sx + 84, sy - 12, 22, 10); c.fillStyle = "#a8763a"; c.fillRect(sx + 80, sy - 28, 30, 5);
  // a striped towel on a hook
  const tx = w * .9, ty = h * .41; c.fillStyle = D ? "#8a7a6a" : "#9a8a7a"; c.beginPath(); c.arc(tx, ty - 8, 4, 0, TAU); c.fill();
  c.fillStyle = "#f3e6cf"; c.beginPath(); c.moveTo(tx - 22, ty); c.lineTo(tx + 22, ty); c.lineTo(tx + 18, ty + 80); c.quadraticCurveTo(tx, ty + 86, tx - 18, ty + 80); c.fill();
  c.fillStyle = "#d23a2c"; for (const y of [12, 30, 62]) c.fillRect(tx - 21 + y * .05, ty + y, 42 - y * .1, 7);
  // floor
  const fg = c.createLinearGradient(0, floorY, 0, h); fg.addColorStop(0, D ? "#4a3828" : "#d8ac7a"); fg.addColorStop(1, D ? "#3a2a1e" : "#c08e5a"); c.fillStyle = fg; c.fillRect(0, floorY, w, h - floorY);
  c.strokeStyle = "#00000022"; c.lineWidth = 1.5; for (let y = floorY + 16; y < h; y += 16 + (y - floorY) * .08) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  for (let i = 0; i < 9; i++) { const y = floorY + 8 + rnd() * (h - floorY), x = rnd() * w; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.stroke(); }
  c.fillStyle = "#00000030"; c.fillRect(0, floorY, w, 3);
  if (kind === "mat") {   // a fluffy round bath mat
    const mx = w * .48, my = h * .75; c.fillStyle = D ? "#4a6a7a" : "#9ad0e0"; c.beginPath(); c.ellipse(mx, my, w * .4, h * .05, 0, 0, TAU); c.fill();
    c.strokeStyle = D ? "#5a7a8a" : "#b8e0ec"; c.lineWidth = 2; for (let r = .32; r > .1; r -= .07) { c.beginPath(); c.ellipse(mx, my, w * r, h * .05 * r / .4, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = D ? "#4a6a7a" : "#9ad0e0"; c.lineWidth = 2.4; for (let a = 0; a < TAU; a += .09) { const x = mx + Math.cos(a) * w * .4, y = my + Math.sin(a) * h * .05; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 4); c.stroke(); }
  }
  if (kind === "mirror") {   // a round mirror and the edge of the sink
    const mx = w * .56, my = h * .42, mr = Math.min(w * .44, h * .3);
    c.fillStyle = D ? "#8a6a48" : "#c99a6a"; c.beginPath(); c.arc(mx, my, mr + 9, 0, TAU); c.fill();
    const mg = c.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr); mg.addColorStop(0, D ? "#3a4e5a" : "#e8f6fa"); mg.addColorStop(1, D ? "#22323a" : "#b8d8e2"); c.fillStyle = mg; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    c.strokeStyle = "#ffffff60"; c.lineWidth = 6; c.beginPath(); c.moveTo(mx - mr * .5, my - mr * .6); c.lineTo(mx - mr * .1, my - mr * .95); c.moveTo(mx - mr * .25, my - mr * .3); c.lineTo(mx + mr * .1, my - mr * .7); c.stroke();
    c.fillStyle = D ? "#d8e0e4" : "#ffffff"; c.beginPath(); c.roundRect(-10, h * .78, w + 20, h * .08, 14); c.fill(); c.fillStyle = "#00000018"; c.fillRect(0, h * .84, w, h * .02);
    c.fillStyle = "#b8c4c8"; c.beginPath(); c.roundRect(w * .74, h * .7, 14, h * .09, 4); c.fill(); c.beginPath(); c.roundRect(w * .74, h * .7, 46, 10, 5); c.fill();
  }
  lay = {key, cv}; return cv;
}
function tub(c, cx, top, W, H, part, X) {   // the acorn-cup tub: "back" = inside and the water, "front" = the wall in front of him
  const rx = W / 2, ry = W * .1;
  if (part === "back") {
    c.fillStyle = "#7a4a24"; c.beginPath(); c.ellipse(cx, top, rx, ry, 0, 0, TAU); c.fill();
    const wg = c.createLinearGradient(0, top - ry, 0, top + ry); wg.addColorStop(0, "#9fd8f0"); wg.addColorStop(1, "#6ab8e0"); c.fillStyle = wg;
    c.save(); c.beginPath(); c.ellipse(cx, top, rx - 7, ry - 4, 0, 0, TAU); c.clip(); c.beginPath(); c.moveTo(cx - rx, top + ry * 3); for (let i = 0; i < WN; i++) c.lineTo(cx - rx + W * i / (WN - 1), top - ry * .35 + X.water.h[i] * .7); c.lineTo(cx + rx, top + ry * 3); c.fill(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < WN; i++) c.lineTo(cx - rx + W * i / (WN - 1), top - ry * .35 + X.water.h[i] * .7); c.stroke(); c.restore();
    return;
  }
  // water in front of him (see-through), then the cup wall, its scales and the rim
  c.save(); c.beginPath(); c.moveTo(cx + rx - 7, top - 11); c.lineTo(cx + rx - 7, top); c.ellipse(cx, top, rx - 7, ry - 4, 0, 0, PI); c.lineTo(cx - rx + 7, top - 11); c.closePath(); c.clip(); c.fillStyle = "rgba(120,190,230,.72)"; c.beginPath(); c.moveTo(cx - rx, top + ry + 6); for (let i = 0; i < WN; i++) c.lineTo(cx - rx + W * i / (WN - 1), top - 2 + X.water.h[i]); c.lineTo(cx + rx, top + ry + 6); c.fill();
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy = top + 3 + i * 4, ph = X.t * 2 + i; c.beginPath(); for (let x = cx - rx; x < cx + rx; x += 8) c.lineTo(x, yy + Math.sin(x * .05 + ph) * 1.4 + X.slosh * (x - cx) * .05); c.stroke(); } c.restore();
  const wall = () => { c.beginPath(); c.moveTo(cx - rx, top); c.bezierCurveTo(cx - rx, top + H * .85, cx - rx * .55, top + H, cx, top + H); c.bezierCurveTo(cx + rx * .55, top + H, cx + rx, top + H * .85, cx + rx, top); c.ellipse(cx, top, rx, ry, 0, 0, PI); c.closePath(); };
  const og = c.createLinearGradient(cx - rx, 0, cx + rx, 0); og.addColorStop(0, "#8a5328"); og.addColorStop(.4, "#b8783e"); og.addColorStop(1, "#7a4620");
  c.fillStyle = "#5a3418"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * rx * .55, top + H * .96, 12, 7, 0, 0, TAU); c.fill(); }
  wall(); c.fillStyle = og; c.fill();
  c.save(); wall(); c.clip(); c.strokeStyle = "#6a3c1a"; c.lineWidth = 1.6; c.globalAlpha = .55;
  for (let row = 0; row < 7; row++) { const yy = top + ry * .6 + row * H * .14, off = row % 2 ? 9 : 0; for (let x = cx - rx - 20 + off; x < cx + rx + 20; x += 18) { c.beginPath(); c.moveTo(x - 9, yy); c.quadraticCurveTo(x, yy + 12, x + 9, yy); c.stroke(); } }
  c.globalAlpha = 1; const hl = c.createLinearGradient(0, top, 0, top + H); hl.addColorStop(0, "#ffffff22"); hl.addColorStop(1, "#00000030"); c.fillStyle = hl; c.fillRect(cx - rx, top, W, H); c.restore();
  c.strokeStyle = "#d8a066"; c.lineWidth = 5; c.beginPath(); c.ellipse(cx, top, rx - 2, ry - 1, 0, 0, PI); c.stroke();
  c.strokeStyle = "#6a3c1a"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, top, rx, ry, 0, 0, PI); c.stroke();
}
function duck(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.fillStyle = "#f6c62a"; c.beginPath(); c.ellipse(0, 0, 14, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(8, -9, 7, 0, TAU); c.fill();
  c.fillStyle = "#e88a1a"; c.beginPath(); c.moveTo(14, -10); c.lineTo(21, -8); c.lineTo(14, -6); c.fill();
  c.fillStyle = "#1d1712"; c.beginPath(); c.arc(10, -11, 1.4, 0, TAU); c.fill(); c.fillStyle = "#e8b01a"; c.beginPath(); c.ellipse(-3, -2, 7, 4, -.3, 0, TAU); c.fill();
  c.restore();
}
function can(c, x, y, s, a, dir = 1) {   // a toadstool watering can; returns the spout tip
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(a); c.scale(s, s); c.lineCap = "round"; c.lineJoin = "round";
  c.strokeStyle = "#9c2015"; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, -15); c.bezierCurveTo(-18, -44, 16, -44, 12, -15); c.stroke(); c.beginPath(); c.moveTo(-24, -8); c.bezierCurveTo(-44, -8, -42, 16, -23, 13); c.stroke();
  c.fillStyle = "#b92d20"; c.beginPath(); c.moveTo(16, 4); c.quadraticCurveTo(36, 0, 50, -18); c.lineTo(56, -12); c.quadraticCurveTo(42, 10, 18, 17); c.closePath(); c.fill();
  c.save(); c.translate(56, -17); c.rotate(-.75); c.fillStyle = "#d9c5a4"; c.beginPath(); c.moveTo(-6, -4); c.lineTo(3, -9); c.lineTo(3, 9); c.lineTo(-6, 4); c.closePath(); c.fill(); c.fillStyle = "#efe2c8"; c.beginPath(); c.ellipse(3, 0, 3, 9, 0, 0, TAU); c.fill(); c.fillStyle = "#8d7c66"; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(3.4, i * 4.6, 1, 0, TAU); c.fill(); } c.restore();
  const body = new Path2D("M-20 -17C-12 -20.500 10 -20.500 18 -17C22 -6 24 8 23 17C22 23 -24 23 -26 17C-27 8 -24 -6 -20 -17z"); c.fillStyle = "#d23a2c"; c.fill(body); c.save(); c.clip(body); c.fillStyle = "#a92619"; c.globalAlpha = .45; c.beginPath(); c.ellipse(-2, 25, 28, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.fillStyle = "#f6f1e4"; for (const [dx, dy, u, v] of [[-13, -5, 5, 5.4], [6, 5, 6.4, 6.2], [-9, 13, 3.6, 3.2], [13, -9, 3.2, 3.6], [20, 14, 3.4, 4]]) { c.beginPath(); c.ellipse(dx, dy, u, v, 0, 0, TAU); c.fill(); } c.restore();
  c.fillStyle = "#a92619"; c.beginPath(); c.ellipse(-1, -17.500, 19, 3.4, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3; c.beginPath(); c.moveTo(-19.500, -10); c.quadraticCurveTo(-22, 2, -21.500, 11); c.stroke();
  c.restore();
  const cs = Math.cos(a), sn = Math.sin(a); return [x + dir * (58 * cs + 14 * sn) * s, y + (58 * sn - 14 * cs) * s];
}
function dryer(c, x, y, s, on, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "#7ac0b0"; c.beginPath(); c.roundRect(-8, 0, 14, 40, 6); c.fill();
  c.fillStyle = "#8ad0c0"; c.beginPath(); c.ellipse(-4, -2, 22, 18, 0, 0, TAU); c.fill(); c.fillStyle = "#6ab0a0"; c.beginPath(); c.roundRect(10, -10, 30, 18, 5); c.fill();
  c.fillStyle = "#3a5a52"; c.beginPath(); c.ellipse(-6, -2, 9, 9, 0, 0, TAU); c.fill(); c.strokeStyle = "#8ad0c0"; c.lineWidth = 2; c.save(); c.translate(-6, -2); c.rotate(on ? t * 30 : 0); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -7); c.stroke(); } c.restore();
  c.fillStyle = on ? "#f2c94c" : "#4a6a62"; c.beginPath(); c.arc(-1, 26, 3, 0, TAU); c.fill();
  c.restore();
}
function brush(c, x, y, s, a, foam) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = "#5aa8d8"; c.beginPath(); c.roundRect(-70, -4, 64, 8, 4); c.fill(); c.fillStyle = "#ffffff50"; c.fillRect(-66, -3, 50, 2);
  c.fillStyle = "#f6f1e4"; c.beginPath(); c.roundRect(-8, -5, 22, 10, 3); c.fill(); c.fillStyle = "#e8f4ff"; for (let i = 0; i < 6; i++) c.fillRect(-6 + i * 3.4, -13, 2.4, 9);
  if (foam) for (let i = 0; i < 5; i++) bubble(c, -4 + i * 4, -15 - (i % 2) * 3, 2.6 + (i % 3));
  c.restore();
}
function tweezers(c, x, y, s, shut) {
  c.save(); c.translate(x, y); c.rotate(-.7); c.scale(s, s); c.strokeStyle = "#b8c0c8"; c.lineWidth = 3.4; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(shut ? -2 : -6, 30); c.moveTo(0, 0); c.lineTo(shut ? 2 : 6, 30); c.stroke(); c.strokeStyle = "#ffffff90"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, 4); c.lineTo(shut ? -2 : -5, 24); c.stroke(); c.restore();
}
function comb(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = "#e8b86a"; c.beginPath(); c.roundRect(-26, -10, 52, 9, 4); c.fill(); c.fillStyle = "#d8a050"; for (let i = 0; i < 12; i++) c.fillRect(-24 + i * 4.3, -2, 2.4, 13); c.restore();
}
function sayBubble(c, x, y, txt, a) {
  if (!txt || a <= 0) return; c.globalAlpha = clamp(a, 0, 1); c.font = "600 15px Fredoka, Nunito, sans-serif"; const tw = c.measureText(txt).width + 22;
  c.fillStyle = "#fffdf6"; c.beginPath(); c.roundRect(x - tw / 2, y - 34, tw, 30, 15); c.fill(); c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x, y + 4); c.lineTo(x + 6, y - 5); c.fill();
  c.fillStyle = "#3a2a1a"; c.textAlign = "center"; c.fillText(txt, x, y - 14); c.globalAlpha = 1;
}
function star(c, x, y, r, a) { c.globalAlpha = a; c.fillStyle = "#fff8d0"; c.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .3 : r, an = i / 8 * TAU; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.fill(); c.globalAlpha = 1; }

/* ---------- the window: the weather outside, and steam on the glass to draw in (v0.9.8, polish 27) ---------- */
const WIN = (w, h) => ({x: w * .5, y: h * .105, w: w * .43, h: h * .225});
const archP = (c, r, g = 0) => { const a = Math.min(r.w * .5, r.h * .42) - g; c.beginPath(); c.moveTo(r.x + g, r.y + r.h - g); c.lineTo(r.x + g, r.y + r.h * .42); c.bezierCurveTo(r.x + g, r.y + g - a * .06, r.x + r.w - g, r.y + g - a * .06, r.x + r.w - g, r.y + r.h * .42); c.lineTo(r.x + r.w - g, r.y + r.h - g); c.closePath(); };
let FL = [];
function outside(c, X, r) {
  const s = window.SPENCER_SKY && SPENCER_SKY.now ? SPENCER_SKY.now() : null, k = s ? s.k : "partly", lv = s ? s.lv : 0, d = new Date(), H = d.getHours() + d.getMinutes() / 60, night = H < 6.6 || H > 20.5 || dark() && (H < 7.5 || H > 17.5), dusk = !night && (H < 8 || H > 17), wet = k === "rain" || k === "drizzle" || k === "storm", grey = wet || k === "snow" || k === "cloudy" || k === "fog", t = X.t;
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h), S = night ? ["#0d1a33", "#2b3d63"] : dusk ? (grey ? ["#8b97ab", "#d8b8a4"] : ["#8fb4d8", "#f6c79a"]) : grey ? ["#a9bac6", "#d5dee0"] : ["#8fcdf0", "#dff2f4"]; g.addColorStop(0, S[0]); g.addColorStop(1, S[1]); c.fillStyle = g; c.fillRect(r.x, r.y, r.w, r.h);
  if (night && !grey) { c.fillStyle = "#fff"; for (let i = 0; i < 16; i++) { c.globalAlpha = .4 + .5 * Math.abs(Math.sin(t * .8 + i * 2.1)); c.fillRect(r.x + (i * 47 % 100) / 100 * r.w, r.y + (i * 31 % 60) / 100 * r.h, 1.6, 1.6); } c.globalAlpha = 1; c.fillStyle = "#f6edcb"; c.beginPath(); c.arc(r.x + r.w * .74, r.y + r.h * .3, r.w * .075, 0, TAU); c.fill(); c.fillStyle = S[0]; c.beginPath(); c.arc(r.x + r.w * .705, r.y + r.h * .275, r.w * .065, 0, TAU); c.fill(); }
  else if (!grey) { c.fillStyle = "#fff3b8"; c.beginPath(); c.arc(r.x + r.w * .76, r.y + r.h * (dusk ? .5 : .28), r.w * .075, 0, TAU); c.fill(); }
  if (k !== "clear") { c.fillStyle = night ? "#46567a" : grey ? "#eef2f3" : "#ffffff"; c.globalAlpha = grey ? .85 : .92; for (let i = 0; i < (grey ? 4 : 2); i++) { const cx = r.x + ((i * .37 + t * .006 * (1 + i % 2)) % 1.4 - .2) * r.w, cy = r.y + r.h * (.2 + i % 3 * .13), q = r.w * (.075 + i % 2 * .025); c.beginPath(); c.ellipse(cx - q, cy + q * .3, q, q * .6, 0, 0, TAU); c.ellipse(cx, cy, q * 1.15, q * .9, 0, 0, TAU); c.ellipse(cx + q * 1.1, cy + q * .3, q, q * .62, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  const sn = k === "snow", hill = (y, a, f, o) => { c.fillStyle = f; c.beginPath(); c.moveTo(r.x, r.y + r.h); for (let i = 0; i <= 14; i++) c.lineTo(r.x + r.w * i / 14, r.y + r.h * (y - a * Math.sin(i / 14 * PI * 1.6 + o))); c.lineTo(r.x + r.w, r.y + r.h); c.closePath(); c.fill(); }, N = f => night ? mix(f, "#0c1526", .62) : f;
  hill(.72, .1, N(sn ? "#dfe9ee" : "#9dbb7c"), .4); hill(.86, .07, N(sn ? "#f6fafb" : "#6f9a4e"), 2.4);
  for (const [x, y, q] of [[.16, .83, .13], [.3, .87, .1], [.86, .84, .15]]) { const px = r.x + r.w * x, py = r.y + r.h * y, z = r.h * q; c.strokeStyle = N("#6b4a2e"); c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - z); c.stroke(); c.fillStyle = N(sn ? "#c9d8cf" : "#4f7a3a"); c.beginPath(); c.ellipse(px, py - z * 1.5, z * .55, z * .8, 0, 0, TAU); c.fill(); }
  if (wet) { c.strokeStyle = night ? "rgba(180,205,235,.5)" : "rgba(255,255,255,.75)"; c.lineWidth = 1.2; c.beginPath(); const n = 14 + lv * 40; for (let i = 0; i < n; i++) { const x = r.x + ((i * .618) % 1) * r.w, y = r.y + ((i * .37 + t * (1.5 + i % 3 * .2)) % 1) * r.h; c.moveTo(x, y); c.lineTo(x - 2, y + 10); } c.stroke(); }
  if (sn) { c.fillStyle = "#fff"; const n = 16 + lv * 30; for (let i = 0; i < n; i++) { const x = r.x + ((i * .618 + Math.sin(t * .7 + i) * .02) % 1) * r.w, y = r.y + ((i * .37 + t * (.1 + i % 4 * .02)) % 1) * r.h; c.beginPath(); c.arc(x, y, 1.1 + i % 3 * .5, 0, TAU); c.fill(); } }
  if (k === "fog") { c.fillStyle = "rgba(235,240,240,.55)"; c.fillRect(r.x, r.y + r.h * .45, r.w, r.h * .6); }
}
function Steam(X) {   // the fog lives on its own little canvas: a finger wipes it, it slowly comes back, and now and then a drop runs down
  const r = X.win, d = 1.5, cv = document.createElement("canvas"); cv.width = Math.max(2, r.w * d); cv.height = Math.max(2, r.h * d); const f = cv.getContext("2d"); f.scale(d, d); f.fillStyle = "#eaf3f4"; f.fillRect(0, 0, r.w, r.h);
  const wipe = (x0, y0, x1, y1, q) => { f.globalCompositeOperation = "destination-out"; f.lineCap = "round"; f.lineWidth = q; f.strokeStyle = "#000"; f.beginPath(); f.moveTo(x0, y0); f.lineTo(x1 + .01, y1); f.stroke(); f.globalCompositeOperation = "source-over"; }; let last = null, run = [], used = 0, acc = 0;
  return {cv, get used() { return used; }, down(x, y) { last = [x - r.x, y - r.y]; wipe(...last, ...last, 13); used += 1; }, move(x, y) { const n = [x - r.x, y - r.y]; if (last) { wipe(...last, ...n, 13); used += Math.hypot(n[0] - last[0], n[1] - last[1]); if (Math.random() < .02 && run.length < 5) run.push({x: n[0], y: n[1] + 5, v: 0, w: 1.5 + Math.random()}); } last = n; }, up() { last = null; },
    step(dt) { acc += dt; if (acc > .2) { acc = 0; f.fillStyle = "rgba(234,243,244,.012)"; f.fillRect(0, 0, r.w, r.h); } for (const q of run) { q.w -= dt; if (q.w > 0) continue; const y = q.y; q.v = Math.min(60, q.v + dt * 40); q.y += q.v * dt; wipe(q.x, y, q.x, q.y, 3); } run = run.filter(q => q.y < r.h); },
    clear: (x, y) => { try { return f.getImageData((x - r.x) * d, (y - r.y) * d, 1, 1).data[3] / 255; } catch (e) { return 1; } }};
}
function windowPane(c, X) {
  const r = X.win, D = dark(); c.save(); archP(c, r); c.clip(); outside(c, X, r); c.globalAlpha = .84; c.drawImage(X.steam.cv, r.x, r.y, r.w, r.h); c.globalAlpha = 1;
  const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(.4, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(r.x, r.y, r.w, r.h); c.restore();
  c.strokeStyle = D ? "#8a6a48" : "#c99a6a"; c.lineWidth = 8; c.lineJoin = "round"; archP(c, r); c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.moveTo(r.x + r.w / 2, r.y + r.h * .1); c.lineTo(r.x + r.w / 2, r.y + r.h); c.moveTo(r.x, r.y + r.h * .5); c.lineTo(r.x + r.w, r.y + r.h * .5); c.stroke(); c.strokeStyle = D ? "#ffffff14" : "#ffffff66"; c.lineWidth = 1.5; archP(c, r, -3); c.stroke();
  c.fillStyle = D ? "#7a5c3c" : "#d8aa78"; c.beginPath(); c.roundRect(r.x - 9, r.y + r.h, r.w + 18, 9, 4); c.fill(); c.fillStyle = "#0000001c"; c.fillRect(r.x - 6, r.y + r.h + 9, r.w + 12, 4);
}
/* ---------- the water: a row of springs, so it sloshes, ripples and laps over the rim ---------- */
const WN = 44, Water = () => ({h: new Float32Array(WN), v: new Float32Array(WN), lap: 0});
function waterStep(W, dt, tilt) { const n = 3, q = dt / n; for (let s = 0; s < n; s++) { for (let i = 0; i < WN; i++) { const l = i ? W.h[i - 1] : W.h[i], r = i < WN - 1 ? W.h[i + 1] : W.h[i]; W.v[i] += ((l + r - 2 * W.h[i]) * 420 - W.h[i] * 7 - W.v[i] * 1.5 + (i / (WN - 1) - .5) * tilt * 520) * q; } let m = 0; for (let i = 0; i < WN; i++) m += W.h[i] += W.v[i] * q; m /= WN; for (let i = 0; i < WN; i++) { W.h[i] = clamp(W.h[i] - m, -11, 11); } } }
const poke = (X, x, f, wd = 2) => { const W = X.water; if (!W) return; const i = ((x - X.w / 2) / X.TW + .5) * (WN - 1); for (let k = -wd * 2; k <= wd * 2; k++) { const j = Math.round(i + k); if (j >= 0 && j < WN) W.v[j] += f * Math.exp(-k * k / (wd * wd)); } };
const waterAt = (X, x) => { const W = X.water; if (!W) return 0; const i = clamp(((x - X.w / 2) / X.TW + .5) * (WN - 1), 0, WN - 1.01), k = Math.floor(i); return lerp(W.h[k], W.h[k + 1], i - k); };
/* ---------- foam that sticks together: a bluish edge around the whole, white inside, soft light on top ---------- */
function foamPile(c, P) { if (!P.length) return; const all = (dr, f, dx = 0, dy = 0, m = 1) => { c.fillStyle = f; c.beginPath(); for (const [x, y, r] of P) { const q = r * m + dr; if (q <= 0) continue; c.moveTo(x + dx + q, y + dy); c.arc(x + dx, y + dy, q, 0, TAU); } c.fill(); }; all(1.6, "#a9cfe0"); all(0, "#e9f4f8"); all(-.5, "#ffffff", -.8, -1.6, .88); c.fillStyle = "rgba(170,208,226,.24)"; c.beginPath(); P.forEach(([x, y, r], i) => { if (i % 3) return; const q = r * .28; c.moveTo(x + r * .3 + q, y + r * .3); c.arc(x + r * .3, y + r * .3, q, 0, TAU); }); c.fill(); }

/* ---------- input: the real hedgehog and the finger, read the same way each frame ---------- */
function gyroStd(n = 28) { const G = MO.rawG || []; if (G.length < 8) return 0; const s = G.slice(-n); let tot = 0; for (let k = 0; k < 3; k++) { const m = s.reduce((a, v) => a + v[k], 0) / s.length; tot += s.reduce((a, v) => a + (v[k] - m) ** 2, 0) / s.length; } return Math.sqrt(tot); }
function accStd(n = 30) { const A = MO.rawA || []; if (A.length < 8) return 0; const s = A.slice(-n).map(v => Math.hypot(v[0], v[1], v[2])), m = s.reduce((a, v) => a + v, 0) / s.length; return Math.sqrt(s.reduce((a, v) => a + (v - m) ** 2, 0) / s.length); }
function wiggles(n = 50) {   // fast little back-and-forths: sign changes of the busiest gyro axis in the last half second
  const G = (MO.rawG || []).slice(-n); if (G.length < 10) return 0; let best = 0, bk = 0; for (let k = 0; k < 3; k++) { const v = G.reduce((a, g) => a + g[k] * g[k], 0); if (v > best) { best = v; bk = k; } }
  let rev = 0, sg = 0; for (const g of G) { const v = g[bk]; if (Math.abs(v) < .45) continue; const s = v > 0 ? 1 : -1; if (sg && s !== sg) rev++; sg = s; } return rev;
}

/* ---------- the five activities ---------- */
const ACTS = {};
ACTS.scrub = {
  name: "Bubble scrub", icon: "scrub", scene: "tub",
  how: () => live() ? "Tilt him to steer the sponge onto the mud and <b>hold his nose to scrub</b>. Little wiggles scrub faster." : "Rub the mud off with your finger, like a sponge. The window is steamed up: you can draw on it.",
  init(X) { const n = Math.max(3, mudCount()), light = SP.S.clean > 85; X.spots = MUD.slice(0, n).map(([u, v, r], i) => ({u, v, r, d: light ? .55 : 1, s: i * 1.3 + 1})); X.d0 = X.spots.reduce((a, s) => a + s.d, 0); X.foam = []; X.sponge = {x: X.w * .5, y: X.h * .3}; X.wash = 0; X.sayT = 0; },
  progress: X => 1 - X.spots.reduce((a, s) => a + s.d, 0) / X.d0,
  step(X, dt) {
    let tx, ty, rub = 0;
    if (X.live) { tx = X.hx + 10 * X.k + X.ax * 95 * X.k; ty = X.hy - 62 * X.k + X.ay * -55 * X.k;
      let best = null, bd = MO.nose ? 110 : 70; for (const s of X.spots) { if (s.d <= 0) continue; const [sx, sy] = X.at(s.u, s.v), d = Math.hypot(sx - tx, sy - ty); if (d < bd) { bd = d; best = [sx, sy]; } }
      if (best) { tx = lerp(tx, best[0], .7); ty = lerp(ty, best[1], .7); }   // the sponge snaps onto the nearest mud
      rub = Math.max(MO.nose ? .8 : 0, clamp((X.gstd - .3) / 1.6, 0, 1)); }
    else { tx = X.ptr.down ? X.ptr.x : X.sponge.x; ty = X.ptr.down ? X.ptr.y - 18 : X.sponge.y; rub = X.ptr.down ? clamp(X.ptr.speed / 700, 0, 1) : 0; }
    X.sponge.x = lerp(X.sponge.x, tx, 1 - Math.exp(-dt * (X.live ? 7 : 22))); X.sponge.y = lerp(X.sponge.y, ty, 1 - Math.exp(-dt * (X.live ? 7 : 22)));
    X.rub = lerp(X.rub || 0, rub, .3);
    if (X.rub > .08) {
      let hit = false;
      for (const s of X.spots) { if (s.d <= 0) continue; const [sx, sy] = X.at(s.u, s.v); if (Math.hypot(sx - X.sponge.x, sy - X.sponge.y) < 24 + s.r * X.k) { s.d = Math.max(0, s.d - X.rub * dt * .9); hit = true; if (s.d === 0) { X.spark(sx, sy); cue("ding"); tone(1200, 1600, .06, "sine", .05); } } }
      if (Math.random() < X.rub * dt * 26 && X.foam.length < 40) { const [u, v] = X.unat(X.sponge.x + (Math.random() - .5) * 30, X.sponge.y + (Math.random() - .5) * 24); X.foam.push({u, v, r: 3 + Math.random() * 5}); }
      X.wash += dt; if (X.wash > .45) { X.wash = 0; cue(hit ? "brush" : "wobble"); }
      X.eye = "happy"; X.blush = Math.min(1, (X.blush || 0) + dt); if (hit && X.sayT <= 0 && Math.random() < .02) X.say(["ooh, bubbles!", "hihi, tickles", "scrub scrub!", "a bit more…"][Math.floor(Math.random() * 4)]);
    } else { X.eye = "open"; X.blush = Math.max(0, (X.blush || 0) - dt); }
    if (X.spots.every(s => s.d <= .03)) return true;
  },
  draw(X, c) {
    for (const s of X.spots) { const [x, y] = X.at(s.u, s.v); mud(c, x, y, s.r * X.k, s.d, s.s); }
    for (const f of X.foam) { const [x, y] = X.at(f.u, f.v); bubble(c, x, y, f.r * X.k * .6); }
  },
  front(X, c) {   // the sponge in front of the tub
    const {x, y} = X.sponge, j = (X.rub || 0) * Math.sin(X.t * 40) * 4;
    c.save(); c.translate(x + j, y); c.rotate(-.15 + j * .02); c.fillStyle = "#f6d24a"; c.beginPath(); c.roundRect(-22, -14, 44, 28, 9); c.fill(); c.fillStyle = "#6ab04a"; c.beginPath(); c.roundRect(-22, -14, 44, 8, [9, 9, 2, 2]); c.fill();
    c.fillStyle = "#e0b832"; for (const [dx, dy] of [[-10, 4], [4, 8], [12, 0], [-2, -1]]) { c.beginPath(); c.arc(dx, dy, 2.4, 0, TAU); c.fill(); } c.restore();
    if ((X.rub || 0) > .2) for (let i = 0; i < 3; i++) bubble(c, x - 20 + Math.random() * 40, y - 16 - Math.random() * 20, 2 + Math.random() * 3, .8);
  },
  finish(X) { const b = B(), got = ACTS.scrub.progress(X); SP.S.clean = pc(SP.S.clean + Math.max(8, (100 - SP.S.clean) * .5) * got); b.mudCredit = got >= .95 ? mudRaw() : Math.round(mudRaw() * got); b.foam = 1; b.foamT = Date.now(); X.carry.foam = X.foam; return Math.round(got * 100); },
};
ACTS.rinse = {
  name: "Rinse", icon: "rinse", scene: "tub",
  how: () => live() ? "He's the watering can: his nose is the spout. <b>Tip his nose down</b> (or hold his nose) to pour, tilt him left or right to aim." : "Slide the watering can over him and hold your finger down to pour.",
  init(X) {
    const b = B(); X.foam = X.carry.foam && X.carry.foam.length ? X.carry.foam : [];
    if (!X.foam.length) { const n = b.foam ? 34 : 10; for (let i = 0; i < n; i++) { const a = PI * (.3 + Math.random() * .8), r = Math.random() * .9; X.foam.push({u: -8 + Math.cos(a) * 62 * r, v: -50 - Math.sin(a) * 50 * r - 8, r: 3 + Math.random() * 5}); } }
    for (const f of X.foam) f.r0 = f.r; X.f0 = X.foam.reduce((a, f) => a + f.r, 0); X.drops = []; X.floats = []; X.canX = X.w * .5; X.flow = 0; X.splashT = 0; X.dir = 1;
  },
  progress: X => 1 - X.foam.reduce((a, f) => a + f.r, 0) / X.f0,
  step(X, dt) {
    let sx, flow;   // sx: where the water should land; the can sits beside it, spout in (it turns round near the left edge)
    if (X.live) { sx = X.w / 2 + clamp(X.ax, -1, 1) * X.w * .42; flow = Math.max(clamp((X.p0 - MO.pitch - .15) / .45, 0, 1), MO.nose ? 1 : 0);
      let best = null, bd = 70; for (const f of X.foam) { const [fx] = X.at(f.u, f.v), d = Math.abs(fx - sx); if (d < bd) { bd = d; best = fx; } } if (best != null) sx = lerp(sx, best, .6); }   // aim help
    else { sx = X.ptr.down ? X.ptr.x : X.sx || X.w / 2; flow = X.ptr.down ? Math.min(1, X.flow + dt * 4) : 0; }
    X.sx = sx; if (sx < X.w * .33) X.dir = -1; else if (sx > X.w * .45) X.dir = 1;
    const target = sx - X.dir * 72 * Math.min(1.25, X.w / 330);
    X.canX = lerp(X.canX, clamp(target, 40, X.w - 40), 1 - Math.exp(-dt * 8)); X.flow = lerp(X.flow, flow, X.live ? .2 : 1);
    X.canA = lerp(X.canA || 0, .15 + X.flow * .75, .2);
    X.wetness = lerp(.2, .85, ACTS.rinse.progress(X));
    if (X.flow > .05 && X.spout) { const n = X.flow * 70 * dt + Math.random(); for (let i = 0; i < n; i++) X.drops.push({x: X.spout[0] + (Math.random() - .5) * 10, y: X.spout[1] + (Math.random() - .5) * 6, vx: X.dir * (20 + Math.random() * 60), vy: 60 + Math.random() * 40}); X.splashT += dt; if (X.splashT > .9) { X.splashT = 0; cue("splash"); } else if (X.splashT > .45 && X.splashT - dt <= .45) cue("wobble"); }
    const surf = X.top;
    for (const d of X.drops) {
      const ox = d.x, oy = d.y; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      const seg = (px, py) => { const vx = d.x - ox, vy = d.y - oy, L = vx * vx + vy * vy || 1, q = clamp(((px - ox) * vx + (py - oy) * vy) / L, 0, 1); return Math.hypot(px - ox - q * vx, py - oy - q * vy); };   // swept, so a fast drop can't skip a bubble
      for (const f of X.foam) { if (f.r <= 0) continue; const [fx, fy] = X.at(f.u, f.v); if (seg(fx, fy) < f.r * X.k * .6 + 9) { f.r = Math.max(0, f.r - (d.run ? .6 : 1)); f.v += 1.2; d.dead = 1; if (f.r < 1.2 || fy > surf - 6) { f.r = 0; X.floats.push({x: fx, y: surf + 4, r: 3 + Math.random() * 3, life: 2}); } break; } }
      if (!d.dead && !d.run) { const [u, v] = X.unat(d.x, d.y); if (Math.hypot((u + 8) / 76, (v + 50) / 64) < 1 && v < -6) { d.run = 1; d.vx = (u < -8 ? -1 : 1) * 30; d.vy = 90; if (Math.random() < .25) X.splash(d.x, d.y);
        for (const f of X.foam) { const [fx, fy] = X.at(f.u, f.v); if (Math.abs(fx - d.x) < 24 && fy > d.y - 12) f.r = Math.max(0, f.r - .12); } } }   // water runs down his sides and washes what's below
      if (d.run) { d.vy = Math.min(d.vy, 160); }
      if (!d.dead && d.y > surf) { d.dead = 1; if (Math.random() < .2) X.ring(d.x, surf + 3); }
    }
    for (const f of X.foam) { const fy = X.at(f.u, f.v)[1]; if (fy > surf - 12) { f.r -= dt * 2.5; if (f.r <= .5) { f.r = 0; const [fx] = X.at(f.u, f.v); X.floats.push({x: fx, y: surf + 4, r: 3 + Math.random() * 3, life: 2}); } } }   // foam that slid down to the water floats off
    X.drops = X.drops.filter(d => !d.dead && d.y < X.h); X.foam = X.foam.filter(f => f.r > 0);
    for (const f of X.floats) { f.life -= dt; f.x += Math.sin(X.t + f.r) * 8 * dt; } X.floats = X.floats.filter(f => f.life > 0);
    const wetHead = X.drops.some(d => d.x > X.hx && d.y > X.hy - 120 * X.k);
    X.eye = X.flow > .1 && wetHead ? "closed" : "open"; X.mouth = X.flow > .1 ? "grin" : ""; if (X.flow > .4 && Math.random() < .006) X.say(["ahh, warm", "lovely!", "more on my back!"][Math.floor(Math.random() * 3)]);
    if (!X.foam.length) { cue("polish"); return true; }
  },
  draw(X, c) { for (const f of X.foam) { const [x, y] = X.at(f.u, f.v); bubble(c, x, y, f.r * X.k * .6); } },
  front(X, c) {
    for (const f of X.floats) bubble(c, f.x, f.y, f.r, clamp(f.life, 0, 1));
    for (const d of X.drops) { c.fillStyle = d.run ? "rgba(200,235,255,.6)" : "rgba(140,200,240,.85)"; c.beginPath(); c.ellipse(d.x, d.y, d.run ? 1.4 : 1.8, d.run ? 3 : 4, Math.atan2(d.vy, d.vx) - PI / 2, 0, TAU); c.fill(); }
    X.spout = can(c, X.canX, X.h * .15, Math.min(1.25, X.w / 330), X.canA || .15, X.dir || 1);
  },
  finish(X) { const b = B(), had = b.foam; SP.S.clean = pc(SP.S.clean + (had ? 12 : 4) * ACTS.rinse.progress(X)); b.foam = X.foam.length > 3 ? 1 : 0; b.wet = 1; b.wetT = Date.now(); return Math.round(ACTS.rinse.progress(X) * 100); },
};
ACTS.dry = {
  name: "Dry off", icon: "dry", scene: "mat",
  how: () => live() ? "<b>Shake him</b> like a wet dog, <b>pat his back</b> like a towel, or <b>hold his nose</b> for the hair dryer." : "Shake, pat or blow-dry: use the buttons, or tap him to pat him dry.",
  tools: true,
  init(X) { X.W = B().wet ? 1 : .4; X.W0 = X.W; X.F = 0; X.shakeT = 0; X.patT = 0; X.air = []; X.drips = []; X.dryT = 0; X.blow = false; },
  progress: X => 1 - X.W / X.W0,
  step(X, dt) {
    const blow = (X.live && MO.nose) || X.tool === "blow";
    X.blow = blow;
    if (blow) { X.W = Math.max(0, X.W - dt * .12); X.F = Math.min(1, X.F + dt * .14); X.dryT += dt; if (X.dryT > .9) { X.dryT = 0; cue("dry"); } if (Math.random() < .6) X.air.push({x: X.w * .2, y: X.hy - (70 + X.ay * 30) * X.k + (Math.random() - .5) * 40, life: .5}); if (Math.random() < .004) X.say("so warm…"); X.eye = "happy"; }
    if (X.live && X.astd > .3 && X.shakeT <= 0) { X.W = Math.max(0, X.W - dt * .07 * X.astd); if (X.astd > .55 && performance.now() - (X.lastShake || 0) > 900) ACTS.dry.shake(X); }   // a good jiggle counts as a shake
    if (X.shakeT > 0) X.shakeT -= dt; if (X.patT > 0) X.patT -= dt;
    for (const a of X.air) { a.x += 420 * dt; a.life -= dt; } X.air = X.air.filter(a => a.life > 0);
    if (X.W > .15 && Math.random() < X.W * dt * 6) { const a = PI * (1.1 - Math.random() * .2), [u, v] = [-8 + 62 * Math.cos(a), -50 - 30 * Math.sin(a) + 30]; const [x, y] = X.at(u, v); X.drips.push({x, y, vx: 0, vy: 0}); }
    for (const d of X.drips) { d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } X.drips = X.drips.filter(d => d.y < X.hy + 6);
    X.wetness = X.W; X.fluff = X.F;
    if (!blow && X.shakeT <= 0 && X.patT <= 0) X.eye = X.W > .6 ? "open" : "happy";
    if (X.W <= .02) { X.F = Math.max(X.F, .6); X.fluff = X.F; cue("polish"); return true; }
  },
  shake(X) {   // a big shake: spray everywhere, a quarter dry
    if (X.W <= 0) return; X.lastShake = performance.now(); X.W = Math.max(0, X.W - .2); X.F = Math.min(1, X.F + .08); X.shakeT = .7; cue("dry", .5);
    for (let i = 0; i < 40; i++) { const a = PI * (1.15 - Math.random() * 1.05), [x, y] = X.at(-8 + 80 * Math.cos(a), -50 - 64 * Math.sin(a)), sp = 220 + Math.random() * 260; X.drips.push({x, y, vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp}); }
    X.say(["brrrrr!", "wheee!", "shake shake!"][Math.floor(Math.random() * 3)]); X.eye = "squint"; tone(220, 120, .25, "sawtooth", .03); if (navigator.vibrate) navigator.vibrate(60);
  },
  pat(X) { if (X.W <= 0) return; X.W = Math.max(0, X.W - .07); X.F = Math.min(1, X.F + .04); X.patT = .3; X.eye = "happy"; cue("drop", .2); tone(140, 100, .08, "sine", .08); if (Math.random() < .3) X.say(["pat pat", "cosy!", "towel!"][Math.floor(Math.random() * 3)]); },
  draw(X, c) {
    c.fillStyle = `rgba(110,180,230,${.35 * X.W})`; c.beginPath(); c.ellipse(X.hx, X.hy + 2, 90 * X.k * (.5 + X.W * .5), 10 * X.k, 0, 0, TAU); c.fill();
  },
  front(X, c) {
    c.fillStyle = "rgba(140,200,240,.9)"; for (const d of X.drips) { c.beginPath(); c.ellipse(d.x, d.y, 2.2, 3.6, 0, 0, TAU); c.fill(); }
    if (X.patT > 0) { const [x, y] = X.at(-10, -108), sq = 1 - X.patT / .3; c.save(); c.translate(x, y + Math.sin(sq * PI) * 14); c.fillStyle = "#f3e6cf"; c.beginPath(); c.roundRect(-46, -16, 92, 32, 10); c.fill(); c.fillStyle = "#d23a2c"; for (const dx of [-30, -6, 18]) c.fillRect(dx, -16, 8, 32); c.restore(); }
    if (X.blow || X.air.length) { dryer(c, X.w * .14, X.hy - (70 + (X.live ? X.ay : 0) * 30) * X.k, Math.min(1.3, X.w / 300), X.blow, X.t); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2; for (const a of X.air) { c.globalAlpha = a.life * 2; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(a.x + 14, a.y - 6, a.x + 28, a.y); c.stroke(); } c.globalAlpha = 1; }
  },
  finish(X) { const b = B(); SP.S.clean = pc(SP.S.clean + 8 * ACTS.dry.progress(X)); SP.S.fun = pc(SP.S.fun + 6); b.wet = X.W > .2 ? 1 : 0; return Math.round(ACTS.dry.progress(X) * 100); },
};
ACTS.spa = {
  name: "Spine spa", icon: "spa", scene: "mat",
  how: X => X && X.phase === "comb" ? (live() ? "<b>Hold his nose</b> to comb him from his nose to his tail, stroke after stroke." : "Comb from his nose to his tail: swipe along his back, or hold your finger on it.")
    : (live() ? "<b>Hold his nose</b> to pull out the leaf the tweezers are on. Keep him still for Shelly the snail!" : "Drag the leaves out of his spines or hold your finger on one. Slowly for Shelly the snail!"),
  init(X) {
    const b = B(), n = clamp(b.leaves, 2, 5), kinds = ["leaf", "maple", "twig", "burr", "berry"], it = [];
    for (let i = 0; i < n; i++) { const k = kinds[(i + b.leaves) % kinds.length]; it.push({k, a: SLOTS[i], rot: (i % 2 ? .6 : -.5), need: k === "burr" ? .7 : .38, prog: 0, out: 0}); }
    if (b.leaves >= 3) it.splice(2, 0, {k: "snail", a: .62, rot: .2, need: .5, prog: 0, out: 0, hide: 0});
    it.forEach((x, i) => { x.a = SLOTS[Math.min(SLOTS.length - 1, i)]; }); X.items = it; X.n0 = it.length; X.phase = "pluck"; X.cur = {x: X.w * .5, y: X.h * .4}; X.grab = null; X.basket = []; X.combP = 0; X.combT = 0; X.sheen = 0; X.vxs = 0; X.ouchT = 0;
  },
  progress: X => (X.n0 - X.items.filter(i => !i.out).length) / X.n0 * .6 + X.combP * .4,
  pos(X, it) { const [u, v] = tip(it.a, .55); return X.at(u, v); },
  step(X, dt) {
    if (X.phase === "pluck") {
      let tx = X.cur.x, ty = X.cur.y;
      if (X.live) { const nx = X.grab ? X.grab.it : X.items.find(i => !i.out && !(i.hide > 0)); if (nx) { [tx, ty] = ACTS.spa.pos(X, nx); } X.cur.x = lerp(X.cur.x, tx, 1 - Math.exp(-dt * 10)); X.cur.y = lerp(X.cur.y, ty, 1 - Math.exp(-dt * 10)); }   // the tweezers go to the next leaf
      else if (X.ptr.down) { if (X.grab) { X.cur.x = X.ptr.x; X.cur.y = X.ptr.y; } else { X.cur.x = X.ptr.x; X.cur.y = X.ptr.y; } }
      let hov = null, best = X.live ? 30 : 36; for (const it of X.items) { if (it.out || it.hide > 0) continue; const [x, y] = ACTS.spa.pos(X, it), d = Math.hypot(x - X.cur.x, y - X.cur.y); it.wig = Math.max(0, (it.wig || 0) - dt); if (d < best) { best = d; hov = it; } }
      if (hov && hov !== X.hov) { cue("hover"); hov.wig = .3; } X.hov = hov;
      const grabbing = X.live ? MO.nose : X.ptr.down;
      if (grabbing && !X.grab && hov && (X.live || performance.now() - X.ptr.t0 < 400)) { X.grab = {it: hov, x0: X.ptr.x, y0: X.ptr.y, hold: 0}; cue("grab"); tone(900, 700, .05, "square", .04); }
      if (X.grab && !grabbing) { X.grab.it.prog = 0; X.grab = null; }
      if (X.grab) {   // hold = it comes out by itself (a burr takes longer); on a phone, dragging it out works too
        const it = X.grab.it, DUR = {leaf: .7, maple: .7, twig: .9, berry: .6, burr: 1.7, snail: 1.5}; let fast;
        X.grab.hold += dt; const held = X.grab.hold / (DUR[it.k] || .8);
        if (X.live) fast = X.gstd > .9; else fast = X.ptr.speed > 900;
        const drag = X.live ? 0 : Math.hypot(X.ptr.x - X.grab.x0, X.ptr.y - X.grab.y0) / (80 * X.k) * .6 / it.need;
        if (it.k === "snail" && fast && X.grab.hold > .1) { it.hide = 1.4; it.prog = 0; X.grab = null; X.say("eek! too bumpy"); tone(500, 300, .1, "sine", .05); cue("oops"); }
        else { it.prog = clamp(Math.max(held, drag), 0, 1); it.wig = .3; X.tickT = (X.tickT || 0) + dt; if (X.tickT > .22) { X.tickT = 0; cue("wobble"); } if (it.prog >= 1) ACTS.spa.pluck(X, it); }
      }
      for (const it of X.items) if (it.hide > 0) it.hide -= dt;
      if (X.items.every(i => i.out)) { X.phase = "comb"; X.combWait = true; /* the hold that plucked the last leaf doesn't start combing */ X.say(X.saidSnail ? "now comb me!" : "ahh, now comb me!"); X.howNow(); }
    } else {
      X.combT = Math.max(0, X.combT - dt); X.ouchT = Math.max(0, X.ouchT - dt);
      // hold the nose (or a finger on his back): the comb runs from his nose to his tail, one stroke per run; let go = it goes back
      const holdComb = X.live ? MO.nose : X.ptr.down && X.downPhase === "comb" && Math.hypot(X.ptr.x - X.ptr.sx, X.ptr.y - X.ptr.sy) < 20 && performance.now() - X.ptr.t0 > 250;
      if (holdComb && X.combT <= 0 && X.ouchT <= 0 && !X.combWait) { X.combRun = (X.combRun || 0) + dt / 1.0; X.combBz = (X.combBz || 0) + dt; if (X.combBz > .4) { X.combBz = 0; cue("brush"); } if (X.combRun >= 1) { X.combRun = 0; ACTS.spa.stroke(X, 1); } }
      else { X.combRun = Math.max(0, (X.combRun || 0) - dt * 3); }
      if (!holdComb) X.combWait = false;   // let go before the next stroke
      X.sheen = lerp(X.sheen, X.combP, .1); if (X.combP >= 1 && X.combT <= 0) return true;
    }
    for (const b of X.basket) if (b.fly < 1) b.fly = Math.min(1, b.fly + dt * 1.8);
  },
  swipe(X, dx) { if (X.phase !== "comb" || X.combT > 0) return; if (dx < -60) ACTS.spa.stroke(X, 1); else if (dx > 60) ACTS.spa.stroke(X, -1); },
  stroke(X, dir) {
    if (dir > 0) { X.combP = Math.min(1, X.combP + .25); X.combT = .5; cue(X.combP >= 1 ? "polish" : "ding"); tone(1500, 900, .12, "triangle", .03); X.eye = "happy"; if (X.combP >= 1) X.say("so shiny!"); X.combT = .35; }
    else { X.ouchT = .8; X.bristle = 1; X.eye = "squint"; X.say("ouch! the other way"); cue("oops"); tone(600, 300, .12, "square", .04); }
  },
  pluck(X, it) {
    it.out = 1; X.grab = null; const [x, y] = ACTS.spa.pos(X, it);
    if (it.k === "snail") { X.basket.push({it, x0: x, y0: y, fly: 0, home: 1}); X.say("Shelly says thank you!"); if (SP.earn) SP.earn("shell"); X.saidSnail = 1; cue("sparkle"); }
    else { X.basket.push({it, x0: x, y0: y, fly: 0}); X.say(it.k === "burr" ? "that one was stuck!" : ["better!", "ahh", "there it goes"][Math.floor(Math.random() * 3)]); cue(it.k === "burr" ? "crunch" : "drop"); }
    tone(700, 1400, .08, "sine", .05); X.spark(x, y);
  },
  draw() {},
  front(X, c) {
    const bx = X.w * .84, by = X.h * .78, s = Math.min(1.2, X.w / 320);
    // the basket (and Shelly's leaf)
    c.fillStyle = "#b88a4a"; c.beginPath(); c.moveTo(bx - 34 * s, by - 18 * s); c.lineTo(bx + 34 * s, by - 18 * s); c.lineTo(bx + 26 * s, by + 14 * s); c.lineTo(bx - 26 * s, by + 14 * s); c.fill();
    c.strokeStyle = "#8a5a2a"; c.lineWidth = 1.6; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(bx + i * 9 * s, by - 18 * s); c.lineTo(bx + i * 7.5 * s, by + 14 * s); c.stroke(); }
    c.fillStyle = "#5f9a3a"; c.beginPath(); c.ellipse(X.w * .13, X.h * .8, 34 * s, 12 * s, -.2, 0, TAU); c.fill();
    for (const b of X.basket) { const f = b.fly, ex = b.home ? X.w * .13 : bx + ((X.basket.indexOf(b) % 3) - 1) * 14 * s, ey = b.home ? X.h * .8 - 12 * s : by - 22 * s; const x = lerp(b.x0, ex, f), y = lerp(b.y0, ey, f) - Math.sin(f * PI) * 80; leafItem(c, b.it, x, y, s * (1.3 - f * .2), X.t); }
    for (const it of X.items) { if (it.out) continue; const [x, y] = ACTS.spa.pos(X, it), pull = X.grab && X.grab.it === it ? it.prog : 0; leafItem(c, it, x + pull * 6, y - pull * 22, s * 1.75 * (it === X.hov ? 1.15 : 1), X.t);
      if (pull > 0) { c.strokeStyle = "#ffffffaa"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.arc(x, y - pull * 22, 20 * s, -PI / 2, -PI / 2 + pull * TAU); c.stroke(); } }
    if (X.phase === "pluck") tweezers(c, X.cur.x, X.cur.y, s * 1.6, !!X.grab);
    else if (X.combRun > 0) { const [x0] = X.at(70, 0), [x1] = X.at(-80, 0); comb(c, lerp(x0, x1, X.combRun), X.hy - 118 * X.k, s * 1.4); }
    else if (X.combT > 0 || X.ouchT > 0) { const f = X.combT > 0 ? 1 - X.combT / .5 : 1 - X.ouchT / .8, dir = X.combT > 0 ? -1 : 1, [x0] = X.at(70, 0), [x1] = X.at(-80, 0), x = dir < 0 ? lerp(x0, x1, f) : lerp(x1, x0, f), y = X.hy - 118 * X.k + Math.sin(f * PI) * -6; comb(c, x, y, s * 1.4); }
    else comb(c, X.w * .5, X.hy - 150 * X.k + Math.sin(X.t * 3) * 4, s * 1.4);
  },
  finish(X) { const b = B(); b.leaves = X.items.filter(i => !i.out && i.k !== "snail").length; b.leafT = Date.now(); SP.S.clean = pc(SP.S.clean + 10 * ACTS.spa.progress(X)); SP.S.fun = pc(SP.S.fun + 8); SP.S.love = pc(SP.S.love + 4); return Math.round(ACTS.spa.progress(X) * 100); },
};
ACTS.teeth = {
  name: "Brush teeth", icon: "teeth", scene: "mirror", tools: true,
  how: X => X && X.phase === "rinse" ? (live() ? "All shiny! <b>Press his nose</b> (or tip him forward) to rinse and spit." : "All shiny! Tap <b>Rinse</b> to rinse and spit.")
    : (live() ? "<b>Hold his nose</b> to brush. Little wiggles brush faster; it moves on to the next teeth by itself." : "Rub back and forth over his teeth, or hold your finger on them."),
  init(X) { X.p = [1, 1, 1]; X.crumbs = [0, 1, 2, 0, 1, 2].map((z, i) => ({z, x: 0, s: i, on: 1})); X.zone = 1; X.str = 0; X.phase = "brush"; X.bub = []; X.spit = []; X.brushT = 0; X.smile = 0; X.mouth = "open"; },
  progress: X => (3 - X.p.reduce((a, b) => a + b, 0)) / 3 * .85 + (X.phase === "done" ? .15 : 0),
  mouthAt(X, z) { return X.at([62, 70.5, 79][z], -25); },
  step(X, dt) {
    if (X.phase === "brush") {
      if (X.live) { X.zone = X.p.findIndex(v => v > 0); if (X.zone < 0) X.zone = 2; X.str = lerp(X.str, MO.nose ? .65 + clamp((X.wig - 1) / 4, 0, 1) * .35 : 0, .25); }
      else { if (X.ptr.down) { const [x0] = X.at(58, 0), [x1] = X.at(86, 0); X.zone = clamp(Math.floor((X.ptr.x - x0) / ((x1 - x0) / 3)), 0, 2); if (X.p[X.zone] <= 0) { const nz = X.p.findIndex(v => v > 0); if (nz >= 0) X.zone = nz; } }
        X.str = lerp(X.str, X.ptr.down ? Math.max(.5, clamp(X.ptr.revRate / 5, 0, 1)) : 0, .25); }
      if (X.str > .1) { X.p[X.zone] = Math.max(0, X.p[X.zone] - X.str * dt * .9);   /* twice as fast since v0.9.10 (owner) */  for (const cr of X.crumbs) if (cr.z === X.zone && X.p[X.zone] < .6) cr.on = 0; X.brushT += dt; if (X.brushT > .42) { X.brushT = 0; cue("brush"); } const [mx, my] = ACTS.teeth.mouthAt(X, X.zone); if (Math.random() < X.str * .95) X.bub.push({x: mx + (Math.random() - .5) * 40, y: my + (Math.random() - .5) * 30, r: 3 + Math.random() * 5, life: 1.5});
        if (X.p[X.zone] === 0 && !X["z" + X.zone]) { X["z" + X.zone] = 1; X.say(["back teeth: shiny!", "middle: shiny!", "front: shiny!"][X.zone]); cue("ding"); } }
      if (X.p.every(v => v <= 0)) { X.phase = "rinse"; X.howNow(); X.tools(); }
    } else if (X.phase === "rinse") {
      if (X.live && (MO.pitch < X.p0 - .4 || X.noseEdge)) ACTS.teeth.rinse(X);
    } else if (X.phase === "spit") { X.spitT -= dt; if (X.spitT <= 0) { X.phase = "done"; X.mouth = "grin"; X.eye = "happy"; X.smile = 1; X.say("sparkly smile!"); cue("polish"); X.doneT = 1.3; } }
    else if (X.phase === "done") { X.doneT -= dt; if (X.doneT <= 0) return true; }
    for (const b of X.bub) { b.life -= dt; b.y -= 10 * dt; } X.bub = X.bub.filter(b => b.life > 0);
    for (const s of X.spit) { s.vy += 800 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } X.spit = X.spit.filter(s => s.y < X.h);
  },
  rinse(X) { if (X.phase !== "rinse") return; X.phase = "spit"; X.spitT = .9; const [mx, my] = ACTS.teeth.mouthAt(X, 2); for (let i = 0; i < 36; i++) X.spit.push({x: mx + 8, y: my, vx: 60 + Math.random() * 120, vy: -60 + Math.random() * 120}); X.mouth = "o"; cue("splash"); tone(300, 160, .3, "sine", .06); X.tools(); },
  draw(X, c) {
    if (X.mouth !== "open") return;
    c.save(); c.translate(X.hx, X.hy); c.scale(X.k, X.k);
    c.fillStyle = "#7a2a2a"; c.beginPath(); c.moveTo(57, -31); c.quadraticCurveTo(72, -36, 86, -31); c.quadraticCurveTo(84, -16, 70, -15); c.quadraticCurveTo(58, -17, 57, -31); c.fill();
    c.fillStyle = "#e86a7a"; c.beginPath(); c.ellipse(70, -18.5, 9, 3.4, 0, 0, TAU); c.fill();
    for (let i = 0; i < 10; i++) { const x = 59 + i * 2.6, z = x < 66 ? 0 : x < 75 ? 1 : 2, p = X.p[z]; c.fillStyle = mix("#fffdf2", "#e8c870", p * .8); c.beginPath(); c.moveTo(x, -31.5 + (i === 0 || i === 9 ? 1 : 0)); c.lineTo(x + 1.2, -27.5); c.lineTo(x + 2.4, -31.5); c.fill();
      c.beginPath(); c.moveTo(x + .3, -16.6); c.lineTo(x + 1.4, -20.2); c.lineTo(x + 2.5, -16.6); c.fill(); }
    for (const cr of X.crumbs) { if (!cr.on) continue; const x = [61, 70, 79][cr.z] + (cr.s % 2 ? 2 : -2); c.fillStyle = cr.s % 3 ? "#5a4a9a" : "#c8a06a"; c.beginPath(); c.arc(x, cr.s % 2 ? -29 : -19, .9, 0, TAU); c.fill(); }
    c.strokeStyle = "#3a2a1a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(57, -31); c.quadraticCurveTo(72, -36, 86, -31); c.stroke();
    c.fillStyle = "#1d1712"; c.beginPath(); c.arc(87, -38, 7.5, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(85, -41, 2.2, 0, TAU); c.fill();
    c.restore();
  },
  front(X, c) {
    for (const b of X.bub) bubble(c, b.x, b.y, b.r, clamp(b.life, 0, 1));
    c.fillStyle = "rgba(150,210,245,.9)"; for (const s of X.spit) { c.beginPath(); c.arc(s.x, s.y, 2.6, 0, TAU); c.fill(); }
    if (X.phase === "brush") { const [mx, my] = ACTS.teeth.mouthAt(X, X.zone), j = X.str * Math.sin(X.t * 46) * 6; brush(c, mx + 6 + j, my + 2, Math.min(1.5, X.w / 260), -.12, X.str > .3); }
    const s = Math.min(1, X.w / 360); if (X.phase === "brush") [0, 1, 2].forEach(z => { const x = X.w * .5 + (z - 1) * 56 * s, y = X.h - 108, done = X.p[z] <= 0, cur = z === X.zone; c.fillStyle = done ? "#5b8f2d" : "#1b2418d0"; c.beginPath(); c.roundRect(x - 23 * s, y - 11, 46 * s, 22, 11); c.fill(); if (cur && !done) { c.strokeStyle = "#f2c94c"; c.lineWidth = 2.5; c.stroke(); }
      c.fillStyle = "#fff"; c.font = `600 ${Math.round(12 * s + 1)}px Fredoka, Nunito, sans-serif`; c.textAlign = "center"; c.fillText((done ? "✓ " : "") + ["back", "middle", "front"][z], x, y + 4.5);
      if (!done) { c.fillStyle = "#ffffff30"; c.fillRect(x - 18 * s, y + 14, 36 * s, 3); c.fillStyle = "#f2c94c"; c.fillRect(x - 18 * s, y + 14, 36 * s * (1 - X.p[z]), 3); } });
    if (X.smile) for (let i = 0; i < 4; i++) { const [x, y] = X.at(62 + i * 7, -30), a = .5 + .5 * Math.sin(X.t * 6 + i * 2); star(c, x, y - 4, 6 + a * 4, a); }
  },
  finish(X) { const b = B(); b.teethAt = Date.now(); SP.S.clean = pc(SP.S.clean + 6 * ACTS.teeth.progress(X)); SP.S.love = pc(SP.S.love + 3); return Math.round(ACTS.teeth.progress(X) * 100); },
};
/* foam fun: pile the foam up into the dotted shape; what lands beside it slides back into the bath */
const SHAPES = {
  hat: {n: "a top hat", p: [[14, -98, 9], [26, -100, 9], [38, -98, 9], [50, -94, 8], [22, -114, 11], [38, -113, 11], [23, -130, 11], [38, -129, 11], [24, -143, 9], [38, -142, 9]]},
  crown: {n: "a crown", p: [[10, -100, 8], [22, -103, 8], [34, -102, 8], [46, -98, 8], [4, -114, 6], [2, -124, 4], [18, -118, 6], [18, -129, 4], [33, -118, 6], [34, -129, 4], [48, -112, 6], [52, -122, 4]]},
  ears: {n: "bunny ears", p: [[14, -98, 8], [10, -112, 8], [7, -126, 8], [5, -139, 7], [36, -97, 8], [38, -111, 8], [41, -125, 8], [44, -138, 7]]},
  spikes: {n: "a mohawk", p: [[-62, -76, 9], [-50, -92, 10], [-34, -104, 11], [-16, -110, 12], [2, -110, 12], [18, -105, 11], [32, -97, 9], [-20, -124, 7], [0, -125, 7], [18, -119, 7], [-38, -117, 6]]},
  shell: {n: "a snail shell", p: [[-14, -112, 12], [-32, -112, 12], [4, -112, 12], [-14, -128, 12], [-32, -127, 11], [4, -127, 11], [-14, -142, 10]], spiral: [-14, -124, 22]},
  cake: {n: "a birthday cake", p: [[-38, -106, 10], [-22, -108, 10], [-6, -108, 10], [10, -107, 10], [-30, -122, 9], [-15, -123, 9], [1, -122, 9], [-14, -137, 8]], cherry: [-14, -148]},
  cloud: {n: "a little cloud", p: [[-30, -110, 10], [-14, -112, 13], [4, -112, 12], [20, -107, 9], [-6, -124, 11]]}};
ACTS.foam = {
  name: "Foam fun", icon: "foam", scene: "tub",
  how: X => X && X.free ? (live() ? "Now make anything you like: tilt to aim, hold his nose for foam." : "Now make anything you like with the foam.") : (live() ? "Tilt him to aim, <b>hold his nose</b> for foam. Fill the dotted shape." : "Hold your finger down and fill the dotted shape with foam."),
  init(X) { const K = Object.keys(SHAPES), d = Math.floor(Date.now() / 864e5) + (B().foams || 0); X.todo = [K[d % K.length], K[(d + 3) % K.length]]; X.puffs = []; X.free = false; X.tada = 0; X.jet = {x: X.w * .6, y: X.top - 120 * X.k, on: 0}; X.shapeN = 0; ACTS.foam.pick(X); },
  pick(X) { const id = X.todo[X.shapeN]; X.shape = id ? SHAPES[id] : null; X.free = !id; X.dots = []; X.guide = null; if (X.shape) { for (const [u, v, r] of X.shape.p) for (let a = 0; a < 7; a++) { const q = a ? r * .62 : 0, z = a / 6 * TAU, p = [u + Math.cos(z) * q, v + Math.sin(z) * q]; X.dots.push({u: p[0], v: p[1], ok: 0}); } X.say(`${X.shape.n}, please!`, 2.4); } else { X.puffs = X.puffs.filter(p => !p.set); X.freeT = 0; } X.howNow(); tools(X); },
  cover: X => X.dots.length ? X.dots.filter(d => d.ok).length / X.dots.length : 0,
  progress: X => X.free ? .67 + Math.min(.33, X.freeT / 25) : (X.shapeN + ACTS.foam.cover(X)) / 3,
  step(X, dt) {
    let on = 0; const J = X.jet;
    if (X.live) { let tx = X.hx + (8 + X.ax * 78) * X.k, ty = X.hy - (112 + X.ay * 42) * X.k; if (X.shape) { let b = null, bd = 30 * X.k; for (const d of X.dots) if (!d.ok) { const [x, y] = X.at(d.u, d.v), q = Math.hypot(x - tx, y - ty); if (q < bd) { bd = q; b = [x, y]; } } if (b) { tx = lerp(tx, b[0], .55); ty = lerp(ty, b[1], .55); } } J.x = lerp(J.x, tx, 1 - Math.exp(-dt * 8)); J.y = lerp(J.y, ty, 1 - Math.exp(-dt * 8)); on = MO.nose ? 1 : 0; }
    else if (X.ptr.down) { J.x = X.ptr.x; J.y = X.ptr.y - 14; on = 1; }
    J.on = lerp(J.on, on, .3); X.eye = X.tada > 0 ? "happy" : on ? "open" : "happy";
    if (X.tada > 0) { X.tada -= dt; if (X.tada <= 0) { X.shapeN++; X.puffs.forEach(p => { p.go = .2 + Math.random() * .8; }); ACTS.foam.pick(X); } }
    else if (on) { const [u, v] = X.unat(J.x, J.y); X.pT = (X.pT || 0) + dt; const L = X.lastP; if ((!L || Math.hypot(u - L[0], v - L[1]) > 4.5 || X.pT > .16) && X.puffs.length < 190 && v < -34) { X.pT = 0; X.lastP = [u, v]; X.puffs.push({u: u + (Math.random() - .5) * 3, v: v + (Math.random() - .5) * 3, r: 6.5 + Math.random() * 3, g: 0}); tone(700 + Math.random() * 300, 420, .05, "sine", .03); X.bz = (X.bz || 0) + 1; if (X.bz % 4 === 0) cue("wobble"); } }
    else X.lastP = null;
    for (const p of X.puffs) { p.g = Math.min(1, p.g + dt * 6);
      if (p.go != null) { p.go -= dt; if (p.go < 0) p.slip = 1; }
      else if (!p.set && !p.slip) { p.t = (p.t || 0) + dt; const inside = X.free ? Math.hypot((p.u + 6) / 84, (p.v + 62) / 96) < 1 : X.shape && X.shape.p.some(([u, v, r]) => Math.hypot(p.u - u, p.v - v) < r + 4); if (inside) { p.set = 1; for (const d of X.dots) if (!d.ok && Math.hypot(p.u - d.u, p.v - d.v) < p.r + 2) d.ok = 1; } else if (p.t > .5) p.slip = 1; }
      if (p.slip) { p.vv = (p.vv || 0) + dt * 90; p.v += p.vv * dt; p.r -= dt * 1.2; if (p.v > -36) { p.dead = 1; const [x] = X.at(p.u, 0); poke(X, x, 26); } } }
    X.puffs = X.puffs.filter(p => !p.dead && p.r > 1);
    if (X.free) { X.freeT += dt; if (X.freeDone) return true; }
    else if (X.tada <= 0 && ACTS.foam.cover(X) >= .93) { X.tada = 2.6; X.say(["ta-daa!", "how do I look?", "fancy!"][X.shapeN % 3], 2); X.eye = "happy"; cue("win"); if (!quiet()) SP.SND.level(); for (const [u, v] of X.shape.p) if (Math.random() < .6) X.spark(...X.at(u, v)); poke(X, X.hx, 60, 5); }
  },
  guide(X, c) {   // the dotted outline of the whole shape, made once
    if (!X.guide) { const cv = document.createElement("canvas"), d = 2, g = cv.getContext("2d"); cv.width = X.w * d; cv.height = X.h * d; g.scale(d, d); g.setLineDash([5, 6]); g.lineCap = "round"; g.lineWidth = 2.6; g.strokeStyle = "#fff"; const P = X.shape.p.map(([u, v, r]) => [...X.at(u, v), r * X.k]); for (const [x, y, r] of P) { g.beginPath(); g.arc(x, y, r + 2, 0, TAU); g.stroke(); } g.globalCompositeOperation = "destination-out"; for (const [x, y, r] of P) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.globalCompositeOperation = "destination-over"; g.fillStyle = "rgba(90,150,180,.28)"; for (const [x, y, r] of P) { g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.fill(); } X.guide = cv; }
    c.globalAlpha = .75 + .25 * Math.sin(X.t * 3); c.drawImage(X.guide, 0, 0, X.w, X.h); c.globalAlpha = 1;
  },
  draw(X, c) {
    if (X.shape && X.tada <= 0) ACTS.foam.guide(X, c);
    foamPile(c, X.puffs.map((p, i) => { const [x, y] = X.at(p.u, p.v), s = 1 + (X.tada > 0 ? Math.sin(X.t * 9 + i * .3) * .05 : 0); return [x, y, p.r * X.k * p.g * s]; }));
    if (X.shape && X.tada > 0) { const S = X.shape, a = clamp((2.6 - X.tada) * 3, 0, 1); c.globalAlpha = a; if (S.spiral) { const [x, y] = X.at(S.spiral[0], S.spiral[1]); c.strokeStyle = "#8fc0d6"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); for (let q = 0; q < TAU * 2.2; q += .2) c.lineTo(x + Math.cos(q) * (S.spiral[2] * X.k * (1 - q / (TAU * 2.3))), y + Math.sin(q) * (S.spiral[2] * X.k * .86 * (1 - q / (TAU * 2.3)))); c.stroke(); } if (S.cherry) { const top = X.puffs.filter(p => Math.abs(p.u - S.cherry[0]) < 9).reduce((m, p) => Math.min(m, p.v - p.r), -128), [x, y] = X.at(S.cherry[0], top - 3); c.fillStyle = "#d23a2c"; c.beginPath(); c.arc(x, y, 5.5 * X.k, 0, TAU); c.fill(); c.fillStyle = "#ffffffb0"; c.beginPath(); c.arc(x - 2 * X.k, y - 2 * X.k, 1.5 * X.k, 0, TAU); c.fill(); c.strokeStyle = "#5a7a2e"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 5 * X.k); c.quadraticCurveTo(x + 3 * X.k, y - 12 * X.k, x + 8 * X.k, y - 13 * X.k); c.stroke(); } c.globalAlpha = 1; }
  },
  front(X, c) {   // a little bottle that squirts the foam
    if (X.tada > 0) return; const J = X.jet, s = Math.min(1.25, X.w / 320); c.save(); c.translate(J.x, J.y); c.rotate(.62 + J.on * .1); c.scale(s, s); c.fillStyle = "#f6f1e4"; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(6, -13); c.lineTo(-6, -13); c.fill(); c.fillStyle = "#e58aa6"; c.beginPath(); c.roundRect(-13 + J.on * 1.5, -54, 26 - J.on * 3, 42, 9); c.fill(); c.fillStyle = "#ffffff70"; c.beginPath(); c.roundRect(-9 + J.on * 1.5, -48, 5, 28, 3); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(4, -31, 5.5, 0, TAU); c.arc(7, -26, 3.4, 0, TAU); c.fill(); c.restore(); if (J.on > .2) bubble(c, J.x, J.y + 3, 4 + J.on * 3, .95);
  },
  finish(X) { const b = B(); b.foams = (b.foams || 0) + 1; b.foam = 1; b.foamT = Date.now(); SP.S.fun = pc(SP.S.fun + 8); return Math.round(ACTS.foam.progress(X) * 100); },
};
const ROUTINE = ["scrub", "rinse", "dry", "spa"];

/* ---------- the runner (inside the game screen) ---------- */
const css = document.createElement("style");
css.textContent = `
.bt-wrap{position:absolute;inset:0;overflow:hidden;border-radius:22px}.bt-wrap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.bt-top{position:absolute;left:10px;right:10px;top:10px;display:flex;gap:6px;align-items:center;pointer-events:none}
.bt-steps{display:flex;gap:4px;flex:1;flex-wrap:wrap}.bt-steps span{font-size:12px;font-weight:600;padding:4px 9px;border-radius:99px;background:#1b2418b0;color:#f1ecdd}.bt-steps span.on{background:#f1ecdd;color:#1b2418}.bt-steps span.done{background:#5b8f2dcc}
.bt-chip{font-size:11.5px;padding:4px 9px;border-radius:99px;background:#1b2418b0;color:#f1ecdd;white-space:nowrap}.bt-chip.on{background:#5b8f2d}
.bt-prog{position:absolute;left:14px;right:14px;top:44px;height:7px;border-radius:4px;background:#1b241840;overflow:hidden;pointer-events:none}.bt-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7cc0e8,#9fe3c0);transition:width .15s}
.bt-how{position:absolute;left:12px;right:12px;bottom:12px;padding:10px 14px;border-radius:16px;background:#1b2418d8;color:#f1ecdd;font-size:14px;line-height:1.35;text-align:center;pointer-events:none}.bt-how b{color:#ffe9a0;font-weight:600}
.bt-tools{position:absolute;left:12px;right:12px;bottom:78px;display:flex;gap:8px;justify-content:center}
.bt-tools button{min-height:46px;border-radius:23px;padding:0 15px;font-size:14px;font-weight:600;background:#f1ecdd;color:#1b2418;box-shadow:0 3px 10px #0003;touch-action:none}.bt-tools button.on{background:#f2c94c}
.bt-card{position:absolute;inset:auto 16px 16px;padding:18px 16px 16px;border-radius:22px;background:#1b2418f2;color:#f1ecdd;text-align:center;animation:fbIn .25s ease-out}
.bt-card h3{margin:0 0 4px;font-size:24px;font-weight:600}.bt-card p{margin:4px 0;color:#d8d2c2;font-size:14.5px}.bt-card .row{display:flex;gap:8px;justify-content:center;margin-top:12px}
.bt-card .row button{min-height:46px;padding:0 18px;border-radius:23px;font-weight:600}.bt-card .row button.pri{background:#f1ecdd;color:#1b2418}.bt-card .row button.sec{background:#ffffff22;color:#f1ecdd}
.bt-gain{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 2px}.bt-gain span{background:#ffffff18;border-radius:12px;padding:6px 10px;font-size:13px}.bt-gain b{display:block;font-size:17px}
.bt-sum{display:flex;gap:12px;align-items:center;background:var(--btn);border-radius:18px;padding:12px}
.bt-sum .bt-big{flex:none;width:74px;height:74px;border-radius:50%;display:grid;place-items:center;font:600 21px Fredoka,sans-serif;background:conic-gradient(#5aa7d6 calc(var(--v)*1%),color-mix(in srgb,var(--ink) 12%,transparent) 0);position:relative}
.bt-sum .bt-big::before{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--btn)}.bt-sum .bt-big span{position:relative}
.bt-sum ul{margin:0;padding:0;list-style:none;font-size:14px;line-height:1.5}.bt-sum li::before{content:"• ";color:var(--soft)}
.bt-full{width:100%;margin-top:10px;min-height:62px;border-radius:18px;display:flex;align-items:center;gap:12px;padding:8px 14px;text-align:left;background:linear-gradient(135deg,#5aa7d6,#7cc8b8);color:#fff;font-size:17px;font-weight:600;box-shadow:0 4px 14px #5aa7d644}
.bt-full small{display:block;font-size:12.5px;font-weight:500;opacity:.92}.bt-full svg{width:34px;height:34px;flex:none}
.bt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}
.bt-act{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px 12px;border-radius:16px;background:var(--btn);text-align:left;min-height:96px;position:relative}
.bt-act svg{width:34px;height:34px}.bt-act b{font-size:15px}.bt-act small{font-size:12px;color:var(--soft);line-height:1.3}
.bt-act i{position:absolute;right:10px;top:10px;font-style:normal;font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px;background:#d23a2c;color:#fff}.bt-act i.ok{background:#5b8f2d}
.bt-note{font-size:12.5px;color:var(--soft);margin-top:10px!important;text-align:center}
`;
document.head.appendChild(css);
const ICON = {
  foam: `<svg viewBox="0 0 34 34"><g fill="#fff" stroke="#8fc0d6" stroke-width="1.600"><circle cx="9" cy="23" r="6"/><circle cx="25" cy="23" r="6"/><circle cx="12" cy="14" r="5.500"/><circle cx="22" cy="14" r="5.500"/><circle cx="17" cy="7.500" r="4.500"/></g><path d="M9 23a6 6 0 0 1 3-9 6 6 0 0 1 5-6.500 6 6 0 0 1 5 6.500 6 6 0 0 1 3 9 6 6 0 0 1-8 4 6 6 0 0 1-8-4z" fill="#fff"/><path d="M12 22q2 2 4 0M19 18q2 2 4 0M14 13q1.500 1.500 3 0" stroke="#b9dbe8" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>`,
  scrub: `<svg viewBox="0 0 34 34"><rect x="5" y="12" width="24" height="16" rx="5" fill="#f6d24a"/><rect x="5" y="12" width="24" height="5" rx="3" fill="#6ab04a"/><circle cx="12" cy="22" r="1.6" fill="#e0b832"/><circle cx="20" cy="24" r="1.6" fill="#e0b832"/><circle cx="24" cy="8" r="3.4" fill="#fff" stroke="#7cb8d8"/><circle cx="16" cy="6" r="2.2" fill="#fff" stroke="#7cb8d8"/></svg>`,
  rinse: `<svg viewBox="0 0 34 34"><path d="M7.500 12.500C11 11.500 15 11.500 18.500 12.500C20 17 20.500 21 20 25C19 27 7 27 6 25C5.500 21 6 17 7.500 12.500z" fill="#d23a2c"/><circle cx="10" cy="17" r="2" fill="#f6f1e4"/><circle cx="16" cy="22" r="2.4" fill="#f6f1e4"/><path d="M19 22l9-9 2 2-9 9z" fill="#c8342a"/><path d="M8 12a6 6 0 0 1 10 0" stroke="#a82418" stroke-width="2.4" fill="none"/><path d="M29 18v4M26 20v4M31 22v3" stroke="#7cc0e8" stroke-width="2" stroke-linecap="round"/></svg>`,
  dry: `<svg viewBox="0 0 34 34"><ellipse cx="12" cy="14" rx="9" ry="8" fill="#8ad0c0"/><rect x="17" y="10" width="11" height="8" rx="3" fill="#6ab0a0"/><rect x="9" y="18" width="6" height="12" rx="3" fill="#7ac0b0"/><circle cx="11" cy="14" r="3.6" fill="#3a5a52"/><path d="M29 11q3 3 0 6M31 9q4 5 0 10" stroke="#9ab" stroke-width="1.6" fill="none"/></svg>`,
  spa: `<svg viewBox="0 0 34 34"><path d="M4 20q13-14 26 0z" fill="#7b5536"/><path d="M6 20l2-6 2 5 2-7 2 6 2-7 2 6 2-6 2 5 2-6 2 5 2-4" stroke="#3e2a18" stroke-width="1.2" fill="#5a3d24"/><path d="M14 10q4-5 9-1q-5 4-9 1z" fill="#e08a2a"/><rect x="5" y="24" width="24" height="4" rx="2" fill="#e8b86a"/><path d="M7 28v3M11 28v3M15 28v3M19 28v3M23 28v3M27 28v3" stroke="#d8a050" stroke-width="1.6"/></svg>`,
  teeth: `<svg viewBox="0 0 34 34"><rect x="2" y="20" width="22" height="5" rx="2.5" fill="#5aa8d8" transform="rotate(-25 13 22)"/><rect x="20" y="8" width="10" height="6" rx="2" fill="#f6f1e4" transform="rotate(-25 25 11)"/><path d="M20 6l1-4M23 6l1-4M26 5l1-4" stroke="#cfe6f6" stroke-width="2" transform="rotate(-25 25 5)"/><circle cx="8" cy="9" r="2.6" fill="#fff" stroke="#7cb8d8"/><path d="M27 22l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" fill="#f2c94c"/></svg>`,
  full: `<svg viewBox="0 0 24 24"><use href="#i-bath"/></svg>`,
};
let R = null;   // the run in progress
function run(list, routine) {
  R = {list, routine, i: 0, results: [], gains: {}, start: {clean: SP.S.clean}};
  SP.startGame("bath");
}
function begin() {
  const body = $("#g-body"); body.innerHTML = `<div class="bt-wrap"><canvas id="cv"></canvas><div class="bt-top"><div class="bt-steps" id="bt-steps"></div><span class="bt-chip" id="bt-chip"></span></div>
    <div class="bt-prog"><i id="bt-pg"></i></div><div class="bt-tools" id="bt-tools"></div><div class="bt-how" id="bt-how"></div></div>`;
  if (!R) R = {list: ["scrub"], routine: false, i: 0, results: [], gains: {}, start: {clean: SP.S.clean}};
  const cv = $("#cv"); let [c, w, h] = ARC ? ARC.fit(cv) : SP.fitCanvas(cv);
  if (ARC) { ARC.want(true); MO.profile = "bath"; MO.reflex = undefined; }
  const X = {c, w, h, t: 0, k: 1, carry: {}, ptr: {x: 0, y: 0, down: false, speed: 0, vx: 0, edge: false, rev: [], revRate: 0, lastDx: 0, sx: 0, sy: 0, t0: 0}, fx: [], rings: [], msg: "", msgT: 0, eye: "open", mouth: "", blush: 0, wetness: 0, fluff: 0, slosh: 0, sv: 0, water: Water(), win: WIN(w, h)}; X.steam = Steam(X);
  R.X = X;
  X.at = (u, v) => [X.hx + u * X.k, X.hy + v * X.k]; X.unat = (x, y) => [(x - X.hx) / X.k, (y - X.hy) / X.k];
  X.say = (m, s = 1.6) => { X.msg = m; X.msgT = s; X.sayT = 3; };
  X.spark = (x, y) => { for (let i = 0; i < 8; i++) X.fx.push({x, y, vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 160 - 40, life: .6, k: "star"}); };
  X.splash = (x, y) => { for (let i = 0; i < 3; i++) X.fx.push({x, y, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 80, life: .4, k: "drop"}); };
  X.ring = (x, y) => { X.rings.push({x, y, t: 0}); poke(X, x, 16, 1.5); };
  const onGlass = (x, y) => { const r = X.win, a = ACTS[R.list[R.i]]; return !X.card && a.scene !== "mirror" && a !== ACTS.rinse && a !== ACTS.foam && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; }, inTub = (x, y) => ACTS[R.list[R.i]].scene === "tub" && Math.abs(x - X.w / 2) < X.TW / 2 && y > X.top - 14 && y < X.top + X.TH;
  X.howNow = () => { const a = ACTS[R.list[R.i]]; $("#bt-how").innerHTML = a.how(X); };
  X.tools = () => tools(X);
  layout(X); setup(X);
  // pointer
  const P = X.ptr, pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let lastT = 0;
  cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} { const [gx, gy] = pos(e); if (onGlass(gx, gy)) { X.glass = true; X.steam.down(gx, gy); return; } X.wade = inTub(gx, gy) && [gx, gy]; if (X.wade) poke(X, gx, 70); } X.downPhase = X.phase; [P.x, P.y] = pos(e); P.sx = P.x; P.sy = P.y; P.t0 = performance.now(); P.down = true; P.edge = true; P.speed = 0; lastT = performance.now(); P.rev = []; P.lastDx = 0; };
  cv.onpointermove = e => { const [x, y] = pos(e); if (X.glass) { X.steam.move(x, y); return; } if (P.down && inTub(x, y)) { const f = clamp((x - P.x) * 5, -120, 120); poke(X, x + (f > 0 ? 14 : -14), -Math.abs(f)); if (Math.abs(f) > 90 && Math.random() < .3) X.splash(x, X.top); } const now = performance.now(), dt = Math.max(1, now - lastT) / 1000; if (P.down) { const dx = x - P.x, sp = Math.hypot(dx, y - P.y) / dt; P.speed = lerp(P.speed, sp, .35); P.vx = dx / dt; if (Math.abs(dx) > 3) { const s = Math.sign(dx); if (P.lastDx && s !== P.lastDx) P.rev.push(now); P.lastDx = s; } } P.x = x; P.y = y; lastT = now; };
  cv.onpointerup = cv.onpointercancel = e => { if (X.glass) { X.glass = false; X.steam.up(); return; } if (!P.down) return; P.down = false; P.speed = 0; const a = ACTS[R.list[R.i]], dx = P.x - P.sx, dy = P.y - P.sy, quick = performance.now() - P.t0 < 260 && Math.hypot(dx, dy) < 14;
    if (a === ACTS.spa && X.downPhase === "comb") ACTS.spa.swipe(X, dx);   // the drag that plucked the last leaf isn't a comb stroke
    if (a === ACTS.dry && quick) { const [u, v] = X.unat(P.x, P.y); if (Math.hypot((u + 8) / 90, (v + 50) / 75) < 1.1) ACTS.dry.pat(X); }
    if (a === ACTS.dry && P.rev.filter(t => performance.now() - t < 900).length >= 3) ACTS.dry.shake(X);
    if (a === ACTS.scrub && quick && X.duckHit(P.x, P.y)) { X.duckJump = .5; poke(X, X.duckX, 90); tone(1200, 1500, .08, "square", .05); tone(1500, 1100, .08, "square", .05); } };
  X.duckHit = (x, y) => Math.hypot(x - X.duckX, y - X.duckY) < 26;
  // the hedgehog's own gestures
  if (ARC) {
    MO.h = {};
    MO.h.shake = () => { const a = ACTS[R.list[R.i]]; if (a === ACTS.dry) ACTS.dry.shake(X); };
    MO.h.tap = () => { const a = ACTS[R.list[R.i]]; if (a === ACTS.dry) ACTS.dry.pat(X); };
    MO.h.noseDown = () => { X.noseEdgeAt = performance.now(); };
  }
  let lastT0 = performance.now(), pp = MO.pitch || 0;
  const loop = now => {
    if (!SP.G.on || SP.G.id !== "bath" || !R) return;
    const dt = Math.min(.033, (now - lastT0) / 1000); lastT0 = now; X.t += dt;
    X.live = live();
    // v0.6.4: left / right comes from tilting him (roll), up / down from his nose (pitch): both measured against gravity, so
    // they don't drift. The compass heading (yaw) drifts while he lies still and made the comb say "ouch" on its own.
    X.ax = Math.tanh(((MO.roll || 0) - X.r0) / .45); X.ay = Math.tanh(((MO.pitch || 0) - X.p0) / .4);
    X.prate = lerp(X.prate || 0, ((MO.pitch || 0) - pp) / Math.max(dt, .001), .15); pp = MO.pitch || 0;   // smoothed: the stream comes in little batches
    X.gstd = X.live ? gyroStd() : 0; X.astd = X.live ? accStd() : 0; X.wig = X.live ? wiggles() : 0;
    X.noseEdge = X.noseEdgeAt && now - X.noseEdgeAt < 200; if (X.noseEdge && MO.nose) X.noseEdgeAt = 0;
    P.rev = P.rev.filter(t => now - t < 500); P.revRate = P.rev.length * 2; if (!P.down) P.speed *= .8;
    const a = ACTS[R.list[R.i]];
    if (X.banner > 0) X.banner -= dt;
    let done = false;
    if (!X.card && !(X.banner > 0)) done = a.step(X, dt);
    P.edge = false;
    // water slosh in the tub: follows his roll (or the finger), a little spring
    const tgt = X.live ? clamp(-(MO.roll || 0) * .6, -.5, .5) : clamp(P.down ? P.vx * .0006 : 0, -.3, .3);
    X.sv += ((tgt - X.slosh) * 30 - X.sv * 4) * dt; X.slosh += X.sv * dt; if (a.scene === "tub") waterStep(X.water, dt, X.slosh + Math.sin(X.t * 1.7) * .012); X.steam.step(dt);
    draw(X, a);
    $("#bt-pg").style.width = `${Math.round(clamp(a.progress(X), 0, 1) * 100)}%`; $("#g-score").textContent = `${Math.round(SP.S.clean)}%`;
    const chip = $("#bt-chip"); if (chip) { chip.innerHTML = X.live ? SP.hogI + " hedgehog" : "touch"; chip.classList.toggle("on", X.live); }
    if (X.live !== X.wasLive) { X.wasLive = X.live; X.howNow(); if (X.live) recenter(X); }
    if (done) next(X);
    SP.G.loop = requestAnimationFrame(loop);
  };
  SP.G.loop = requestAnimationFrame(loop);
}
function recenter(X) { X.y0 = MO.yaw || 0; X.p0 = MO.pitch || 0; X.r0 = MO.roll || 0; }
function layout(X) {
  const a = ACTS[R.list[R.i]], {w, h} = X;
  if (a.scene === "tub") { X.k = Math.min(w * .0042, h * .0023); X.top = h * .56; X.hx = w * .48; X.hy = X.top + 30 * X.k; X.TW = w * .9; X.TH = h * .2; }
  else if (a.scene === "mat") { X.k = Math.min(w * .0038, h * .0021); X.hx = w * .47; X.hy = h * .73; }
  else { X.k = Math.min(w / 150, h / 200); X.hx = w * .5 - 60 * X.k; X.hy = h * .5 + 40 * X.k; }
}
function setup(X) {
  const a = ACTS[R.list[R.i]]; layout(X); recenter(X);
  if (ARC) { MO.profile = a === ACTS.dry ? "nails" : "bath"; ARC.ping && ARC.ping(); }   // "nails": his shake plays the whoosh + shiver himself, instantly
  X.eye = "open"; X.mouth = ""; X.blush = 0; X.bristle = 0; X.sheen = 0; X.tool = null;
  X.wetness = a === ACTS.dry ? 0 : a === ACTS.spa || a === ACTS.teeth ? 0 : a === ACTS.rinse ? .25 : 0; X.fluff = a === ACTS.spa ? .55 : 0;
  a.init(X); X.howNow(); tools(X); steps(X);
  if (R.list.length > 1) { X.banner = 1.2; X.bannerTxt = `${R.i + 1}. ${a.name}`; }
}
function steps(X) {
  const el = $("#bt-steps"); if (!el) return;
  const SHORT = {foam: "Foam", scrub: "Scrub", rinse: "Rinse", dry: "Dry", spa: "Spa", teeth: "Teeth"};
  el.innerHTML = R.list.length > 1 ? R.list.map((id, i) => `<span class="${i < R.i ? "done" : i === R.i ? "on" : ""}">${i < R.i ? "✓ " : `${i + 1} `}${SHORT[id]}</span>`).join("") : `<span class="on">${ACTS[R.list[R.i]].name}</span>`;
}
function tools(X) {
  const el = $("#bt-tools"); if (!el) return; const a = ACTS[R.list[R.i]]; el.innerHTML = "";
  if (a === ACTS.dry) {
    el.innerHTML = `<button data-t="shake">Shake</button><button data-t="pat">Towel pat</button><button data-t="blow">Hold: blow-dry</button>`;
    el.querySelector("[data-t=shake]").onclick = () => ACTS.dry.shake(X); el.querySelector("[data-t=pat]").onclick = () => ACTS.dry.pat(X);
    const b = el.querySelector("[data-t=blow]"); b.onpointerdown = e => { e.preventDefault(); X.tool = "blow"; b.classList.add("on"); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (X.tool === "blow") X.tool = null; b.classList.remove("on"); };
  } else if (a === ACTS.foam && X.free) { el.innerHTML = `<button data-t="ok">I'm done</button>`; el.querySelector("button").onclick = () => { X.freeDone = true; }; }
  else if (a === ACTS.teeth && X.phase === "rinse") { el.innerHTML = `<button data-t="rinse">${SP.em("drop")} Rinse</button>`; el.querySelector("button").onclick = () => ACTS.teeth.rinse(X); }
}
function draw(X, a) {
  const {c, w, h} = X; c.clearRect(0, 0, w, h);
  c.drawImage(room(w, h, a.scene), 0, 0, w, h); if (a.scene !== "mirror") windowPane(c, X);
  if (a.scene === "tub") { for (let i = 0; i < 6; i++) { const q = (X.t * .11 + i / 6) % 1, x = w * (.14 + i * .145) + Math.sin(X.t * .7 + i * 2) * 12, y = X.top - q * h * .3; c.globalAlpha = .16 * Math.sin(q * PI); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, 20 + q * 26, 14 + q * 20, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  const o = {wet: X.wetness, fluff: X.fluff, t: X.t, eye: X.eye, mouth: X.mouth, blush: X.blush, sheen: X.sheen, bristle: X.bristle};
  X.bristle = Math.max(0, (X.bristle || 0) - .03);
  if (a.scene === "tub") {
    tub(c, w / 2, X.top, X.TW, X.TH, "back", X);
    drawHog(c, X.hx, X.hy, X.k, Object.assign(o, {noShadow: true}));
    a.draw(X, c);
    tub(c, w / 2, X.top, X.TW, X.TH, "front", X);
    // bubbles piled on the rim and the duck riding the water
    for (let i = 0; i < 9; i++) { const u = i / 8, x = w / 2 - X.TW * .46 + u * X.TW * .92, y = X.top + Math.sin(u * PI) * X.TW * .1 - 2 + waterAt(X, x) * .6 + Math.sin(X.t * 2 + i) * 1.2; if (i % 3 !== 1) bubble(c, x, y, 5 + (i % 3) * 2.5); }
    X.duckX = w / 2 - X.TW * .3 + Math.sin(X.t * .4) * 20; X.duckJump = Math.max(0, (X.duckJump || 0) - 1 / 60);
    X.duckY = X.top + 8 + waterAt(X, X.duckX) + Math.sin(X.t * 2.2) * 1.2 - Math.sin((X.duckJump || 0) / .5 * PI) * 16;
    duck(c, X.duckX, X.duckY, Math.min(1.25, w / 320), clamp((waterAt(X, X.duckX + 14) - waterAt(X, X.duckX - 14)) * .035, -.4, .4) + Math.sin(X.t * 1.6) * .05);
  } else if (a.scene === "mat") {
    const rot = X.shakeT > 0 ? Math.sin(X.t * 46) * .1 * (X.shakeT / .7) : 0;
    a.draw(X, c);
    drawHog(c, X.hx, X.hy, X.k, Object.assign(o, {rot}));
  } else {
    drawHog(c, X.hx, X.hy, X.k, Object.assign(o, {noShadow: true}));
    a.draw(X, c);
  }
  if (a.front) a.front(X, c);
  for (const r of X.rings) { r.t += 1 / 60; c.strokeStyle = `rgba(255,255,255,${.7 - r.t})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(r.x, r.y, 4 + r.t * 30, 2 + r.t * 8, 0, 0, TAU); c.stroke(); } X.rings = X.rings.filter(r => r.t < .7);
  for (const f of X.fx) { f.life -= 1 / 60; f.x += f.vx / 60; f.y += f.vy / 60; f.vy += 6; if (f.k === "star") star(c, f.x, f.y, 5, clamp(f.life * 2, 0, 1)); else { c.fillStyle = "rgba(150,210,245,.9)"; c.beginPath(); c.arc(f.x, f.y, 2, 0, TAU); c.fill(); } } X.fx = X.fx.filter(f => f.life > 0);
  if (X.msgT > 0) { X.msgT -= 1 / 60; const [bx, by] = a.scene === "mirror" ? [w * .5, h * .14] : X.at(40, -128); sayBubble(c, clamp(bx, 90, w - 90), Math.max(by, 90), X.msg, X.msgT * 3); } if (X.sayT > 0) X.sayT -= 1 / 60;
  if (X.banner > 0) { const al = clamp(Math.min(X.banner * 4, (1.2 - X.banner) * 6), 0, 1); c.globalAlpha = al; c.fillStyle = "#1b2418e6"; c.beginPath(); c.roundRect(w / 2 - 120, h * .4 - 30, 240, 60, 20); c.fill(); c.fillStyle = "#f1ecdd"; c.font = "600 24px Fredoka, Nunito, sans-serif"; c.textAlign = "center"; c.fillText(X.bannerTxt, w / 2, h * .4 + 8); c.globalAlpha = 1; }
}
function next(X) {
  const id = R.list[R.i], a = ACTS[id]; R.results.push([id, a.finish(X)]); SP.save(); SP.render();
  if (R.i + 1 < R.list.length) { R.i++; setup(X); return; }
  done(X);
}
function done(X) {
  const b = B(), today = new Date().toDateString(), full = R.routine && R.list.length === ROUTINE.length;
  let acorns = 2 * R.results.length, xp = 3 * R.results.length;
  if (full) { b.shine = Date.now() + 3 * 3.6e6; if (b.full !== today) { b.full = today; acorns += 12; xp += 10; } }
  if (full) { b.fulls = (b.fulls || 0) + 1; SP.moment && SP.moment("bath"); }   // v0.6.8: a letter can wait for the first full bath; the count earns the shower cap
  SP.S.fun = pc(SP.S.fun + 2 * R.results.length);
  SP.gain(xp, acorns); SP.save(); SP.render(); cue(full ? "win" : "polish"); if (!quiet()) SP.SND.level && SP.SND.level();
  X.card = true; X.eye = "happy"; X.mouth = "grin"; X.fluff = Math.max(X.fluff, full ? .7 : X.fluff); X.sheen = full ? 1 : X.sheen;
  const gained = Math.round(SP.S.clean - R.start.clean), el = document.createElement("div"); el.className = "bt-card";
  el.innerHTML = `<h3>${full ? "Squeaky clean!" : SP.S.clean > 90 ? "Spotless!" : "All done!"}</h3><p>${full ? `${SP.esc(SP.S.name)} smells like bubbles and sunshine.` : ACTS[R.list[R.list.length - 1]].name + " finished."}</p>
    <div class="bt-gain"><span>Clean<b>${Math.round(SP.S.clean)}%</b></span>${gained > 0 ? `<span>Cleaner<b>+${gained}</b></span>` : ""}<span>Acorns<b>+${acorns}</b></span></div>
    <div class="row"><button class="sec" id="bt-menu">Bath menu</button><button class="pri" id="bt-done">Done</button></div>`;
  $(".bt-wrap").appendChild(el); $("#bt-tools").innerHTML = ""; $("#bt-how").style.display = "none";
  $("#bt-done").onclick = () => SP.closeGame(); $("#bt-menu").onclick = () => { SP.closeGame(); setTimeout(sheet, 250); };
  R.finished = true;
}
function stop() {
  if (R && R.X && !R.finished) { const a = ACTS[R.list[R.i]], X = R.X; if (a.progress(X) > .15) { try { a.finish(X); SP.save(); } catch (e) {} } }   // stopped half way: what was done still counts
  if (ARC) { MO.h = {}; MO.profile = ""; MO.reflex = undefined; ARC.want(false); }
  R = null;
}
SP.EXT.bath = {title: "Bath time", icon: "i-bath", noIntro: true, start: begin, stop, reward: () => 0};
SP.EXT.bath.peek = () => R && R.X ? {act: R.list[R.i], i: R.i, prog: ACTS[R.list[R.i]].progress(R.X), finished: !!R.finished, X: R.X} : null;   // for tests
SP.EXT.bath.ctl = {run, ACTS};

/* ---------- the bath menu (a sheet from the dock) ---------- */
function ago(t) { if (!t) return "never"; const m = (Date.now() - t) / 6e4; return m < 60 ? `${Math.max(1, Math.round(m))} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; }
function sheet() {
  const b = B(), S = SP.S, mudN = mudCount(), cl = Math.round(S.clean);
  const list = [mudN ? `${mudN} mud spot${mudN > 1 ? "s" : ""}` : "no mud", b.leaves ? `${b.leaves} ${b.leaves > 1 ? "leaves" : "leaf"} in his spines` : "spines tidy", b.foam ? "still bubbly: rinse him" : b.wet ? "still wet: dry him" : "", `teeth brushed ${ago(b.teethAt)}`].filter(Boolean);
  const badge = id => { const need = id === "scrub" ? mudN > 0 : id === "rinse" ? !!b.foam : id === "dry" ? !!b.wet : id === "spa" ? b.leaves > 0 : id === "foam" ? false : teethDue(); return need ? `<i>needs it</i>` : `<i class="ok">✓</i>`; };
  const sub = {scrub: "Sponge off the mud", rinse: "The watering-can shower", dry: "Shake, pat and blow-dry", spa: "Pluck leaves, comb his quills", teeth: "Tiny wiggles, sparkly smile", foam: "Hats, crowns and bunny ears"};
  const html = SP.head("Bath time", "") + `
    <div class="bt-sum"><div class="bt-big" style="--v:${cl}"><span>${cl}%</span></div><div><b>${cl > 85 ? "Squeaky clean" : cl > 60 ? "Fairly clean" : cl > 30 ? "A bit grubby" : "Very muddy"}</b><ul>${list.map(x => `<li>${SP.esc(x)}</li>`).join("")}</ul></div></div>
    ${S.asleep ? `<p class="bt-note">${SP.esc(S.name)} is asleep on the station. Bath time when he wakes up.</p>` : `
    <button class="bt-full" data-ba="full">${ICON.full}<span>Full bath<small>Scrub, rinse, dry and spa, one after the other</small></span></button>
    <div class="bt-grid">${["scrub", "rinse", "dry", "spa", "teeth", "foam"].map(id => `<button class="bt-act" data-ba="${id}">${ICON[id]}${id === "foam" ? "" : badge(id)}<b>${ACTS[id].name}</b><small>${sub[id]}</small></button>`).join("")}</div>
    <p class="bt-note">${live() ? SP.hogI + " The hedgehog is ready: every step has its own trick with him." : "Every step works with the real hedgehog (pick him up) or with your finger."}</p>`}`;
  SP.openSheet(html, sheet);
  document.querySelectorAll("[data-ba]").forEach(el => el.onclick = () => { const id = el.dataset.ba; run(id === "full" ? ROUTINE.slice() : [id], id === "full"); });   // the bath menu waits under the game (v0.6.8)
}
const bb = $("#b-bath"); if (bb) bb.onclick = sheet;

/* ---------- Spencer at home: mud, leaves, bubbles, drips, a smell, flies, or a shine ---------- */
function paint() {
  const g = document.getElementById("dirt"); if (!g) return; const b = B(), S = SP.S, n = mudCount(), shine = Date.now() < b.shine;
  const key = [n, b.leaves, b.foam, b.wet, S.clean < 30, S.clean < 15, shine].join(",");
  if (g.dataset.k === key) return; g.dataset.k = key;
  let s = "";
  // v0.9.0: real splashes that run along his spines (round lobes, a wet shine, a few drops around them) and real leaves
  const smooth = (pts, u, v) => { const m = (a, b) => [(a[0] + b[0]) / 2 + u, (a[1] + b[1]) / 2 + v], N = pts.length; let d = "M" + ART.P(...m(pts[N - 1], pts[0])); pts.forEach((p, k) => { d += "Q" + ART.P(p[0] + u, p[1] + v) + " " + ART.P(...m(p, pts[(k + 1) % N])); }); return d + "z"; };
  for (let i = 0; i < n; i++) { const [u, v, r] = MUD[i], [out, inn, dr] = ART.splash(i, r, v < -30 ? Math.atan2(v + 34, u - 6) : 0);
    s += `<path d="${smooth(out, u, v)}" fill="#3f2812" opacity=".92"/><path d="${smooth(inn, u, v)}" fill="#5e3f20" opacity=".9"/><path d="M${ART.P(u - r * .4, v - r * .28)}q${ART.f(r * .25)} ${ART.f(-r * .22)} ${ART.f(r * .55)} ${ART.f(-r * .12)}" stroke="#9a7850" stroke-width="1.100" fill="none" stroke-linecap="round" opacity=".75"/>${dr.map(([a, b, q]) => `<circle cx="${ART.f(u + a)}" cy="${ART.f(v + b)}" r="${ART.f(q)}" fill="#3f2812" opacity=".9"/>`).join("")}`; }
  const LEAF = ["#e08a2a", "#c8402a", "#a9772e", "#8f9a3a", "#d9632a"];
  for (let i = 0; i < b.leaves; i++) { const [u, v] = tip(SLOTS[i], .55), col = LEAF[(i + b.leaves * 3) % 5]; s += `<g transform="translate(${u.toFixed(1)} ${v.toFixed(1)}) rotate(${i % 2 ? 24 : -34}) scale(.68)"><g transform="translate(-15 0)">${ART.leaf(col)}</g></g>`; }
  if (b.foam) for (let i = 0; i < 12; i++) { const a = PI * (1 - i * .065), [u, v] = tip(a / PI, .2 + (i % 3) * .2); s += `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="${4 + (i % 3) * 2}" fill="#fff" opacity=".9" stroke="#9cc8e0" stroke-width="1"/>`; }
  if (b.wet) for (let i = 0; i < 6; i++) { const [u, v] = tip(.95 - i * .13, 1); s += `<path d="M${u.toFixed(1)} ${v.toFixed(1)}q-2.6 4.5 0 7q2.6-2.5 0-7z" fill="#8ac8f0"><animate attributeName="opacity" values="1;.3;1" dur="${1.4 + i * .2}s" repeatCount="indefinite"/></path>`; }
  if (S.clean < 30) for (let i = 0; i < 3; i++) s += `<path d="M${-30 + i * 18} -126 q-5 -7 0 -14 q5 -7 0 -14" stroke="#9aa86a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"><animate attributeName="opacity" values=".1;.75;.1" dur="${2.4 + i * .4}s" begin="${i * .5}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 6;0 -6" dur="${2.4 + i * .4}s" begin="${i * .5}s" repeatCount="indefinite"/></path>`;
  if (S.clean < 15) for (let i = 0; i < 2; i++) s += `<g><circle r="2.6" fill="#1d1712"/><ellipse cx="-1.5" cy="-2.4" rx="2" ry="1.2" fill="#ffffffb0"/><animateMotion dur="${2.6 + i}s" repeatCount="indefinite" path="M${-20 + i * 30} -140 a${26 - i * 6} 12 0 1 ${i} ${40 - i * 10} 0 a${26 - i * 6} 12 0 1 ${i} ${-40 + i * 10} 0"/></g>`;
  if (shine) for (let i = 0; i < 4; i++) { const [u, v] = tip(.9 - i * .18, 1.2); s += `<path d="M${u} ${v - 7}L${u + 2} ${v - 2}L${u + 7} ${v}L${u + 2} ${v + 2}L${u} ${v + 7}L${u - 2} ${v + 2}L${u - 7} ${v}L${u - 2} ${v - 2}Z" fill="#fff8d0"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="${i * .45}s" repeatCount="indefinite"/></path>`; }
  g.innerHTML = s;
}
// games outside leave him a bit grubbier; the garden ones sometimes a leaf in his spines
const OUTDOOR = ["roll", "snake", "golf", "fish", "rider", "nuts", "homes"];
SP.END_HOOKS.push(id => { if (id === "bath") return; const b = B(); SP.S.clean = clamp(SP.S.clean - 3, 0, 100); if (OUTDOOR.includes(id) && Math.random() < .35) b.leaves = Math.min(5, b.leaves + 1); });
window.SPENCER_BATH = {paint, sheet, run, ACTS, B, mudCount, drawHog};
setTimeout(() => { try { B(); paint(); } catch (e) {} }, 0);
})();
