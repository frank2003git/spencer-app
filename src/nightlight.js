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

/* ---------- drawing the station: hedgehog cheeks, mushroom ring, base ring ---------- */
function drawStation(cv, st, T, small) {
  const c = cv.getContext("2d"), w = cv.width, h = cv.height; c.clearRect(0, 0, w, h);
  const dot = (x, y, r, col) => { if (!col) { c.fillStyle = "#ffffff14"; c.beginPath(); c.arc(x, y, r * 0.7, 0, 7); c.fill(); return; }
    const L = Math.max(col[0], col[1], col[2]) / 255, g = c.createRadialGradient(x, y, 0, x, y, r * (small ? 2.2 : 3));
    g.addColorStop(0, `rgba(${col.map(Math.round).join(",")},${0.35 + 0.65 * L})`); g.addColorStop(1, `rgba(${col.map(Math.round).join(",")},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * (small ? 2.2 : 3), 0, 7); c.fill();
    c.fillStyle = `rgb(${col.map(v => Math.round(Math.min(255, v * 1.2 + 25))).join(",")})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const cx = w * 0.62, by = h * 0.82, R = w * 0.27;
  if (!small) { c.fillStyle = "#2a2230"; c.beginPath(); c.ellipse(cx, by, R * 1.15, R * 0.34, 0, 0, 7); c.fill(); c.fillStyle = "#3a3040"; c.beginPath(); c.moveTo(cx - R * 0.95, h * 0.42); c.quadraticCurveTo(cx, h * 0.08, cx + R * 0.95, h * 0.42); c.closePath(); c.fill(); c.fillRect(cx - R * 0.16, h * 0.42, R * 0.32, by - h * 0.42); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; dot(cx + Math.sin(a) * R, by + Math.cos(a) * R * 0.3, small ? 3 : 6, pixel(st, 2, i, 8, T)); }   // base ring
  for (let i = 0; i < 8; i++) { const a = -Math.PI * 0.9 + i / 7 * Math.PI * 0.8; dot(cx + Math.cos(a) * R * 0.85, h * 0.42 + Math.sin(a) * h * 0.26, small ? 3 : 6, pixel(st, 1, i, 8, T)); }   // mushroom ring
  if (small) { for (let i = 0; i < 2; i++) dot(w * 0.12 + i * 12, h * 0.18, 3, pixel(st, 0, i, 2, T)); return; }
  // v0.5.4 a simple side-view Spencer (owner: the old blob was ugly): quill dome, face, nose, eye; the near cheek on the
  // face, the far cheek just peeking over the snout. Sized from the canvas height so it stays in proportion.
  const k = h / 200, hx = w * 0.15, hy = h * 0.88;
  dot(hx + 50 * k, hy - 22 * k, 4, pixel(st, 0, 1, 2, T));   // far cheek: behind the snout, its glow shows around it
  c.save(); c.translate(hx, hy); c.scale(k, k);
  c.fillStyle = "#00000055"; c.beginPath(); c.ellipse(4, 2, 58, 7, 0, 0, 7); c.fill();                       // shadow
  c.fillStyle = "#2c1f16"; for (const x of [-26, 18]) { c.beginPath(); c.ellipse(x, -2, 9, 5, 0, 0, 7); c.fill(); }   // feet
  c.beginPath();                                                                                           // quills: a spiky dome
  for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.02 + i / 22 * 0.86), r = i % 2 ? 50 : 41; c.lineTo(-6 + Math.cos(a) * r * 1.12, -6 + Math.sin(a) * r); }
  c.lineTo(30, -6); c.closePath();
  const q = c.createLinearGradient(0, -56, 0, 0); q.addColorStop(0, "#6b4c34"); q.addColorStop(1, "#3e2b1e"); c.fillStyle = q; c.fill();
  c.strokeStyle = "#8a6a4a55"; c.lineWidth = 1.4; for (let i = 1; i < 22; i += 2) { const a = Math.PI * (1.02 + i / 22 * 0.86); c.beginPath(); c.moveTo(-6 + Math.cos(a) * 18, -6 + Math.sin(a) * 16); c.lineTo(-6 + Math.cos(a) * 44, -6 + Math.sin(a) * 40); c.stroke(); }
  c.fillStyle = "#c9ad86"; c.beginPath(); c.ellipse(-2, -9, 40, 9, 0, 0, 7); c.fill();                      // belly
  c.beginPath(); c.moveTo(14, -40); c.quadraticCurveTo(40, -46, 52, -26); c.quadraticCurveTo(60, -21, 68, -17);   // face + snout
  c.quadraticCurveTo(72, -12, 66, -9); c.quadraticCurveTo(44, -4, 22, -8); c.quadraticCurveTo(8, -22, 14, -40); c.closePath();
  const f = c.createLinearGradient(14, -44, 60, -6); f.addColorStop(0, "#d9bf98"); f.addColorStop(1, "#b89a72"); c.fillStyle = f; c.fill();
  c.fillStyle = "#c9ad86"; c.beginPath(); c.arc(22, -40, 6.5, 0, 7); c.fill(); c.fillStyle = "#9a7a5a"; c.beginPath(); c.arc(22, -40, 3.2, 0, 7); c.fill();   // ear
  c.fillStyle = "#1d1712"; c.beginPath(); c.ellipse(40, -29, 3, 3.6, 0, 0, 7); c.fill(); c.beginPath(); c.arc(68, -13, 4.2, 0, 7); c.fill();   // eye, nose
  c.fillStyle = "#ffffff99"; c.beginPath(); c.arc(41, -30.5, 1, 0, 7); c.fill(); c.beginPath(); c.arc(66.8, -14.5, 1.3, 0, 7); c.fill();
  c.restore();
  dot(hx + 44 * k, hy - 17 * k, 5, pixel(st, 0, 0, 2, T));     // near cheek
}

/* ---------- the sheet ---------- */
const hex = c => c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const unhex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
let raf = 0, t0 = performance.now();
function cfgFor(name) { const i = MODES.findIndex(m => m[0] === name), m = MODES[i], own = (LK.glowCfg || {})[name] || {};
  return {mode: i, name, zones: own.z ?? m[2], bright: own.b ?? (m[1] === 3 ? 80 : 55), speed: own.s ?? 100, col: own.c ? unhex(own.c) : m[3].slice(), mins: own.m ?? (LK.glowMins ?? 0)}; }
function saveCfg(st) { LK.glowCfg = Object.assign({}, LK.glowCfg, {[st.name]: {z: st.zones, b: st.bright, s: st.speed, c: hex(st.col), m: st.mins}}); LK.glowMins = st.mins; NET.saveLK(); }
function sheet() {
  const hogSt = (NET.hogStatus || {})[LK.dev] || {}, ok = (hogSt.v || "").localeCompare("0.5.3", undefined, {numeric: true}) >= 0;
  let sel = cfgFor(LK.glowLast || (hogSt.gl) || "aurora"), group = MODES[sel.mode][1];
  const m = moonNow(); CLOCK.lit = m.lit; CLOCK.wax = m.wax; const d = new Date(); CLOCK.h = d.getHours(); CLOCK.m = d.getMinutes();
  SP.openSheet(SP.head("Nightlight", "Light without sound, for the room at night or a party.") + `
    <style>.nl-hero{position:relative;border-radius:22px;overflow:hidden;box-shadow:0 8px 24px #0003;margin-top:4px}
    .nl-big{width:100%;height:200px;display:block;background:radial-gradient(circle at 60% 40%,#2a2440,#120f1c)}
    .nl-cap{position:absolute;left:14px;top:11px;right:110px;color:#fff;text-shadow:0 1px 8px #000c;pointer-events:none}.nl-cap b{display:block;font-size:21px;font-weight:600}.nl-cap small{font-size:13px;opacity:.85}
    .nl-state{position:absolute;right:10px;top:10px;font-size:12.5px;padding:4px 10px;border-radius:99px;background:#0008;color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}.nl-state:empty{display:none}
    .nl-state.on::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#7ee07e;margin-right:6px;box-shadow:0 0 6px #7ee07e;vertical-align:1px}
    .nl-note{display:flex;gap:10px;align-items:center;background:color-mix(in srgb,var(--red) 10%,var(--panel));border-radius:14px;padding:10px 12px;font-size:14px;margin:0 0 10px}.nl-note button{min-height:36px;font-size:13px;flex:none}
    .nl-groups{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:3px;border-radius:14px;background:var(--btn);margin:12px 0 10px}.nl-groups button{min-height:36px;border-radius:11px;background:none;font-size:14px;font-weight:600}
    .nl-groups button[aria-pressed=true]{background:var(--panel);box-shadow:0 1px 4px #0002}
    .nl-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.nl-card{display:flex;flex-direction:column;align-items:stretch;gap:6px;text-align:left;padding:6px;border-radius:16px;min-height:0}
    .nl-card canvas{width:100%;height:58px;border-radius:11px;background:#15111f;display:block}.nl-card span{padding:0 4px 2px}.nl-card b{display:block;font-size:14px}.nl-card small{font-size:11.5px;opacity:.7;line-height:1.25;display:block}
    .nl-card[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px var(--mc),0 0 14px color-mix(in srgb,var(--mc) 45%,transparent)}
    .nl-box{background:var(--btn);border-radius:18px;padding:12px 12px 6px;margin-top:12px}.nl-box h3{margin:0 0 8px;font-size:15px;font-weight:600}
    .nl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.nl-chips button{min-height:38px;border-radius:20px;padding:0 13px;font-size:14px;background:var(--panel)}
    .nl-chips button[aria-pressed=true]{background:var(--ink);color:var(--panel)}
    .nl-zone{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}.nl-zone button{min-height:62px;border-radius:14px;background:var(--panel);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px}
    .nl-zone button span{font-size:22px;filter:grayscale(1);opacity:.5}.nl-zone button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--ink)}.nl-zone button[aria-pressed=true] span{filter:none;opacity:1}
    .nl-row{display:flex;gap:10px;align-items:center;margin:2px 0}.nl-row label{flex:1;font-size:14px}.nl-row label b{float:right;font-weight:600}
    .nl-row input[type=range]{width:100%;height:36px;accent-color:var(--ink)}
    .nl-sw{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;margin:4px 0 10px}.nl-sw button{width:100%;height:auto;aspect-ratio:1;min-height:0;padding:0;border-radius:50%;box-shadow:inset 0 0 0 2px #0002}.nl-sw button[aria-pressed=true]{box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--ink)}
    .nl-sw label{width:100%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative;overflow:hidden}.nl-sw input{position:absolute;inset:0;opacity:0;width:100%;height:100%;border:0;padding:0}
    .nl-go{position:sticky;bottom:-16px;display:flex;gap:8px;margin:12px -4px 0;padding:14px 4px 10px;background:linear-gradient(transparent,var(--panel) 28%)}.nl-go button{flex:1;min-height:52px;font-weight:600;border-radius:18px}</style>
    ${!NET.connected ? `<div class="nl-note"><span style="flex:1">Not connected to the hedgehog yet.</span><button id="nl-link">Hedgehog link</button></div>` : !ok ? `<div class="nl-note">The nightlight needs firmware 0.5.3 (the hedgehog runs ${SP.esc(hogSt.v || "?")}).</div>` : ""}
    <div class="nl-hero"><canvas class="nl-big" id="nl-big" width="640" height="320"></canvas><div class="nl-cap"><b id="nl-cn"></b><small id="nl-cb"></small></div><div class="nl-state" id="nl-now"></div></div>
    <div class="nl-groups">${GROUPS.map((g, i) => `<button data-grp="${i}" aria-pressed="${i === group}">${g}</button>`).join("")}</div>
    <div class="nl-grid" id="nl-grid"></div>
    <div class="nl-box"><h3>Which lights</h3>
    <div class="nl-zone" id="nl-zones">${[[1, "Cheeks", "😊"], [2, "Mushroom", "🍄"], [4, "Base ring", "⭕"]].map(([b, t, e]) => `<button data-z="${b}"><span>${e}</span>${t}</button>`).join("")}</div>
    <div class="nl-row"><label>Brightness <b id="nl-bv"></b><input type="range" id="nl-b" min="5" max="100" step="5"></label></div>
    <div class="nl-row" id="nl-srow"><label>Speed <b id="nl-sv"></b><input type="range" id="nl-s" min="25" max="300" step="25"></label></div>
    <div id="nl-crow"><div class="nl-row"><label>Colour</label></div><div class="nl-sw" id="nl-sw">${SWATCH.map(h => `<button data-sw="${h}" style="background:#${h}" aria-label="colour ${h}"></button>`).join("")}<label title="Any colour"><input type="color" id="nl-c" aria-label="Pick any colour"></label></div></div></div>
    <div class="nl-box"><h3>Sleep timer</h3><div class="nl-chips" id="nl-t">${TIMERS.map(([v, t]) => `<button data-t="${v}">${t}</button>`).join("")}</div></div>
    <div class="nl-box"><h3>Lights out</h3><p style="margin:0 0 8px;font-size:13.5px">No light at all while he charges, with a timer. Or hold the mushroom on the home screen.</p><button id="nl-lo" style="width:100%;min-height:46px;border-radius:14px;background:#1b2440;color:#f1ecdd;font-weight:600">🌙 Lights out…</button></div>
    <div class="nl-go"><button id="nl-on">Light up</button><button id="nl-off">Turn off</button></div>`);
  { const b = $("#nl-lo"); if (b) b.onclick = () => window.SPENCER_LO && window.SPENCER_LO.open(); }
  const lk = $("#nl-link"); if (lk) lk.onclick = () => { SP.closeSheet(); setTimeout(() => SP.EXT.link && SP.EXT.link.open(), 250); };
  const minis = [];
  const grid = () => {
    $("#nl-grid").innerHTML = MODES.map((m, i) => m[1] !== group ? "" : `<button class="nl-card" data-m="${m[0]}" aria-pressed="${i === sel.mode}" style="--mc:rgb(${m[3].join(",")})"><canvas width="240" height="116"></canvas><span><b>${m[4]}</b><small>${m[5]}</small></span></button>`).join("");
    minis.length = 0; document.querySelectorAll(".nl-card").forEach(b => { minis.push([b.querySelector("canvas"), cfgFor(b.dataset.m)]); b.onclick = () => pick(b.dataset.m); });
  };
  const controls = () => {
    document.querySelectorAll("[data-z]").forEach(b => b.setAttribute("aria-pressed", !!(sel.zones & +b.dataset.z)));
    $("#nl-b").value = sel.bright; $("#nl-bv").textContent = sel.bright + " %"; $("#nl-s").value = sel.speed; $("#nl-sv").textContent = sel.speed + " %";
    $("#nl-srow").style.display = MODES[sel.mode][1] === 3 ? "none" : ""; $("#nl-crow").style.display = COLOURED.has(sel.name) ? "" : "none"; $("#nl-c").value = "#" + hex(sel.col);
    document.querySelectorAll("[data-sw]").forEach(b => b.setAttribute("aria-pressed", b.dataset.sw === hex(sel.col)));
    $("#nl-cn").textContent = MODES[sel.mode][4]; $("#nl-cb").textContent = MODES[sel.mode][5];
    document.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.t === sel.mins));
    document.querySelectorAll(".nl-card").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === sel.name));
  };
  let liveT = 0, wait = null; const lit = () => !!((NET.hogStatus[LK.dev] || {}).gl) || !!(wait && wait.gl);
  const nowLine = () => {   // v0.5.4 (owner: picking sunset still said ocean until the screen was reopened): live from the status
    const el = $("#nl-now"); if (!el) return; const g = ((NET.hogStatus || {})[LK.dev] || {}).gl || "";
    if (wait && g === wait.gl) wait = null;
    if (wait && performance.now() - wait.t > 6000) { wait = null; SP.toast("The hedgehog didn't answer. Is it awake and online? If it is, reload the app."); }
    const name = g ? (MODES.find(x => x[0] === g) || [, , , , g])[4] : "";
    el.innerHTML = wait ? (wait.gl ? "Switching on…" : "Turning off…") : name ? `On: ${SP.esc(name)}` : (NET.connected ? "Off" : ""); el.classList.toggle("on", !!name && !wait);
    // v0.5.4 (owner: the buttons looked stuck – "Light up" always red, "Turn off" always grey): they show the state now
    const on = $("#nl-on"), off = $("#nl-off"), lt = wait ? !!wait.gl : !!g, same = lt && (wait ? wait.gl : g) === sel.name;
    const look = (b, main) => { b.style.background = main ? "var(--red)" : ""; b.style.color = main ? "#fff" : ""; };
    on.textContent = !lt ? "Light up" : same ? "On ✓" : `Switch to ${MODES[sel.mode][4]}`; look(on, !lt || !same); on.disabled = lt && same;
    off.textContent = lt ? "Turn off" : "Off"; look(off, lt && same); off.disabled = !lt;
  };
  const push = (force) => { clearTimeout(liveT); liveT = setTimeout(() => { if (force || lit()) send(); }, force ? 0 : 450); };
  const pick = name => { sel = cfgFor(name); LK.glowLast = name; NET.saveLK(); controls(); t0 = performance.now(); if (lit()) push(); };
  const send = () => {
    if (!NET.connected) return SP.toast("Not connected: open Hedgehog link first.");
    const z = (sel.zones & 1 ? "c" : "") + (sel.zones & 2 ? "m" : "") + (sel.zones & 4 ? "b" : "");
    if (!z) return SP.toast("Pick at least one light.");
    NET.cmd(LK.dev, `glow ${sel.name} ${z} ${sel.bright} ${sel.speed} ${hex(sel.col)} ${sel.mins}`); saveCfg(sel);
    wait = {gl: sel.name, t: performance.now()};   // v0.5.4: the line above follows the hedgehog's own status, not a guess
    SP.toast(`${MODES[sel.mode][4]} on the hedgehog${sel.mins ? `, off after ${TIMERS.find(x => x[0] === sel.mins)[1]}` : ""}`);
  };
  document.querySelectorAll("[data-grp]").forEach(b => b.onclick = () => { group = +b.dataset.grp; document.querySelectorAll("[data-grp]").forEach(x => x.setAttribute("aria-pressed", x === b)); grid(); controls(); });
  document.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { sel.zones ^= +b.dataset.z; controls(); saveCfg(sel); push(); });
  $("#nl-b").oninput = e => { sel.bright = +e.target.value; $("#nl-bv").textContent = sel.bright + " %"; push(); };
  $("#nl-s").oninput = e => { sel.speed = +e.target.value; $("#nl-sv").textContent = sel.speed + " %"; push(); };
  $("#nl-c").oninput = e => { sel.col = unhex(e.target.value.slice(1)); controls(); push(); };
  document.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { sel.col = unhex(b.dataset.sw); controls(); saveCfg(sel); push(); });
  document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { sel.mins = +b.dataset.t; controls(); push(); });
  $("#nl-on").onclick = () => push(true);
  $("#nl-off").onclick = () => { if (!NET.connected) return SP.toast("Not connected."); NET.cmd(LK.dev, "glow off"); wait = {gl: "", t: performance.now()}; SP.toast("Nightlight off"); };
  grid(); controls(); nowLine();
  cancelAnimationFrame(raf); let lastMini = 0;
  const loop = now => {
    const big = $("#nl-big"); if (!big || !SP.sheet.classList.contains("on")) return;
    const T = (now - t0) / 1000; drawStation(big, Object.assign({}, sel, {mins: 0}), T, false);
    if (now - lastMini > 90) { lastMini = now; nowLine(); for (const [cv, st] of minis) drawStation(cv, Object.assign({}, st, {mins: 0, bright: Math.max(60, st.bright)}), now / 1000, true); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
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
    pill.innerHTML = `<g transform="translate(8 50)" style="cursor:pointer"><rect width="132" height="30" rx="15" fill="#1d1712" opacity=".78"/>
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
SP.EXT.night = {open: sheet, title: "Nightlight"};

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
    <div class="lo-now"><div class="lo-moon">${s.on ? "🌙" : "💡"}</div><div><b>${s.on ? (s.forever ? "Lights out until you turn them on" : `Lights out until ${hhmm(s.until)}`) : "His lights are on"}</b>
      <small>${s.on ? (s.forever ? "Hold the mushroom again to switch them back on." : `back on in ${left(s.until)}, by himself`) : "Pick how long it stays dark. They fade out softly."}</small></div></div>
    ${s.on ? `<button class="lo-on" data-lo="0">💡 Lights on now</button><h3>Or change it</h3>` : ""}
    <div class="lo-grid">${opts.map(([u, t]) => `<button data-lo="${u}" ${fw ? "" : "disabled"}>${t}</button>`).join("")}
      <button class="lo-wide" data-lo="1">🌙 Until I turn them on</button></div>
    <p class="lo-note">The mushroom, the base and his cheeks all go dark. Boops still buzz and still count, and the update and Wi-Fi lights still show.${fw ? "" : " The timers need firmware 0.5.11 on your hedgehog; until then it stays dark until you turn the lights back on."}</p>`}`);
  document.querySelectorAll("[data-lo]").forEach(b => b.onclick = () => {
    const u = +b.dataset.lo; setLO(u); SP.closeSheet();
    SP.toast(!u ? "Lights back on." : u === 1 ? "Lights out until you turn them on. 🌙" : `Lights out until ${hhmm(u)}. 🌙`);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  });
}
function paint() {   // a little moon on the mushroom at home while it's dark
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
