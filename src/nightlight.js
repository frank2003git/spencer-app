/* ============================================================================================================
   nightlight.js (v0.5.2, firmware 0.5.3) – the hedgehog as a nightlight / party light: continuous modes without sound.
   GLOW below is a line-by-line twin of firmware glow.cpp, so the previews here are what the LEDs do (checked against the
   firmware's own samples in the tests). Per mode: which lights join (cheeks · mushroom ring · base ring), brightness,
   speed, colour where it matters, and a sleep timer that fades out in its last minute. Command: glow <mode> <cmb> <%> <%> <rgb> <min>.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, LK = NET.LK, $ = s => document.querySelector(s);
const MODES = [   // name, group, default zones (1 cheeks, 2 mushroom, 4 base), default colour, label, blurb
  ["aurora", 0, 7, [60, 255, 160], "Aurora", "green and violet curtains"], ["ocean", 0, 7, [0, 120, 255], "Ocean", "swells running round"],
  ["sunset", 0, 7, [255, 90, 40], "Sunset", "gold, orange, pink, violet"], ["lava", 0, 6, [255, 60, 0], "Lava lamp", "two hot blobs wander"],
  ["fireflies", 0, 6, [190, 255, 40], "Fireflies", "moss with little lights"], ["candle", 0, 7, [255, 120, 30], "Candle", "a warm flicker"],
  ["galaxy", 0, 7, [140, 60, 255], "Galaxy", "deep violet, twinkling stars"], ["sakura", 0, 7, [255, 150, 190], "Sakura", "pink and white petals"],
  ["breathe", 0, 7, [255, 80, 140], "Breathe", "one colour, slow breaths"], ["rainbow", 0, 7, [255, 0, 0], "Slow rainbow", "colours turning slowly"],
  ["orbit", 1, 4, [0, 200, 255], "Orbit", "a comet circles the base"], ["tide", 1, 4, [0, 90, 255], "Tide", "fills and drains, 20 s"],
  ["clock", 1, 4, [255, 140, 40], "Clock", "hour warm, minute cool"], ["moon", 1, 4, [200, 210, 255], "Moon phase", "lit like tonight's moon"],
  ["chase", 2, 7, [255, 0, 0], "Chase", "a rainbow races"], ["strobe", 2, 6, [255, 255, 255], "Soft strobe", "4 flashes a second"],
  ["bounce", 2, 7, [255, 0, 120], "Bounce", "jumps between the lights"], ["confetti", 2, 7, [255, 0, 0], "Confetti", "coloured pops"],
  ["warm", 3, 6, [255, 147, 41], "Warm lamp", "cosy reading corner"], ["reading", 3, 6, [255, 225, 190], "Reading", "bright neutral white"],
  ["color", 3, 6, [255, 60, 140], "One colour", "pick any colour"], ["path", 3, 4, [255, 90, 10], "Path light", "a dim amber floor glow"],
  ["lavender", 0, 7, [180, 120, 255], "Lavender", "lilac drifts, slow breaths"], ["amethyst", 0, 7, [130, 40, 230], "Amethyst", "violet with crystal glints"],   // 0.5.3 purple
];
const GROUPS = ["Calm", "Ring", "Party", "Lamp"], COLOURED = new Set(["breathe", "orbit", "tide", "clock", "moon", "color", "candle", "fireflies"]);
const TIMERS = [[0, "all night"], [15, "15 min"], [30, "30 min"], [60, "1 h"], [120, "2 h"]];
const SWATCH = ["ff3c3c", "ff8c1a", "ffd21a", "5cff5c", "1ad2ff", "3c64ff", "a03cff", "ff50b4", "ffe6c8"];   // v0.5.6 quick colours

/* ---------- the firmware's maths, in JS ---------- */
const fr = x => x - Math.floor(x), c01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const hsv = (h, s, v) => { h = fr(h) * 6; const k = Math.floor(h), f = h - k, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  const [r, g, b] = [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][k > 5 ? 5 : k]; return [r * 255, g * 255, b * 255]; };
const mix = (a, b, k) => { k = c01(k); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const hash = a => { a >>>= 0; a ^= a >>> 16; a = Math.imul(a, 0x7feb352d) >>> 0; a ^= a >>> 15; a = Math.imul(a, 0x846ca68b) >>> 0; a ^= a >>> 16; return (a & 0xffff) / 65535; };
const u32 = x => (Math.floor(x) >>> 0);
const noise = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(Math.imul(i, 7919) + seed) * (1 - u) + hash(Math.imul(i + 1, 7919) + seed) * u; };
const ringDist = (a, b) => { const d = Math.abs(fr(a - b)); return d > 0.5 ? 1 - d : d; };
const CLOCK = {h: 0, m: 0, lit: 0.5, wax: true};
function moonNow() { const days = Math.floor(Date.now() / 86400000), age = ((days - 10962 + 0.5) % 29.530589 + 29.530589) % 29.530589; return {lit: 0.5 - 0.5 * Math.cos(2 * Math.PI * age / 29.530589), wax: age < 14.77}; }
function pixel(st, zone, i, n, T) {   // st: {mode index, zones, bright, speed, col, mins}; T: seconds since start
  if (!(st.zones & (1 << zone))) return null;
  const t = T * st.speed / 100, pos = i / n, id = zone * 64 + i, C = st.col;
  let c = [0, 0, 0];
  switch (st.mode) {
    case 0: { const s = noise(t * 0.18 + pos * 2.3 + zone * 1.7, 11), v = noise(t * 0.27 + pos * 3.1, 23); c = sc(hsv(0.36 + 0.42 * s, 0.85, 1), 0.18 + 0.82 * v * v); break; }
    case 1: { const w = 0.5 + 0.5 * Math.sin(2 * Math.PI * (pos - t * 0.11) + zone * 1.3), crest = Math.pow(w, 6); c = mix(mix([0, 18, 90], [0, 160, 200], w), [170, 240, 255], crest * 0.6); break; }
    case 2: { const d = 0.5 + 0.5 * Math.sin(t * 0.25 + pos * 6.283);
      const a = zone === 2 ? [255, 70, 10] : zone === 1 ? [230, 40, 120] : [255, 150, 30], b = zone === 2 ? [220, 30, 60] : zone === 1 ? [110, 30, 180] : [255, 90, 40]; c = mix(a, b, d); break; }
    case 3: { const b1 = fr(t * 0.045), b2 = fr(0.5 - t * 0.031 + 0.2 * Math.sin(t * 0.13));
      let h = Math.exp(-Math.pow(ringDist(pos, b1) * 7, 2)) + Math.exp(-Math.pow(ringDist(pos, b2) * 6, 2)); if (zone === 0) h = 0.5 + 0.5 * Math.sin(t * 0.6 + i * 2);
      c = mix([60, 4, 0], mix([255, 60, 0], [255, 170, 30], c01(h - 0.6)), c01(h)); break; }
    case 4: { const per = 2.6 + 2 * hash(id), ph = fr(t / per + hash(id * 3)), on = hash(Math.imul(u32(t / per), 131) + id) < 0.28; const e = on ? Math.pow(Math.sin(Math.PI * c01(ph * 2.5)), 2) : 0; c = mix([0, 14, 4], C, e); break; }
    case 5: { const f = 0.62 + 0.25 * noise(t * 6 + id * 1.3, 5) + 0.13 * noise(t * 17 + id, 9); c = sc(mix([255, 90, 10], C, 0.6), f); break; }
    case 6: { const bg = mix([20, 0, 60], [0, 20, 80], noise(t * 0.1 + pos * 2, 3)), tw = Math.pow(c01(Math.sin(t * (0.6 + hash(id)) + hash(id * 7) * 6.283)), 18); c = mix(bg, hash(id * 5) < 0.3 ? [255, 150, 220] : [255, 255, 255], tw); break; }
    case 7: { const v = noise(t * 0.2 + pos * 3 + zone, 17); c = mix([255, 80, 140], [255, 220, 230], v); break; }
    case 8: { const b = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 6); c = sc(C, 0.12 + 0.88 * b * b); break; }
    case 9: c = hsv(t * 0.02 + pos * 0.35 + zone * 0.12, 1, 1); break;
    case 10: { const head = fr(t / 6), back = fr(head - pos), e = back < 0.02 ? 1 : Math.pow(1 - c01(back / 0.45), 2.5); c = sc(C, 0.03 + 0.97 * e); break; }
    case 11: { const lvl = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 20), k = c01((lvl * 1.15 - pos) * 6 + 0.5); c = mix([0, 6, 20], mix(C, [170, 230, 255], c01((lvl * 1.15 - pos) * 3) * 0.3), k); break; }
    case 12: { const hp = fr(((CLOCK.h % 12) + CLOCK.m / 60) / 12), mp = CLOCK.m / 60, eh = c01(1 - ringDist(pos, hp) * n), em = c01(1 - ringDist(pos, mp) * n);
      c = [Math.min(255, 6 + C[0] * eh + 40 * em), Math.min(255, 4 + C[1] * eh + 120 * em), Math.min(255, 6 + C[2] * eh + 255 * em)]; break; }
    case 13: { const lit = CLOCK.lit * n, k = CLOCK.wax ? i : n - 1 - i; c = sc(C, k < lit - 1 ? 1 : k < lit ? 0.15 + 0.85 * (lit - k) : 0.02); break; }
    case 14: { const u = fr(pos + zone * 0.33 - t * 2); c = sc(hsv(t * 0.3 + pos, 1, 1), Math.pow(1 - u, 3)); break; }
    case 15: { const k = fr(t * 4); c = sc(hsv(Math.floor(t) * 0.17, 0.6, 1), k < 0.25 ? 1 - k * 4 : 0); break; }
    case 16: { const beat = t * 2, b = Math.floor(beat), k = beat - b, e = Math.pow(1 - k, 2); c = b % 3 === zone ? sc(hsv(b * 0.13, 1, 1), e) : [0, 0, 0]; break; }
    case 17: { const slot = u32(t * 6), k = fr(t * 6), p = hash(Math.imul(slot, 977) + id) < 0.22 ? 1 - k : 0; c = sc(hsv(hash(Math.imul(slot, 31) + id), 0.9, 1), p); break; }
    case 18: case 19: case 20: c = C; break;
    case 21: c = sc(C, 0.22); break;
    case 22: { const d = noise(t * 0.12 + pos * 2.2 + zone * 1.3, 29), br = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 9); c = sc(mix([150, 90, 255], [220, 170, 255], d), 0.45 + 0.55 * br); break; }
    case 23: { const bg = mix([70, 0, 170], [170, 0, 150], noise(t * 0.15 + pos * 2.7, 31)), gl = Math.pow(c01(Math.sin(t * (0.5 + hash(id)) + hash(id * 11) * 6.283)), 24); c = mix(bg, [255, 200, 255], gl); break; }
  }
  let fade = 1; if (st.mins) fade = c01((st.mins * 60 - T) / 60);
  return sc(c, st.bright / 100 * fade);
}

/* ---------- the small preview on a card: cheeks, mushroom ring, base ring ---------- */
function drawStation(cv, st, T) {
  const c = cv.getContext("2d"), w = cv.width, h = cv.height; c.clearRect(0, 0, w, h);
  const dot = (x, y, r, col) => { if (!col) { c.fillStyle = "#ffffff14"; c.beginPath(); c.arc(x, y, r * 0.7, 0, 7); c.fill(); return; }
    const L = Math.max(col[0], col[1], col[2]) / 255, g = c.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, `rgba(${col.map(Math.round).join(",")},${0.35 + 0.65 * L})`); g.addColorStop(1, `rgba(${col.map(Math.round).join(",")},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill(); c.fillStyle = `rgb(${col.map(v => Math.round(Math.min(255, v * 1.2 + 25))).join(",")})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const cx = w * .5, by = h * 0.78, R = w * 0.3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; dot(cx + Math.sin(a) * R, by + Math.cos(a) * R * 0.3, 3.6, pixel(st, 2, i, 8, T)); }
  for (let i = 0; i < 8; i++) { const a = -Math.PI * 0.9 + i / 7 * Math.PI * 0.8; dot(cx + Math.cos(a) * R * 0.85, h * 0.44 + Math.sin(a) * h * 0.26, 3.6, pixel(st, 1, i, 8, T)); } for (let i = 0; i < 2; i++) dot(w * 0.1 + i * 13, h * 0.17, 3.4, pixel(st, 0, i, 2, T));
}

/* ---------- the settings of each light ---------- */
const hex = c => c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const unhex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
let t0 = performance.now();
function cfgFor(name) { const i = MODES.findIndex(m => m[0] === name), m = MODES[i], own = (LK.glowCfg || {})[name] || {};
  return {mode: i, name, zones: own.z ?? m[2], bright: own.b ?? (m[1] === 3 ? 80 : 55), speed: own.s ?? 100, col: own.c ? unhex(own.c) : m[3].slice(), mins: own.m ?? (LK.glowMins ?? 0)}; }
function saveCfg(st) { LK.glowCfg = Object.assign({}, LK.glowCfg, {[st.name]: {z: st.zones, b: st.bright, s: st.speed, c: hex(st.col), m: st.mins}}); LK.glowMins = st.mins; NET.saveLK(); }
/* ---------- the room (v0.9.8, polish 25): a dark bedroom in 3D, the station on the night table, glowing exactly as the real one does ----------
   Swipe = the next light, up and down = brightness, hold = ten seconds on the real one. All settings below. */
const K = window.SP3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function Room(box) {
  const T = K.T, st = K.stage(box, {fov: 34, near: .5, far: 60}), {scene, cam, u} = st, H = K.hex, m3 = K.mix3, PI = Math.PI, TAU = PI * 2; st.R.setClearColor(new T.Color("#0d0b16")); u.uFogR.value.set(50, 60); const V = (x, y, z) => new T.Vector3(x, y, z), L = [V(-1.02, 1.02, .15), V(.88, .5, .55), V(1.3, .55, .9)], C = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], shiny = {value: .25};
  const mat = (map = null, gloss = 0) => new T.ShaderMaterial({side: T.DoubleSide, uniforms: {uL: {value: L}, uC: {value: C}, uMap: {value: map}, uG: {value: gloss}}, vertexShader: "attribute vec3 col; varying vec3 vC, vN, vP; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = col; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `uniform vec3 uL[3], uC[3]; uniform sampler2D uMap; uniform float uG; varying vec3 vC, vN, vP; varying vec2 vU; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 a = vC${map ? " * texture2D(uMap, vU).rgb" : ""}, c = a * (vec3(.052, .055, .1) + vec3(.045, .06, .12) * max(dot(n, normalize(vec3(-.5, .7, .3))), 0.)), v = normalize(cameraPosition - vP); for (int i = 0; i < 3; i++) { vec3 d = uL[i] - vP; float r = length(d); vec3 l = d / r; float k = max(0., (dot(n, l) + .22) / 1.22) / (.32 + r * r * .5); c += a * uC[i] * k * 1.35; if (uG > 0.) c += uC[i] * pow(max(dot(reflect(-v, n), l), 0.), 22.) * uG / (.5 + r); } gl_FragColor = vec4(1. - exp(-c * 1.35), 1.); }`});
  const M = mat(), G = mat(null, .5), S = new T.SphereGeometry(1, 28, 20), bx = new T.BoxGeometry(1, 1, 1), cy = (a, b, h, n = 40) => new T.CylinderGeometry(a, b, h, n); { const b = K.build(T), P = (x, y, z, sx, sy, sz, c, ry = 0, rx = 0, rz = 0) => b.add(bx, [x, y, z, sx, sy, sz, ry, rx, rz], c); P(0, 3, -2.3, 16, 14, .1, "#8a7bb0"); for (let i = -9; i < 10; i++) P(i * .72, 3, -2.24, .22, 14, .02, "#9486ba"); /* shelf with books */ P(1.5, 3.05, -1.95, 1.7, .08, .55, "#8a5a34"); let x = .82; [["#b5523e", .15, .62], ["#3f6d8c", .12, .7], ["#e0b04a", .17, .55], ["#5d8a4f", .13, .66], ["#8a5fae", .14, .6]].forEach(([c, w, h], i) => { P(x + w / 2, 3.09 + h / 2, -1.95, w, h, .4, c, 0, 0, i === 4 ? -.16 : 0); x += w + .02; }); b.add(cy(.17, .13, .24, 16), [2.05, 3.22, -1.95], "#d0774a"); for (let i = 0; i < 12; i++) { const a = i * 2.4; b.add(S, [2.05 + Math.cos(a) * .12, 3.44 + (i % 4) * .06, -1.95 + Math.sin(a) * .1, .1, .05, .06, -a, 0, .6], "#6fa04a"); } scene.add(new T.Mesh(b.geo(), M)); }
  /* the window */ { const c = document.createElement("canvas"); c.width = 256; c.height = 320; const g = c.getContext("2d"), s = g.createLinearGradient(0, 0, 0, 320); s.addColorStop(0, "#0c1230"); s.addColorStop(1, "#2a3568"); g.fillStyle = s; g.fillRect(0, 0, 256, 320); const r = K.rng(6); for (let i = 0; i < 60; i++) { g.globalAlpha = .3 + r() * .7; g.fillStyle = "#fff"; g.beginPath(); g.arc(r() * 256, r() * 220, .6 + r() * 1.2, 0, TAU); g.fill(); } g.globalAlpha = 1; const m = moonNow(); g.fillStyle = "#2b3560"; g.beginPath(); g.arc(180, 80, 27, 0, TAU); g.fill(); g.fillStyle = "#fff2c8"; const k = (1 - 2 * m.lit) * 27, dir = m.wax ? 1 : -1; g.beginPath(); g.arc(180, 80, 27, -PI / 2, PI / 2, dir < 0); g.ellipse(180, 80, Math.abs(k), 27, 0, PI / 2, -PI / 2, dir > 0 ? k > 0 : k <= 0); g.fill(); g.fillStyle = "#141a38"; g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 262 + Math.sin(x / 40) * 14 + Math.sin(x / 13) * 4); g.lineTo(256, 320); g.fill(); g.fillStyle = "#ffd98a"; for (let i = 0; i < 12; i++) g.fillRect(20 + i * 19 + r() * 8, 280 + r() * 24, 3, 3); const t = new T.CanvasTexture(c), w = new T.Mesh(new T.PlaneGeometry(1.5, 1.88), new T.MeshBasicMaterial({map: t})); w.position.set(-1.15, 3.55, -2.2); scene.add(w); const b = K.build(T), P = (x, y, sx, sy, d = .12) => b.add(bx, [-1.15 + x, 3.55 + y, -2.16, sx, sy, d], "#e8e0f0"); P(0, .97, 1.7, .1); P(0, -.97, 1.86, .12, .34); P(-.79, 0, .1, 1.9); P(.79, 0, .1, 1.9); P(0, 0, .05, 1.9); P(0, .1, 1.5, .05); for (const q of [-1, 1]) for (let i = 0; i < 6; i++) b.add(cy(.075, .1, 2.45, 10), [-1.15 + q * (.86 + i * .085), 3.42, -2.02 + (i % 2) * .06], i % 2 ? "#b5628a" : "#c9779c"); b.add(cy(.035, .035, 2.7, 8), [-1.15, 4.68, -1.98, 1, 1, 1, 0, 0, PI / 2], "#d8b45a"); scene.add(new T.Mesh(b.geo(), M)); }
  /* the night table */ { const w = K.wood(T, "#b98450", 5), b = K.build(T); b.add(bx, [0, -.09, .1, 5.2, .18, 3.1], "#b07a4c"); scene.add(new T.Mesh(b.geo(), mat(w))); const d = K.build(T); d.add(bx, [0, -1.6, 1.35, 5, 2.9, .3], "#8a5a38"); for (const y of [-.72, -1.75]) { d.add(bx, [0, y, 1.52, 4.4, .86, .06], "#9a6640"); d.add(S, [0, y, 1.6, .11, .11, .09], "#e0b85a"); } d.add(cy(1.1, 1.14, .03), [-1.02, .015, .05], "#f0e6f4"); scene.add(new T.Mesh(d.geo(), M)); }
  /* the station: mushroom and base */ const capU = {value: new T.Vector3()}, capM = new T.ShaderMaterial({side: T.DoubleSide, uniforms: {uL: {value: L}, uC: {value: C}, uE: capU}, vertexShader: "attribute vec3 col; varying vec3 vC, vN, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = col; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "uniform vec3 uL[3], uC[3], uE; varying vec3 vC, vN, vP; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = vC * vec3(.07, .07, .12); for (int i = 1; i < 3; i++) { vec3 d = uL[i] - vP; float r = length(d); c += vC * uC[i] * max(0., dot(n, d / r)) / (.4 + r * r * .6); } float low = smoothstep(2., 1.15, vP.y); c += vC * uE * (.22 + .75 * low); gl_FragColor = vec4(1. - exp(-c * 1.3), 1.); }"}); { const b = K.build(T), X = -1.02; b.add(new T.SphereGeometry(1, 40, 18, 0, TAU, 0, PI / 2), [X, 1.16, .05, 1, .86, 1], (x, y) => m3(H("#a82018"), H("#e0372a"), y)); for (let i = 0; i < 13; i++) { const a = i * 2.4 + .5, p = i ? .36 + .98 * Math.sqrt(i / 13) : .08, s = .1 + (i * 7 % 5) * .02, n = V(Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)); b.add(S, new T.Matrix4().compose(V(X + n.x * .985, 1.16 + n.y * .845, .05 + n.z * .985), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize()), V(s, .025, s)), "#fff6ea"); } scene.add(new T.Mesh(b.geo(), capM)); const s = K.build(T); s.add(cy(.3, .38, 1.15), [X, .58, .05], (x, y, z) => m3(H("#e8dcc6"), H("#fffaf0"), .5 + .5 * Math.sin(Math.atan2(z, x) * 9))); s.add(S, [X, .09, .05, .5, .12, .5], "#efe4d0"); s.add(cy(.98, .4, .13), [X, 1.12, .05], "#f6ead2"); scene.add(new T.Mesh(s.geo(), M)); const q = K.build(T); q.add(cy(.98, 1.04, .15, 60), [.88, .075, .12], "#8d8d96"); q.add(new T.TorusGeometry(.86, .045, 10, 60), [.88, .15, .12, 1, 1, .8, 0, PI / 2], "#c9c9d2"); q.add(cy(.74, .74, .02, 50), [.88, .155, .12], "#6d6d78"); scene.add(new T.Mesh(q.geo(), G)); }
  /* Spencer, asleep on it */ const hog = K.hog3d(st, {low: K.q > 1, wear: Object.assign({}, SP.S.wear, {hat: "nightcap", face: ""})}); hog.size(1.12); hog.put(.86, .15, .1); hog.turn(-PI / 2 + .62); hog.face("closed"); const chk = [1, -1].map(s => { const o = new T.Object3D(); o.position.set(.45, .39, s * .29); hog.head.children[0].add(o); return o; });
  /* an alarm clock with the real time */ const cc = document.createElement("canvas"); cc.width = 160; cc.height = 72; const ct = new T.CanvasTexture(cc), clockM = new T.Mesh(new T.PlaneGeometry(.52, .234), new T.MeshBasicMaterial({map: ct})); clockM.position.set(-.03, .2, 1.085); clockM.rotation.x = -.12; scene.add(clockM); { const b = K.build(T); b.add(bx, [-.03, .18, .95, .62, .34, .26, 0, -.12], "#3a3350"); for (const q of [-.2, .2]) b.add(S, [-.03 + q, .02, 1, .05, .03, .08], "#2a2440"); scene.add(new T.Mesh(b.geo(), G)); } let ck = ""; const tell = () => { const d = new Date(), t = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; if (t === ck) return; ck = t; const g = cc.getContext("2d"); g.fillStyle = "#0d0f1c"; g.fillRect(0, 0, 160, 72); g.fillStyle = "#e0523c"; g.font = "600 50px Fredoka, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 80, 39); ct.needsUpdate = true; };
  /* the leds themselves */ const N = 18, P = new Float32Array(N * 3), CO = new Float32Array(N * 3), SZ = new Float32Array(N), pg = new T.BufferGeometry(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; P.set([-1.02 + Math.sin(a) * .7, 1.075, .05 + Math.cos(a) * .7], i * 3); const e = i / 8 * TAU; P.set([.88 + Math.sin(e) * .86, .2, .12 + Math.cos(e) * .69], (8 + i) * 3); } pg.setAttribute("position", new T.BufferAttribute(P, 3)); pg.setAttribute("col", new T.BufferAttribute(CO, 3)); pg.setAttribute("sz", new T.BufferAttribute(SZ, 1)); const pm = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uPx: {value: 1}}, vertexShader: "attribute vec3 col; attribute float sz; uniform float uPx; varying vec3 vC; void main(){ vC = col; vec4 m = viewMatrix * vec4(position, 1.); m.z += .12; gl_Position = projectionMatrix * m; gl_PointSize = sz * uPx / -m.z; }", fragmentShader: "varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float core = smoothstep(.2, .06, d), halo = pow(max(0., 1. - d), 2.6); gl_FragColor = vec4(vC * halo * .8 + mix(vC, vec3(1.), .65) * core * max(vC.r, max(vC.g, vC.b)), 1.); }"}), pts = new T.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts);
  let bar = 300, t = 0, on = 1, sway = 0; const cur = Array.from({length: 18}, () => [0, 0, 0]); const look = () => { const tv = Math.tan(cam.fov * PI / 360), f = Math.min(.62, bar / Math.max(300, st.h)), D = Math.max(2.32 / (tv * cam.aspect), 4.1 / (2 * tv * (1 - f))), HH = D * tv, y = -.42 + HH * (1 - 2 * f); cam.position.set(Math.sin(t * .17) * .12 + sway * .5, y + .75, 1 + D); cam.lookAt(sway * .16, y, 0); cam.updateMatrixWorld(); };
  return {st, hog, bar(v) { bar = v; }, sway(v) { sway = v; }, dispose() { hog.dispose(); st.dispose(); }, /** sel = the settings, T0 = seconds since the start of this light */ draw(dt, sel, T0, off) { t += dt; u.uT.value = t; on += ((off ? 0 : 1) - on) * Math.min(1, dt * 5); tell(); look(); const add = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], k0 = 1 - Math.exp(-dt * 24); for (let z = 0; z < 3; z++) { const n = z ? 8 : 2, o = z === 1 ? 0 : z === 2 ? 8 : 16; for (let i = 0; i < n; i++) { const p = pixel(sel, z, i, n, T0) || [0, 0, 0], q = cur[o + i]; for (let j = 0; j < 3; j++) { q[j] += (p[j] / 255 * on - q[j]) * k0; add[z][j] += q[j] / n; } CO.set(q.map(v => Math.pow(v, .7)), (o + i) * 3); SZ[o + i] = z === 0 ? .5 : .62; } } hog.g.updateMatrixWorld(true); chk.forEach((o, i) => { const w = new T.Vector3().setFromMatrixPosition(o.matrixWorld); P.set([w.x, w.y, w.z], (16 + i) * 3); if (!i) L[2].copy(w).add(new T.Vector3(.1, 0, .35)); }); for (const a of ["position", "col", "sz"]) pg.attributes[a].needsUpdate = true; pm.uniforms.uPx.value = st.h * st.R.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360)); C[0].set(...add[1].map(v => v * 1.9)); C[1].set(...add[2].map(v => v * 1.35)); C[2].set(...add[0].map(v => v * .5)); capU.value.set(...add[1].map(v => v * 1.5)); const a1 = add[1], a2 = add[2], a0 = add[0], lum = v => Math.max(...v), s1 = lum(a1), s2 = lum(a2) + lum(a0) * .4, tot = a1.map((v, j) => v * .55 + a2[j] + a0[j] * .3), mx = Math.max(.001, lum(tot)); u.uAmb.value.set(.075 + tot[0] * .2, .075 + tot[1] * .2, .12 + tot[2] * .2); u.uSun.value.set(.03, .04, .08); u.uLampC.value.set(tot[0] / mx, tot[1] / mx, tot[2] / mx); u.uLamp.value[0].set(-1.02, .9, .5, s1 * .8); u.uLamp.value[1].set(.9, .12, 1.15, s2 * 1.1); hog.step(dt, {breathe: 2.2, nod: -.12}); st.render(); }};
}
let R3 = null, rOff = null;
const ICX = {cheeks: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#e6c9a0"/><circle cx="8" cy="14" r="2.600" fill="#ff7f9a"/><circle cx="16" cy="14" r="2.600" fill="#ff7f9a"/><circle cx="9.500" cy="10" r="1.200" fill="#2a1a14"/><circle cx="14.500" cy="10" r="1.200" fill="#2a1a14"/></svg>`, cap: `<svg viewBox="0 0 24 24"><use href="#i-toad"/></svg>`, base: `<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="10" ry="6" fill="#8d8d96"/><ellipse cx="12" cy="12" rx="6.500" ry="3.500" fill="#5d5d68"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(12 + Math.cos(i * 1.047) * 8.3).toFixed(1)}" cy="${(12.600 + Math.sin(i * 1.047) * 4.800).toFixed(1)}" r="1.100" fill="#ffe08a"/>`).join("")}</svg>`};
function roomStart() {
  const root = $("#nr"), box = $("#nr-3d"); if (!root) return; const hogSt = (NET.hogStatus || {})[LK.dev] || {}, ok = (hogSt.v || "").localeCompare("0.5.3", undefined, {numeric: true}) >= 0; let sel = cfgFor(LK.glowLast || hogSt.gl || "aurora"), group = MODES[sel.mode][1], dead = false, more = false, tryT = null, back = ""; const m = moonNow(), d = new Date(); CLOCK.lit = m.lit; CLOCK.wax = m.wax; CLOCK.h = d.getHours(); CLOCK.m = d.getMinutes(); t0 = performance.now();
  $("#nr-p").innerHTML = `${!NET.connected ? `<div class="nl-note"><span style="flex:1">Not connected to the hedgehog yet. This is how it would look.</span><button id="nl-link">Connect</button></div>` : !ok ? `<div class="nl-note">${hogSt.v ? `The nightlight needs firmware 0.5.3 (the hedgehog runs ${SP.esc(hogSt.v)}).` : "The hedgehog is off or asleep. This is how it would look."}</div>` : ""}
    <div class="nl-groups">${GROUPS.map((g, i) => `<button data-grp="${i}" aria-pressed="${i === group}">${g}</button>`).join("")}</div><div class="nl-grid" id="nl-grid"></div>
    <div class="nl-go"><button id="nl-more" aria-expanded="false">Settings</button><button id="nl-off">Off</button><button id="nl-on">Light up</button></div>
    <div id="nl-set" hidden><div class="nl-box"><h3>Which lights</h3><div class="nl-zone" id="nl-zones">${[[1, "Cheeks", "cheeks"], [2, "Mushroom", "cap"], [4, "Base", "base"]].map(([b, t, e]) => `<button data-z="${b}">${ICX[e]}${t}</button>`).join("")}</div>
    <div class="nl-row"><label>Brightness <b id="nl-bv"></b><input type="range" id="nl-b" min="5" max="100" step="5"></label></div><div class="nl-row" id="nl-srow"><label>Speed <b id="nl-sv"></b><input type="range" id="nl-s" min="25" max="300" step="25"></label></div>
    <div id="nl-crow"><div class="nl-row"><label>Colour</label></div><div class="nl-sw" id="nl-sw">${SWATCH.map(h => `<button data-sw="${h}" style="background:#${h}" aria-label="colour ${h}"></button>`).join("")}<label title="Any colour"><input type="color" id="nl-c" aria-label="Pick any colour"></label></div></div></div>
    <div class="nl-box"><h3>Sleep timer</h3><div class="nl-chips" id="nl-t">${TIMERS.map(([v, t]) => `<button data-t="${v}">${t}</button>`).join("")}</div></div>
    <div class="nl-box"><h3>Lights out</h3><p>No light at all while he charges, with a timer. Or hold the mushroom on the home screen.</p><button id="nl-lo">Lights out</button></div></div>`;
  $("#nl-lo").onclick = () => { SP.closeGame(); setTimeout(() => window.SPENCER_LO && window.SPENCER_LO.open(), 60); }; { const lk = $("#nl-link"); if (lk) lk.onclick = () => { SP.closeGame(); setTimeout(() => SP.EXT.link && SP.EXT.link.open(), 60); }; }
  const minis = [], pan = $("#nr-p"), size = () => { if (R3) R3.bar(pan.offsetHeight + 4); };
  const grid = () => { $("#nl-grid").innerHTML = MODES.map((m, i) => m[1] !== group ? "" : `<button class="nl-card" data-m="${m[0]}" aria-pressed="${i === sel.mode}" style="--mc:rgb(${m[3].join(",")})"><canvas width="200" height="104"></canvas><b>${m[4]}</b></button>`).join(""); minis.length = 0; root.querySelectorAll(".nl-card").forEach(b => { minis.push([b.querySelector("canvas"), cfgFor(b.dataset.m)]); b.onclick = () => pick(b.dataset.m); }); see(); };
  const see = () => { const b = root.querySelector('.nl-card[aria-pressed="true"]'), g = $("#nl-grid"); if (b && g) g.scrollTo({left: b.offsetLeft - g.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth"}); };
  const controls = () => { root.querySelectorAll("[data-z]").forEach(b => b.setAttribute("aria-pressed", !!(sel.zones & +b.dataset.z))); $("#nl-b").value = sel.bright; $("#nl-bv").textContent = sel.bright + " %"; $("#nl-s").value = sel.speed; $("#nl-sv").textContent = sel.speed + " %"; $("#nl-srow").style.display = MODES[sel.mode][1] === 3 ? "none" : ""; $("#nl-crow").style.display = COLOURED.has(sel.name) ? "" : "none"; $("#nl-c").value = "#" + hex(sel.col); root.querySelectorAll("[data-sw]").forEach(b => b.setAttribute("aria-pressed", b.dataset.sw === hex(sel.col))); $("#nl-cn").textContent = MODES[sel.mode][4]; $("#nl-cb").textContent = MODES[sel.mode][5]; root.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.t === sel.mins)); root.querySelectorAll(".nl-card").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === sel.name)); root.querySelectorAll("[data-grp]").forEach(x => x.setAttribute("aria-pressed", +x.dataset.grp === group)); };
  let liveT = 0, wait = null; const now = () => ((NET.hogStatus || {})[LK.dev] || {}).gl || "", lit = () => !!now() || !!(wait && wait.gl);
  const nowLine = () => {   // live from the hedgehog's own status, not a guess
    const el = $("#nl-now"); if (!el) return; const g = now(); if (wait && g === wait.gl) wait = null; if (wait && performance.now() - wait.t > 6000) { wait = null; SP.toast("The hedgehog didn't answer. Is it awake and online? If it is, reload the app."); }
    const name = g ? (MODES.find(x => x[0] === g) || [, , , , g])[4] : ""; el.innerHTML = tryT ? `Trying it: ${Math.max(0, Math.ceil((tryT.end - performance.now()) / 1000))} s` : wait ? (wait.gl ? "Switching on…" : "Turning off…") : name ? `On: ${SP.esc(name)}` : NET.connected ? "Off" : ""; el.classList.toggle("on", !!name && !wait);
    const on = $("#nl-on"), off = $("#nl-off"), lt = wait ? !!wait.gl : !!g, same = lt && (wait ? wait.gl : g) === sel.name; on.textContent = !lt ? "Light up" : same ? "It's on" : "Switch to this"; on.disabled = lt && same; on.classList.toggle("main", !lt || !same); off.disabled = !lt; off.classList.toggle("main", lt && same); };
  const cmdFor = c => `glow ${c.name} ${(c.zones & 1 ? "c" : "") + (c.zones & 2 ? "m" : "") + (c.zones & 4 ? "b" : "")} ${c.bright} ${c.speed} ${hex(c.col)} ${c.mins}`;
  const push = force => { clearTimeout(liveT); liveT = setTimeout(() => { if (force || (lit() && !tryT)) send(); }, force ? 0 : 450); };
  const pick = name => { sel = cfgFor(name); group = MODES[sel.mode][1]; LK.glowLast = name; NET.saveLK(); if (!root.querySelector(`.nl-card[data-m="${name}"]`)) grid(); controls(); see(); t0 = performance.now(); if (lit()) push(); };
  const send = () => { if (!NET.connected) return SP.toast("Not connected: open Hedgehog link first."); if (!sel.zones) return SP.toast("Pick at least one light."); NET.cmd(LK.dev, cmdFor(sel)); saveCfg(sel); wait = {gl: sel.name, t: performance.now()}; SP.toast(`${MODES[sel.mode][4]} on the hedgehog${sel.mins ? `, off after ${TIMERS.find(x => x[0] === sel.mins)[1]}` : ""}`); };
  root.querySelectorAll("[data-grp]").forEach(b => { b.onclick = () => { group = +b.dataset.grp; grid(); controls(); }; }); root.querySelectorAll("[data-z]").forEach(b => { b.onclick = () => { sel.zones ^= +b.dataset.z; controls(); saveCfg(sel); push(); }; }); $("#nl-b").oninput = e => { sel.bright = +e.target.value; controls(); push(); }; $("#nl-s").oninput = e => { sel.speed = +e.target.value; controls(); push(); }; $("#nl-c").oninput = e => { sel.col = unhex(e.target.value.slice(1)); controls(); push(); }; root.querySelectorAll("[data-sw]").forEach(b => { b.onclick = () => { sel.col = unhex(b.dataset.sw); controls(); saveCfg(sel); push(); }; }); root.querySelectorAll("[data-t]").forEach(b => { b.onclick = () => { sel.mins = +b.dataset.t; controls(); push(); }; });
  $("#nl-more").onclick = e => { more = !more; $("#nl-set").hidden = !more; pan.classList.toggle("open", more); e.currentTarget.textContent = more ? "Close" : "Settings"; e.currentTarget.setAttribute("aria-expanded", more); more ? e.currentTarget.setAttribute("data-back", "") : e.currentTarget.removeAttribute("data-back"); size(); };
  $("#nl-on").onclick = () => { tryT = null; push(true); }; $("#nl-off").onclick = () => { if (!NET.connected) return SP.toast("Not connected."); tryT = null; NET.cmd(LK.dev, "glow off"); wait = {gl: "", t: performance.now()}; SP.toast("Nightlight off"); };
  /* hold: ten seconds on the real one, then back to what it did */ const endTry = () => { if (!tryT) return; clearTimeout(tryT.id); const b = tryT.back; tryT = null; if (NET.connected) NET.cmd(LK.dev, b || "glow off"); nowLine(); }; const tryIt = () => { if (!NET.connected) return SP.toast("Not connected: this is only the picture."); if (!ok) return SP.toast("The hedgehog is off or asleep."); if (!sel.zones) return SP.toast("Pick at least one light."); const g = now(), b = tryT ? tryT.back : g ? cmdFor(cfgFor(g)) : ""; if (tryT) clearTimeout(tryT.id); NET.cmd(LK.dev, cmdFor(Object.assign({}, sel, {mins: 0}))); tryT = {back: b, end: performance.now() + 10000, id: setTimeout(endTry, 10000)}; if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {} SP.toast("Ten seconds on the real one"); };
  const inp = $("#nr-in"); let p0 = null, hold = 0; const cap = $("#nr-tip"); inp.onpointerdown = e => { try { inp.setPointerCapture(e.pointerId); } catch (x) {} p0 = {x: e.clientX, y: e.clientY, b: sel.bright, k: ""}; clearTimeout(hold); hold = setTimeout(() => { if (p0 && !p0.k) { p0.k = "held"; tryIt(); } }, 620); }; inp.onpointermove = e => { if (!p0 || p0.k === "held") return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; if (!p0.k && Math.hypot(dx, dy) > 12) { p0.k = Math.abs(dx) > Math.abs(dy) ? "h" : "v"; clearTimeout(hold); } if (p0.k === "h" && R3) R3.sway(clamp(-dx / 160, -1, 1)); if (p0.k === "v") { const b = clamp(Math.round((p0.b - dy * .42) / 5) * 5, 5, 100); if (b !== sel.bright) { sel.bright = b; controls(); push(); } cap.textContent = `Brightness ${sel.bright} %`; cap.classList.add("on"); } }; inp.onpointerup = inp.onpointercancel = e => { clearTimeout(hold); if (!p0) return; const dx = e.clientX - p0.x; if (p0.k === "h" && Math.abs(dx) > 44 && e.type === "pointerup") { const n = (sel.mode + (dx < 0 ? 1 : -1) + MODES.length) % MODES.length, ord = MODES.map((q, i) => i).sort((a, b) => MODES[a][1] - MODES[b][1] || a - b), at = ord.indexOf(sel.mode); pick(MODES[ord[(at + (dx < 0 ? 1 : -1) + ord.length) % ord.length]][0]); SP.SND.pop(); } if (p0.k === "v") { saveCfg(sel); setTimeout(() => cap.classList.remove("on"), 700); } p0 = null; if (R3) R3.sway(0); };
  grid(); controls(); nowLine(); setTimeout(() => cap.classList.contains("on") || (cap.textContent = "Swipe: another light. Up or down: brightness. Hold: try it for real.", cap.classList.add("on"), setTimeout(() => cap.classList.remove("on"), 4200)), 500);
  const on = () => !dead && SP.G.on && root.isConnected; let last = performance.now(), lm = 0, W = null; const onR = () => { if (W) { W.st.size(); size(); } }; window.addEventListener("resize", onR); rOff = () => { if (dead) return; dead = true; endTry(); clearTimeout(liveT); clearTimeout(hold); window.removeEventListener("resize", onR); if (W) W.dispose(); R3 = W = null; };
  const loop = n => { if (!on()) return rOff(); const ms = n - last, dt = clamp(ms / 1000, 0, .06); last = n; if (W) { W.st.pace(ms); W.draw(dt, Object.assign({}, sel, {mins: 0}), (n - t0) / 1000, false); } if (n - lm > 110) { lm = n; nowLine(); for (const [cv, st] of minis) drawStation(cv, Object.assign({}, st, {mins: 0, bright: Math.max(60, st.bright)}), n / 1000); } SP.G.loop = requestAnimationFrame(loop); }; SP.G.loop = requestAnimationFrame(loop);
  K.load().then(() => { if (!on()) return; W = R3 = Room(box); size(); }).catch(e => console.error(e)); SP.EXT.night.peek = () => ({sel, group, tryT, wait, more, W: R3}); SP.EXT.night.ctl = {pick, tryIt, endTry};
}
const roomCss = document.createElement("style"); roomCss.textContent = `.nr{position:absolute;inset:0;background:#0d0b16;overflow:hidden;color:#f3eefb}.nr>*{position:absolute}#nr-3d,#nr-in{inset:0;touch-action:none}#nr-3d canvas{border-radius:0!important}.nl-cap{left:18px;top:14px;right:140px;pointer-events:none;text-shadow:0 1px 8px #000c}.nl-cap b{display:block;font:600 25px/1.15 Fredoka,sans-serif}.nl-cap small{font-size:14.5px;opacity:.85}.nl-state{right:14px;top:16px;font-size:13.5px;padding:6px 12px;border-radius:99px;background:#ffffff1c}.nl-state:empty{display:none}.nl-state.on::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#7ee07e;margin-right:7px}#nr-tip{left:50%;bottom:0;transform:translate(-50%,0);opacity:0;transition:opacity .3s;background:#000a;padding:9px 15px;border-radius:16px;font-size:14.5px;line-height:1.35;text-align:center;pointer-events:none;width:max-content;max-width:86%;box-sizing:border-box;top:86px;bottom:auto}#nr-tip.on{opacity:1}#nr-p{left:0;right:0;bottom:0;max-height:66%;overflow-y:auto;touch-action:pan-y;background:#1a1628ee;border-radius:26px 26px 0 0;padding:12px 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box}
.nl-note{display:flex;gap:10px;align-items:center;background:#ffffff14;border-radius:15px;padding:9px 12px;font-size:14px;margin:0 0 10px}.nl-note button{min-height:44px;font-size:14px;flex:none;background:#f3eefb;color:#241d38;padding:0 14px}.nl-groups{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:3px;border-radius:15px;background:#ffffff12;margin:0 0 10px}.nl-groups button{min-height:44px;border-radius:12px;background:none;font:600 14.5px Fredoka,sans-serif;color:#f3eefb}.nl-groups button[aria-pressed=true]{background:#f3eefb;color:#241d38}
.nl-grid{display:flex;gap:8px;overflow-x:auto;touch-action:pan-x;padding:3px;margin:0 -3px;scrollbar-width:none}.nl-grid::-webkit-scrollbar{display:none}.nl-card{flex:0 0 104px;display:flex;flex-direction:column;gap:5px;padding:5px 5px 8px;border-radius:17px;min-height:0;background:#ffffff10;color:#f3eefb;text-align:center}.nl-card canvas{width:100%;height:50px;border-radius:12px;background:#0f0c1a;display:block}.nl-card b{font:600 13.5px/1.1 Fredoka,sans-serif}.nl-card[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px var(--mc),0 0 14px color-mix(in srgb,var(--mc) 45%,transparent)}
.nl-go{display:flex;gap:8px;margin:12px 0 0}.nl-go button{flex:1;min-height:54px;font:600 16px Fredoka,sans-serif;border-radius:18px;background:#ffffff1a;color:#f3eefb;padding:0 8px}.nl-go #nl-on{flex:1.6}.nl-go button.main{background:var(--red);color:#fff}.nl-go button:disabled{opacity:.5}.nl-box{background:#ffffff0f;border-radius:18px;padding:12px 12px 8px;margin-top:12px}.nl-box h3{margin:0 0 8px;font:600 16px Fredoka,sans-serif}.nl-box p{margin:0 0 10px;font-size:14px;opacity:.85}#nl-lo{width:100%;min-height:50px;border-radius:16px;background:#2c3763;color:#f3eefb;font:600 16px Fredoka,sans-serif}.nl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}.nl-chips button{min-height:44px;border-radius:20px;padding:0 14px;font-size:14.5px;background:#ffffff14;color:#f3eefb}.nl-chips button[aria-pressed=true]{background:#f3eefb;color:#241d38}.nl-zone{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}.nl-zone button{min-height:70px;border-radius:15px;background:#ffffff14;color:#f3eefb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:14px}.nl-zone svg{width:28px;height:28px;filter:grayscale(1);opacity:.45}.nl-zone button[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px #f3eefb}.nl-zone button[aria-pressed=true] svg{filter:none;opacity:1}.nl-row{display:flex;gap:10px;align-items:center;margin:2px 0}.nl-row label{flex:1;font-size:15px;color:#f3eefb}#game.nrd{--bg:#0d0b16;--ink:#f3eefb;--btn:#241f36;--panel:#1a1628;--soft:#b9b0cf;background:#0d0b16;color:#f3eefb}.nl-row label b{float:right;font-weight:600}.nl-row input[type=range]{width:100%;height:44px;accent-color:#f3eefb}.nl-sw{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;margin:4px 0 10px}.nl-sw button{width:100%;height:auto;aspect-ratio:1;min-height:0;padding:0;border-radius:50%}.nl-sw button[aria-pressed=true]{box-shadow:0 0 0 2px #1a1628,0 0 0 4px #f3eefb}.nl-sw label{width:100%;aspect-ratio:1;border-radius:50%;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative;overflow:hidden}.nl-sw input{position:absolute;inset:0;opacity:0;width:100%;height:100%;border:0;padding:0}`; document.head.appendChild(roomCss);
const sheet = () => { if (SP.sheet.classList.contains("on")) SP.closeSheet(); SP.startGame("night"); };
/* ---------- v0.5.4 home screen: while a nightlight runs, the mushroom glows there like the real one (rings only while
   Spencer sits on it, as in the room), and a small "Nightlight on · Turn off" button near the mushroom reminds you – also
   when the hedgehog is off the station and nothing is lit. Colours from the same twin of the firmware, with the mode's
   saved settings and the zones the hedgehog reports. ---------- */
// v0.5.5: the cap LEDs sit in the middle of the cream gill band (between its two curves, y = 160 + 24·t·(1−t)), evenly along
// the arc; the base LEDs around the stone's rim. Lit LEDs = a soft glow + a small bright core that whitens as it gets
// brighter; LEDs that are (nearly) dark show nothing, as under the real diffusers.
const CAP = Array.from({length: 8}, (_, i) => { const t = 0.07 + 0.86 * i / 7; return [12 + 124 * t, 160 + 24 * t * (1 - t)]; });
const BASE = Array.from({length: 8}, (_, i) => { const a = i / 8 * Math.PI * 2; return [222 + Math.sin(a) * 78, 238 + Math.cos(a) * 14]; });
let homeOff = 0, homeT0 = performance.now();
const lum = c => c ? Math.max(c[0], c[1], c[2]) / 255 : 0;
const tint = (c, w) => `rgb(${c.map(v => Math.round(v + (255 - v) * w)).join(",")})`;
const full = c => { const m = Math.max(1, ...c); return c.map(v => Math.min(255, v * 255 / m)); };   // the hue at full strength
function led(x, y, c, r) {   // one LED as it looks through a diffuser
  const L = lum(c); if (L < 0.035) return "";
  const k = Math.min(1, Math.pow(L, 0.6)), h = full(c), X = x.toFixed(1), Y = y.toFixed(1);
  return `<circle cx="${X}" cy="${Y}" r="${(r * (1.6 + 1.4 * k)).toFixed(1)}" fill="${tint(h, 0.1)}" opacity="${(0.55 * k).toFixed(2)}" filter="url(#f-nl)"/>` +
    `<circle cx="${X}" cy="${Y}" r="${(r * (0.55 + 0.35 * k)).toFixed(1)}" fill="${tint(h, 0.25 + 0.6 * k)}" opacity="${(0.35 + 0.65 * k).toFixed(2)}"/>`;
}
function homeTick() {
  const cap = document.getElementById("nl-cap"), base = document.getElementById("nl-base"), pill = document.getElementById("nl-pill"), chk = document.getElementById("nl-cheek");
  if (!cap || !base || !pill || document.hidden) return;
  const clear = () => { cap.innerHTML = base.innerHTML = ""; if (chk) chk.innerHTML = ""; };
  if (!document.getElementById("f-nl")) { const svg = cap.ownerSVGElement, d = svg && svg.querySelector("defs"); if (d) d.insertAdjacentHTML("beforeend", '<filter id="f-nl" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.6"/></filter>'); }
  const st = (NET.hogStatus || {})[LK.dev] || {}, gl = st.on !== 0 && MODES.some(m => m[0] === st.gl) ? st.gl : "";
  if (!gl) { if (cap.firstChild || pill.firstChild || (chk && chk.firstChild)) { clear(); pill.innerHTML = ""; } homeOff = 0; return; }
  if (!pill.firstChild || pill.dataset.gl !== gl + homeOff) {
    const name = (MODES.find(m => m[0] === gl) || [, , , , gl])[4]; pill.dataset.gl = gl + homeOff;
    pill.innerHTML = `<g transform="translate(8 24)" style="cursor:pointer"><rect width="132" height="30" rx="15" fill="#1d1712" opacity=".78"/>
      <g id="nl-pill-open"><rect width="76" height="30" rx="15" fill="transparent"/><circle cx="15" cy="15" r="5.5" fill="#ffe7a8"/><circle cx="17.5" cy="13" r="4.6" fill="#1d1712" opacity=".78"/>
      <text x="25" y="12.5" font-size="7.5" fill="#d9cfbf" font-family="Nunito,system-ui">Nightlight on</text><text x="25" y="22.5" font-size="9" font-weight="700" fill="#fff" font-family="Nunito,system-ui">${SP.esc(name.length > 10 ? name.slice(0, 9) + "…" : name)}</text></g>
      <g id="nl-pill-off"><rect x="78" y="3" width="51" height="24" rx="12" fill="${homeOff ? "#6b625b" : "#c8201a"}"/><text x="103.5" y="18" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff" font-family="Nunito,system-ui">${homeOff ? "…" : "Turn off"}</text></g></g>`;
    pill.querySelector("#nl-pill-open").onclick = e => { e.stopPropagation(); sheet(); };
    pill.querySelector("#nl-pill-off").onclick = e => { e.stopPropagation(); if (!NET.connected) return SP.toast("Not connected."); NET.cmd(LK.dev, "glow off"); homeOff = performance.now(); SP.toast("Nightlight off"); };
  }
  if (homeOff && performance.now() - homeOff > 6000) { homeOff = 0; SP.toast("The hedgehog didn't answer. Is it awake and online?"); }
  const cfg = Object.assign(cfgFor(gl), {mins: 0}); if (st.gz != null) cfg.zones = +st.gz;   // the zones the hedgehog really uses
  const T = (performance.now() - homeT0) / 1000, m = moonNow(); CLOCK.lit = m.lit; CLOCK.wax = m.wax; const d = new Date(); CLOCK.h = d.getHours(); CLOCK.m = d.getMinutes();
  // cheeks: they're in the hedgehog, so they glow on or off the station. Spencer shows his right side = the 2nd cheek LED.
  if (chk) { const c = pixel(cfg, 0, 1, 2, T); chk.innerHTML = c && lum(c) >= 0.035 ? (() => { const k = Math.min(1, Math.pow(lum(c), 0.6)), h = full(c);
    return `<ellipse cx="52" cy="-33" rx="${(13 + 5 * k).toFixed(1)}" ry="${(9 + 3 * k).toFixed(1)}" fill="${tint(h, 0.1)}" opacity="${(0.6 * k).toFixed(2)}" filter="url(#f-nl)"/>` +
      `<ellipse cx="52" cy="-33" rx="7.5" ry="5" fill="${tint(h, 0.2 + 0.55 * k)}" opacity="${(0.3 + 0.6 * k).toFixed(2)}" filter="url(#f-blush)"/>`; })() : ""; }
  if (!st.dock) { if (cap.firstChild || base.firstChild) cap.innerHTML = base.innerHTML = ""; return; }   // off the station the rings are dark, like the real ones
  const draw = (g, pts, zone, r, halo) => {
    const cols = pts.map((_, i) => pixel(cfg, zone, i, pts.length, T));
    if (!cols.some(c => lum(c) >= 0.035)) { g.innerHTML = ""; return; }
    const sum = [0, 1, 2].map(k => cols.reduce((s, c) => s + (c ? c[k] : 0), 0)), L = Math.min(1, Math.max(...sum) / 255 / 3);
    g.innerHTML = (L > 0.02 ? halo(tint(full(sum), 0.15), Math.pow(L, 0.7)) : "") + pts.map(([x, y], i) => led(x, y, cols[i], r)).join("");
  };
  draw(cap, CAP, 1, 2.6, (c, o) => `<ellipse cx="74" cy="182" rx="68" ry="22" fill="${c}" opacity="${(o * 0.45).toFixed(2)}" style="filter:blur(10px)"/>`);
  draw(base, BASE, 2, 2.8, (c, o) => `<ellipse cx="222" cy="242" rx="100" ry="24" fill="${c}" opacity="${(o * 0.5).toFixed(2)}" style="filter:blur(10px)"/>`);
}
setInterval(homeTick, 100);

window.SPENCER_GLOW = {MODES, pixel, CLOCK, open: sheet};
SP.EXT.night = {open: sheet, title: "Nightlight", noIntro: true, noBest: () => true, html: `<div class="nr" id="nr"><div id="nr-3d"></div><div id="nr-in"></div><div class="nl-cap"><b id="nl-cn"></b><small id="nl-cb"></small></div><div class="nl-state" id="nl-now"></div><div id="nr-tip"></div><div id="nr-p"></div></div>`, start: () => { const p = $("#g-pill"); if (p) p.style.visibility = "hidden"; $("#game").classList.add("nrd"); roomStart(); }, stop: () => { rOff && rOff(); const p = $("#g-pill"); if (p) p.style.visibility = ""; $("#game").classList.remove("nrd"); }, reward: () => 0};

/* ---------- v0.6.6 lights out (firmware 0.5.11, hogset dk) ----------
   Owner: "charge him overnight without any light: holding the mushroom gives you that option, with a timer (until you
   turn them on again, 12 h, 8 h, 4 h, 1 h, 15 min)". Hold the mushroom on the home screen (or the moon in the nightlight
   menu): every light on the hedgehog fades out, the mushroom, the base and his cheeks; boops still buzz and still count.
   The hedgehog keeps the time itself, so the lights come back on time with the phone closed. dk = 0 off, 1 until switched
   on, else the unix time. Firmware before 0.5.11: only "until I turn them on", through the Lights switch. */
const LO = [[15, "15 min"], [60, "1 hour"], [240, "4 hours"], [480, "8 hours"], [720, "12 hours"]];
const myHog = () => (NET.hogStatus || {})[NET.myHog] || {};
const loFw = () => { const v = myHog().v; return !!v && v.localeCompare("0.5.11", undefined, {numeric: true}) >= 0; };
function loNow() {
  const h = SP.hogSet ? SP.hogSet() : {}, dk = +(h.dk || 0), now = Date.now() / 1000;
  if (h.lo1 && h.l === 0) return {on: 1, forever: 1};
  return dk === 1 ? {on: 1, forever: 1} : dk > now ? {on: 1, until: dk} : {on: 0};
}
const hhmm = sec => new Date(sec * 1000).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
const left = sec => { const m = Math.max(1, Math.round((sec - Date.now() / 1000) / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };
function morning() {   // the end of quiet hours (her hedgehog's setting, 08:00 by default), the next one to come
  const h = SP.hogSet ? SP.hogSet() : {}, st = myHog(), qt = +(h.qt ?? st.qt ?? 8), d = new Date(); d.setHours(qt, 0, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); return Math.round(d.getTime() / 1000);
}
function setLO(until) {
  const h = SP.hogSet(); 
  if (!loFw() && until) { h.l = 0; h.lo1 = 1; }                         // old firmware: the Lights switch
  else if (h.lo1) { h.l = 1; delete h.lo1; }
  h.dk = until; SP.sendHogSet(h); paint();
}
function loSheet() {
  const s = loNow(), linked = NET.me && NET.myHog, fw = loFw(), m = morning();
  const opts = [...LO.map(([min, t]) => [Math.round(Date.now() / 1000 + min * 60), t, true]), [m, `Until ${hhmm(m)}`, true]];
  SP.openSheet(SP.head("Lights out", "For charging at night without any light.") + `
    <style>.lo-now{display:flex;gap:12px;align-items:center;background:var(--btn);border-radius:18px;padding:12px 14px;margin:4px 0 12px}
    .lo-now .lo-moon{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#1b2440;font-size:24px}.lo-now b{display:block;font-size:16px}.lo-now small{color:var(--soft);font-size:13px}
    .lo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.lo-grid button{min-height:52px;border-radius:16px;font-weight:600;font-size:15px}
    .lo-grid button:disabled{opacity:.4}.lo-wide{grid-column:1/-1;background:#1b2440!important;color:#f1ecdd!important}
    .lo-on{width:100%;min-height:52px;border-radius:16px;font-weight:600;margin-top:10px;background:#f2c94c!important;color:#1b2418!important}
    .lo-note{font-size:13px;color:var(--soft);margin-top:12px!important}</style>
    ${!linked ? `<p>Link your hedgehog first (settings → your hedgehog).</p>` : `
    <div class="lo-now"><div class="lo-moon">${SP.em(s.on ? "moon" : "bulb")}</div><div><b>${s.on ? (s.forever ? "Lights out until you turn them on" : `Lights out until ${hhmm(s.until)}`) : "His lights are on"}</b>
      <small>${s.on ? (s.forever ? "Hold the mushroom again to switch them back on." : `back on in ${left(s.until)}, by himself`) : "Pick how long it stays dark. They fade out softly."}</small></div></div>
    ${s.on ? `<button class="lo-on" data-lo="0">${SP.em("bulb")} Lights on now</button><h3>Or change it</h3>` : ""}
    <div class="lo-grid">${opts.map(([u, t]) => `<button data-lo="${u}" ${fw ? "" : "disabled"}>${t}</button>`).join("")}
      <button class="lo-wide" data-lo="1">${SP.em("moon")} Until I turn them on</button></div>
    <p class="lo-note">The mushroom, the base and his cheeks all go dark. Boops still buzz and still count, and the update and Wi-Fi lights still show.${fw ? "" : " The timers need firmware 0.5.11 on your hedgehog; until then it stays dark until you turn the lights back on."}</p>`}`);
  document.querySelectorAll("[data-lo]").forEach(b => b.onclick = () => {
    const u = +b.dataset.lo; setLO(u); SP.closeSheet();
    SP.toast(!u ? "Lights back on." : u === 1 ? "Lights out until you turn them on." : `Lights out until ${hhmm(u)}.`);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  });
}
function paint() {   // a little moon on the station at home while it's dark
  const svg = document.getElementById("world"), sh = document.getElementById("shroom"); if (!svg || !sh) return;
  let g = document.getElementById("lo-badge"); const s = loNow();
  if (!s.on) { if (g) g.remove(); return; }
  if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "lo-badge"; g.style.cursor = "pointer";
    g.innerHTML = `<circle cx="128" cy="100" r="13" fill="#1b2440" stroke="#f1ecdd" stroke-width="2"/><path d="M131 92a8.5 8.5 0 1 0 4.5 13.5a7 7 0 0 1-4.5-13.5z" fill="#ffe9a0"/>`;
    sh.parentNode.insertBefore(g, sh.nextSibling); g.addEventListener("click", e => { e.stopPropagation(); loSheet(); }); }
}
{ // hold the mushroom (about half a second) for lights out
  const sc = document.getElementById("scene"); let t = 0, x = 0, y = 0;
  if (sc) {
    sc.style.webkitTouchCallout = "none";
    /* v0.6.7 owner: "the long press only works the second try; the first just registers as a tap and it moves". The cap's
       boing (nature.js) stops the pointerdown from bubbling, so holding the red cap never started the timer (only the spots
       and the stem did). Listen in the capture phase, before the boing: a tap still boings, a hold opens the sheet. */
    const stop = () => { clearTimeout(t); t = 0; };
    sc.addEventListener("pointerdown", e => { if (!e.target.closest || !e.target.closest("#shroom")) return; x = e.clientX; y = e.clientY; clearTimeout(t);
      t = setTimeout(() => { t = 0; if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) {} loSheet(); }, 550); }, true);
    sc.addEventListener("pointermove", e => { if (t && Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); }, true);
    ["pointerup", "pointercancel"].forEach(k => sc.addEventListener(k, stop, true));
    sc.addEventListener("pointerleave", e => { if (e.target === sc) stop(); });   // the scene itself, not a spore or the cap under the finger
    sc.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("#shroom")) e.preventDefault(); });
  }
}
NET.on("hogStatus", () => paint()); NET.on("hogset", () => paint()); setInterval(paint, 30000);
window.SPENCER_LO = {open: loSheet, paint, now: loNow};
})();
