/* ===================== hogio.js: the real hedgehog as a hand (v0.5.6) =====================
   Owner: "real-life hedgehog functionality: open a lock by twisting a key (press the nose, hold, turn him around his nose
   like a key), open a drawer, select things with a hedgehog cursor… and it must still play with taps without him".
   Reusable widgets, each driven by the real hedgehog AND by touch at the same time (whichever she uses):
     HOGIO.twist(box, opts) -> Promise   a lock and key: hold the nose, turn him a quarter turn around his nose
     HOGIO.pull(box, opts)  -> Promise   a drawer: hold the nose and tilt his nose up (or drag the handle)
     HOGIO.dial(box, opts)  -> Promise   a safe: hold the nose and twist to dial; he buzzes at the right number
     HOGIO.cursor.on(root) / off()       a gyro mouse: turn him to move a magnifier, press the nose to click
   The twist is measured from his orientation quaternion around his own nose axis, so it works however he is held.
   Motion comes from arcade.js (window.SPENCER_ARC: MO, live, want). */
(() => {
const ARC = window.SPENCER_ARC, SP = window.SP, NET = window.NET;
if (!ARC) return;
const MO = ARC.MO, live = () => ARC.live(), TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const conj = q => [q[0], -q[1], -q[2], -q[3]];
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const noseAxis = () => ((NET.LK.mount || {}).f) || [1, 0, 0];
function twistSince(q0) {   // rotation (rad) around his own nose axis since q0, from the gyro-fused quaternion
  const r = qmul(conj(q0), MO.q), f = noseAxis(), p = r[1] * f[0] + r[2] * f[1] + r[3] * f[2];
  let a = 2 * Math.atan2(p, r[0]); return angDiff(a, 0);
}
/* When to stream his motion. Streaming puts him in game mode: his nose clicks instead of booping and he stays awake. So a
   screen that wants him (begin) only streams while he could be in a hand: not while he's on the station, not after
   2 minutes without him moving, not while the app is in the background. Lifting him off the station, a lock / drawer /
   safe on screen (hold) or the "use the hedgehog" button (wake) turn it back on. */
let users = 0, holds = 0, streaming = false, lastAct = 0, ly = 0, lp = 0, wasN = false;
const IDLE_MS = 120000;
function manage() {
  if (streaming) { const moved = Math.abs(angDiff(MO.yaw, ly)) + Math.abs(MO.pitch - lp) > 0.03 || MO.nose !== wasN; if (moved) lastAct = Date.now(); }
  ly = MO.yaw; lp = MO.pitch; wasN = MO.nose;
  const want = users > 0 && !document.hidden && (holds > 0 || (!H.docked() && Date.now() - lastAct < IDLE_MS));
  if (want !== streaming) { streaming = want; ARC.want(want); }
}
setInterval(manage, 500);
document.addEventListener("visibilitychange", manage);
NET.on("hogStatus", ({hog, e}) => { if (hog === NET.LK.dev && e && !e.dock && users) { lastAct = Date.now(); manage(); } });   // picked up
const H = window.SPENCER_HOGIO = {
  live, MO,
  get streaming() { return streaming; },
  begin(profile) { if (!users++) { MO.profile = profile || "hand"; MO.reflex = "-"; lastAct = Date.now(); manage(); } },
  end() { if (users > 0 && !--users) { manage(); MO.profile = ""; MO.reflex = undefined; } },
  hold(on) { holds = Math.max(0, holds + (on ? 1 : -1)); if (on) lastAct = Date.now(); manage(); },
  wake() { lastAct = Date.now(); manage(); },
  cue(name) { if (live()) { const lv = MO.levels(MO.profile); NET.cmd(NET.LK.dev, `cue ${name} ${lv.s} ${lv.v}`); } },
  docked() { const s = (NET.hogStatus || {})[NET.LK.dev]; return !!(s && s.dock); },
  _twistSince: twistSince,
};
const click = (f = 1800) => SP.tone(f, f * .8, .03, "square", .05);
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

const css = document.createElement("style");
css.textContent = `
.hio{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;user-select:none;-webkit-user-select:none;touch-action:none}
.hio-how{font-size:14.5px;color:var(--soft);min-height:40px;max-width:32ch}.hio-how b{color:var(--ink)}
.hio-chip{font-size:12.5px;padding:3px 10px;border-radius:99px;background:var(--btn);color:var(--soft)}.hio-chip.on{background:#5b8f2d;color:#fff}
.hio svg{display:block;touch-action:none;cursor:grab}
.hio-meter{width:200px;height:12px;border-radius:9px;background:var(--line);overflow:hidden}.hio-meter i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d4a021,#5b8f2d);transition:width .08s}
.hio-code{font:600 26px/1 Fredoka,sans-serif;letter-spacing:.08em;font-variant-numeric:tabular-nums}.hio-code span{display:inline-block;min-width:44px;padding:6px 4px;margin:0 3px;border-radius:10px;background:var(--btn)}.hio-code span.ok{background:#5b8f2d;color:#fff}
.hio-cur{position:absolute;z-index:40;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;font-size:26px;line-height:34px;text-align:center;filter:drop-shadow(0 2px 3px #0006);transition:transform .08s}
.hio-cur.down{transform:scale(.8)}.hog-hover{outline:3px solid #d4a021!important;outline-offset:1px}
`;
document.head.appendChild(css);
const status = () => live() ? `<span class="hio-chip on">${SP.hogI} hedgehog connected</span>` : `<span class="hio-chip">${NET.connected ? "touch (pick up the hedgehog to use him)" : "touch"}</span>`;

/* every widget polls the same way: nose edges + motion each frame, touch through pointer events */
function loop(step) { let on = true, raf = 0; const f = () => { if (!on) return; step(); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => { on = false; cancelAnimationFrame(raf); }; }

/* ---------- the key ---------- */
H.twist = (box, opts = {}) => new Promise(res0 => {
  H.hold(true); let held = true; const res = v => { if (held) { held = false; H.hold(false); } res0(v); };
  const goal = opts.deg || 85;
  box.innerHTML = `<div class="hio">${status()}<svg viewBox="0 0 200 200" width="210" height="210" aria-label="A lock with a key">
      <defs><radialGradient id="hioBr" cx="40%" cy="35%"><stop offset="0" stop-color="#f3d98b"/><stop offset="1" stop-color="#a77a26"/></radialGradient></defs>
      <path id="hio-sh" d="M62 92V64a38 38 0 0 1 76 0v28" fill="none" stroke="#8b8f96" stroke-width="14" stroke-linecap="round"/>
      <rect x="38" y="86" width="124" height="98" rx="18" fill="url(#hioBr)" stroke="#6b4a2e" stroke-width="3"/>
      <circle cx="100" cy="128" r="9" fill="#2b2418"/><path d="M95 133h10l3 22H92z" fill="#2b2418"/>
      <g id="hio-key"><rect x="96" y="116" width="8" height="40" rx="3" fill="#c9d3dc" stroke="#6f7680"/><circle cx="100" cy="106" r="17" fill="#c9d3dc" stroke="#6f7680" stroke-width="2"/><circle cx="100" cy="106" r="6" fill="url(#hioBr)"/></g>
      <g id="hio-ticks">${[30, 60].map(a => `<circle cx="${100 + 46 * Math.sin(a * Math.PI / 180)}" cy="${128 - 46 * Math.cos(a * Math.PI / 180)}" r="3" fill="#6b4a2e" opacity=".35"/>`).join("")}<path d="M100 82a46 46 0 0 1 46 46" fill="none" stroke="#6b4a2e" stroke-width="2" stroke-dasharray="3 5" opacity=".35"/></g>
    </svg><div class="hio-how" id="hio-how"></div></div>`;
  const svg = box.querySelector("svg"), key = box.querySelector("#hio-key"), how = box.querySelector("#hio-how");
  const say = () => { how.innerHTML = live() ? "<b>Press and hold his nose</b> to grip the key, then <b>turn him like a key</b>: a quarter turn around his nose." : "<b>Hold the key</b> and drag it round a quarter turn."; };
  say();
  let ang = 0, grip = "", q0 = null, wasNose = MO.nose, tA = 0, tAcc = 0, done = false, ticks = 0;
  const show = () => { key.setAttribute("transform", `rotate(${ang} 100 128)`); };
  const notch = () => { const t = Math.floor(ang / 30); if (t > ticks) { ticks = t; click(); H.cue("hover"); buzz(8); } else if (t < ticks) ticks = t; };
  const open = () => { if (done) return; done = true; stop(); click(2400); setTimeout(() => click(1200), 70); H.cue("grab"); SP.SND.coin(); buzz([20, 40, 30]);
    const sh = box.querySelector("#hio-sh"); if (!reduced()) sh.animate([{transform: "translateY(0)"}, {transform: "translateY(-16px)"}], {duration: 260, fill: "forwards", easing: "ease-out"}); else sh.setAttribute("transform", "translate(0 -16)");
    how.innerHTML = "<b>Click!</b> It's open."; setTimeout(res, 650); };
  const spring = () => { const a0 = ang; if (!reduced()) { const t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / 220); ang = a0 * (1 - k); show(); if (k < 1 && !grip && !done) requestAnimationFrame(f); }; f(); } else { ang = 0; show(); } ticks = 0; };
  const stop = loop(() => {
    if (done) return;
    if (live()) {
      if (MO.nose && !wasNose && !grip) { grip = "hog"; q0 = MO.q.slice(); H.cue("tick"); }
      if (grip === "hog" && MO.nose) { ang = clamp(Math.abs(twistSince(q0)) * 180 / Math.PI, 0, 100); show(); notch(); if (ang >= goal) open(); }
      if (grip === "hog" && !MO.nose) { grip = ""; spring(); }
    }
    wasNose = MO.nose;
    if (!grip) say();
  });
  const center = () => { const r = svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 128 / 200]; };
  svg.onpointerdown = e => { if (done) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} grip = "touch"; const [cx, cy] = center(); tA = Math.atan2(e.clientY - cy, e.clientX - cx); tAcc = 0; };
  svg.onpointermove = e => { if (grip !== "touch" || done) return; const [cx, cy] = center(), a = Math.atan2(e.clientY - cy, e.clientX - cx); tAcc += angDiff(a, tA); tA = a; ang = clamp(Math.abs(tAcc) * 180 / Math.PI, 0, 100); show(); notch(); if (ang >= goal) open(); };
  svg.onpointerup = svg.onpointercancel = () => { if (grip !== "touch" || done) return; grip = ""; spring(); };
  H._last = {kind: "twist", open, get ang() { return ang; }};
  box._hioStop = () => { done = true; stop(); if (held) { held = false; H.hold(false); } };
});

/* ---------- the drawer ---------- */
H.pull = (box, opts = {}) => new Promise(res0 => {
  H.hold(true); let held = true; const res = v => { if (held) { held = false; H.hold(false); } res0(v); };
  const label = opts.label || "Case file";
  box.innerHTML = `<div class="hio">${status()}<svg viewBox="0 0 220 210" width="230" height="220" aria-label="A filing cabinet drawer">
      <rect x="20" y="8" width="180" height="196" rx="12" fill="#6b4a2e"/><rect x="30" y="18" width="160" height="80" rx="6" fill="#7d5a39"/>
      <rect x="84" y="48" width="52" height="12" rx="6" fill="#c9a24a"/>
      <g id="hio-dr"><rect x="30" y="108" width="160" height="86" rx="6" fill="#8a6542" stroke="#5a3d24" stroke-width="2"/>
        <rect x="70" y="132" width="80" height="22" rx="4" fill="#f1ecdd" stroke="#5a3d24"/><text x="110" y="147" text-anchor="middle" font-size="11" font-family="Fredoka,sans-serif" fill="#2b2418"${label.length > 12 ? ' textLength="72" lengthAdjust="spacingAndGlyphs"' : ""}>${SP.esc(label)}</text>
        <rect id="hio-hd" x="80" y="164" width="60" height="16" rx="8" fill="#c9a24a" stroke="#8a6a1c"/></g>
    </svg><div class="hio-how" id="hio-how"></div></div>`;
  const svg = box.querySelector("svg"), dr = box.querySelector("#hio-dr"), how = box.querySelector("#hio-how");
  const say = () => { how.innerHTML = live() ? "<b>Hold his nose</b> like a drawer handle and <b>tilt his nose up</b> towards you." : "<b>Pull the handle</b> down (or tap it)."; };
  say();
  let k = 0, grip = "", p0 = 0, y0 = 0, wasNose = MO.nose, done = false;
  const show = () => { const s = 1 + k * .12; dr.setAttribute("transform", `translate(${110 - 110 * s} ${k * 26 + (150 - 150 * s)}) scale(${s})`); };
  const open = () => { if (done) return; done = true; stop(); k = 1; show(); H.cue("drop"); SP.tone(220, 110, .18, "triangle", .12); buzz(25); how.innerHTML = "<b>Open!</b>"; setTimeout(res, 450); };
  const stop = loop(() => {
    if (done) return;
    if (live()) {
      if (MO.nose && !wasNose && !grip) { grip = "hog"; p0 = MO.pitch; H.cue("tick"); }
      if (grip === "hog" && MO.nose) { k = clamp(Math.abs(MO.pitch - p0) / 0.42, 0, 1); show(); if (k >= 1) open(); }
      if (grip === "hog" && !MO.nose) { grip = ""; k = 0; show(); }
    }
    wasNose = MO.nose; if (!grip) say();
  });
  let moved = false;
  svg.onpointerdown = e => { if (done) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} grip = "touch"; y0 = e.clientY; moved = false; };
  svg.onpointermove = e => { if (grip !== "touch" || done) return; const d = e.clientY - y0; if (Math.abs(d) > 6) moved = true; k = clamp(d / 90, 0, 1); show(); if (k >= 1) open(); };
  svg.onpointerup = svg.onpointercancel = () => { if (grip !== "touch" || done) return; grip = ""; if (!moved || k > .55) return open(); k = 0; show(); };
  H._last = {kind: "pull", open};
  box._hioStop = () => { done = true; stop(); if (held) { held = false; H.hold(false); } };
});

/* ---------- the safe: three numbers on a 0–39 dial, found by feel ---------- */
H.dial = (box, opts = {}) => new Promise(res0 => {
  H.hold(true); let held = true; const res = v => { if (held) { held = false; H.hold(false); } res0(v); };
  const code = opts.code || [0, 0, 0].map(() => 3 + Math.floor(Math.random() * 34)), got = [];
  box.innerHTML = `<div class="hio">${status()}<div class="hio-code" id="hio-code"></div>
    <svg viewBox="0 0 220 220" width="230" height="230" aria-label="A safe dial"><circle cx="110" cy="110" r="104" fill="#3b3f45"/><circle cx="110" cy="110" r="96" fill="#5a5f66"/>
      <path d="M110 4l-7 12h14z" fill="#d23a2c"/>
      <g id="hio-dl"><circle cx="110" cy="110" r="84" fill="#c9d3dc" stroke="#6f7680" stroke-width="3"/>
        ${[...Array(40).keys()].map(n => { const a = n * 9 * Math.PI / 180, r1 = n % 5 ? 76 : 70; return `<line x1="${110 + 84 * Math.sin(a)}" y1="${110 - 84 * Math.cos(a)}" x2="${110 + r1 * Math.sin(a)}" y2="${110 - r1 * Math.cos(a)}" stroke="#2b2418" stroke-width="${n % 5 ? 1.5 : 3}"/>${n % 5 ? "" : `<text x="${110 + 60 * Math.sin(a)}" y="${110 - 60 * Math.cos(a) + 5}" text-anchor="middle" font-size="13" font-family="Fredoka,sans-serif" font-weight="600" fill="#2b2418">${n}</text>`}`; }).join("")}
        <circle cx="110" cy="110" r="26" fill="#8b8f96" stroke="#6f7680" stroke-width="3"/><rect x="104" y="88" width="12" height="44" rx="5" fill="#6f7680"/></g></svg>
    <div class="hio-meter" aria-label="How close you are"><i id="hio-m"></i></div><div class="hio-how" id="hio-how"></div></div>`;
  const svg = box.querySelector("svg"), dl = box.querySelector("#hio-dl"), how = box.querySelector("#hio-how"), meter = box.querySelector("#hio-m"), codeEl = box.querySelector("#hio-code");
  const say = () => { how.innerHTML = live() ? "<b>Hold his nose and twist him</b> to turn the dial. When he <b>clicks and buzzes</b>, let go of the nose." : "<b>Turn the dial</b> with your finger. When the bar fills up and it clicks, let go."; };
  const showCode = () => { codeEl.innerHTML = [0, 1, 2].map(i => i < got.length ? `<span class="ok">${got[i]}</span>` : `<span>${i === got.length ? "?" : "–"}</span>`).join(""); };
  say(); showCode();
  let pos = 0, base = 0, grip = "", q0 = null, wasNose = MO.nose, tA = 0, tAcc = 0, done = false, lastN = 0, zone = 0, msgUntil = 0;
  const num = () => ((Math.round(pos) % 40) + 40) % 40;
  const show = () => {
    dl.setAttribute("transform", `rotate(${-pos * 9} 110 110)`);
    const n = num(); if (n !== lastN) { lastN = n; click(1400 + (got.length * 120)); }
    const d = Math.min(Math.abs(n - code[got.length]), 40 - Math.abs(n - code[got.length])), z = d === 0 ? 2 : d <= 2 ? 1 : 0;
    meter.style.width = Math.max(0, 100 - d * 9) + "%";
    if (z !== zone) { zone = z; if (z === 2) { H.cue("grab"); buzz([15, 30, 15]); SP.tone(2400, 2000, .05, "square", .08); } else if (z === 1) { H.cue("hover"); buzz(10); } }
  };
  const lockIn = () => {
    const n = num();
    if (n === code[got.length]) { got.push(n); showCode(); SP.tone(880, 1320, .1, "triangle", .12); zone = 0;
      if (got.length === 3) { done = true; stop(); H.cue("win"); SP.SND.level(); buzz([30, 50, 30, 50, 60]); how.innerHTML = "<b>Clunk.</b> The safe swings open!"; setTimeout(res, 900); return; }
      how.innerHTML = `<b>${n}!</b> Now the next number.`; msgUntil = performance.now() + 2500; }
    else { SP.tone(160, 120, .15, "sawtooth", .07); how.innerHTML = `${n} isn't it. Listen for the click and try again.`; msgUntil = performance.now() + 2500; }
  };
  const stop = loop(() => {
    if (done) return;
    if (live()) {
      if (MO.nose && !wasNose && !grip) { grip = "hog"; q0 = MO.q.slice(); base = pos; }
      if (grip === "hog" && MO.nose) { pos = base + twistSince(q0) * 180 / Math.PI / 9; show(); }
      if (grip === "hog" && !MO.nose) { grip = ""; lockIn(); }
    }
    wasNose = MO.nose; if (!grip && !done && performance.now() > msgUntil) say();
  });
  const center = () => { const r = svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  svg.onpointerdown = e => { if (done) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} grip = "touch"; const [cx, cy] = center(); tA = Math.atan2(e.clientY - cy, e.clientX - cx); tAcc = 0; base = pos; };
  svg.onpointermove = e => { if (grip !== "touch" || done) return; const [cx, cy] = center(), a = Math.atan2(e.clientY - cy, e.clientX - cx); tAcc += angDiff(a, tA); tA = a; pos = base - tAcc * 180 / Math.PI / 9; show(); };
  svg.onpointerup = svg.onpointercancel = () => { if (grip !== "touch" || done) return; grip = ""; lockIn(); };
  H._last = {kind: "dial", code, set: n => { pos = n; show(); }, lockIn};
  box._hioStop = () => { done = true; stop(); if (held) { held = false; H.hold(false); } };
});

/* ---------- the hedgehog cursor: a gyro mouse inside one screen ---------- */
H.cursor = (() => {
  let root = null, el = null, stop = null, x = 0, y = 0, ly = 0, lp = 0, seen = 0, hover = null, wasNose = false, paused = 0, fx = null, fy = null;
  const C = {
    get active() { return !!(el && el.style.display !== "none"); }, get pos() { return [x, y]; },
    pause(on) { paused += on ? 1 : -1; if (paused < 0) paused = 0; if (el && paused) el.style.display = "none"; },
    on(r) {
      C.off(); root = r; el = document.createElement("div"); el.className = "hio-cur"; el.innerHTML = SP.em("search"); el.style.display = "none"; root.appendChild(el);
      x = root.clientWidth / 2; y = root.clientHeight / 2; ly = MO.yaw; lp = MO.pitch; wasNose = MO.nose; fx = MO.oneEuro(1.2, 0.02); fy = MO.oneEuro(1.2, 0.02);
      stop = loop(() => {
        if (!root || !root.isConnected) return C.off();
        if (!el.isConnected) root.appendChild(el);   // the screen was redrawn underneath
        if (!live() || paused) { if (el) el.style.display = "none"; ly = MO.yaw; lp = MO.pitch; wasNose = MO.nose; setHover(null); return; }
        const dy = angDiff(MO.yaw, ly), dp = MO.pitch - lp; ly = MO.yaw; lp = MO.pitch;
        const W = root.clientWidth, Hh = root.clientHeight, g = W / 0.75;
        if (Math.abs(dy) + Math.abs(dp) > 0.004) { x = clamp(x - dy * g, 4, W - 4); y = clamp(y - dp * g, 4, Hh - 4); seen = performance.now(); }
        if (MO.nose && !wasNose) seen = performance.now();
        const showIt = performance.now() - seen < 9000 && !H.docked();
        el.style.display = showIt ? "" : "none";
        const t = performance.now() / 1000, sx = fx.f(x, t), sy = fy.f(y, t);
        el.style.left = sx + "px"; el.style.top = sy + "px";
        if (showIt) { const r = root.getBoundingClientRect(), hit = document.elementFromPoint(r.left + sx, r.top + sy); setHover(hit && root.contains(hit) ? hit.closest("button:not([disabled]),[data-k],[data-c],a") : null); }
        if (MO.nose && !wasNose && showIt) { el.classList.add("down"); if (hover) { H.cue("tick"); hover.click(); } }
        if (!MO.nose && wasNose) el.classList.remove("down");
        wasNose = MO.nose;
      });
    },
    off() { if (stop) stop(); stop = null; setHover(null); if (el) el.remove(); el = null; root = null; },
  };
  function setHover(h) { if (h === hover) return; if (hover) hover.classList.remove("hog-hover"); hover = h; if (hover) hover.classList.add("hog-hover"); }
  return C;
})();
})();
