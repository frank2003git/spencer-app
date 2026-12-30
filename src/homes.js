/* ===================== Hoglet Homes: a logic puzzle (v0.5.6, owner: "replace the apple catch game with a nice puzzle brain game
   that is played without the physical hedgehog") =====================
   Every row, every column and every garden gets exactly one hoglet, and hoglets are shy: they never touch, not even at the
   corners. 50 levels from 5x5 to 9x9 plus a daily garden (the same for both of you). Every puzzle has exactly one answer and
   can be solved by reasoning alone, no guessing (make_homes.js checks that with a human-style solver, homeslogic.js).
   Tap: empty -> x -> hoglet. Drag across squares to cross many out. State: SP.S.homes. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), esc = SP.esc;
const LOG = window.SPENCER_HOMES_LOGIC, DATA = window.SPENCER_HOMES || {levels: [], daily: []};
const parse = a => ({N: a[0], g: [...a[1]].map(ch => parseInt(ch, 36)), sol: [...a[2]].map(Number), grade: a[3]});
const EPOCH = Date.UTC(2026, 11, 22), dayNum = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
const PAL = ["#b9d98c", "#f3c98b", "#c9b6ec", "#9fd3e6", "#f2a7a0", "#e9df8c", "#a9e0c4", "#f0b6d4", "#c6cfa0"];
const PALD = ["#4f6b2c", "#7a5a2a", "#55467a", "#2f5d6e", "#7a3b36", "#6e6a2c", "#2f6b52", "#6e3b58", "#545d34"];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function ST() { const S = SP.S; if (!S.homes || S.homes.v !== 1) S.homes = {v: 1, best: {}, day: {}, auto: true, cur: null, help: 0}; return S.homes; }
const solvedCount = () => Object.keys(ST().best).length;
const unlocked = i => i < 3 || ST().best[i - 1] !== undefined || ST().best[i] !== undefined;
const save = () => SP.save();

document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-homes" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="4" fill="#b9d98c"/><path d="M2 12h9V2" fill="#c9b6ec"/><path d="M12 22V13h10" fill="#f3c98b"/>
<path d="M2 12h10v10M12 2v11h10" stroke="#5a3d24" stroke-width="1.6" fill="none"/><path d="M5.5 8.5c0-2 1.6-3.4 3.4-3.2.9.1 1.6.6 2 1.3l-1 .3c.2.9-.3 1.9-1.3 2.1H5.5z" fill="#6b4a2e"/><circle cx="9.6" cy="6.9" r=".5" fill="#fff"/>
<path d="M14 18.5l3 3M17 18.5l-3 3" stroke="#5a3d24" stroke-width="1.6" stroke-linecap="round"/></symbol>`);
const css = document.createElement("style");
css.textContent = `
.hh{position:absolute;inset:0 10px;display:flex;flex-direction:column}
.hh-scroll{flex:1;overflow:auto;padding:2px 2px 16px}
.hh h3{margin:10px 0 6px;font-size:17px;font-weight:600}.hh p{margin:6px 0;font-size:15px}.hh-lead{color:var(--soft);font-size:14px}
.hh-daily{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px;border-radius:18px;background:linear-gradient(135deg,#b9d98c,#9fd3e6);color:#2b2418;min-height:76px;margin:6px 0 4px}
.hh-daily b{display:block;font-size:17px;font-weight:600}.hh-daily small{display:block;font-size:13px;opacity:.8}.hh-daily .e{font-size:34px}
.hh-levels{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.hh-levels button{min-height:56px;padding:4px 0;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:600;font-size:17px;line-height:1.1}
.hh-levels button small{font-weight:500;font-size:11px;color:var(--soft)}.hh-levels button.done{background:#cfe6b0;color:#2b2418}.hh-levels button.done small{color:#4a6223}
.hh-levels button:disabled{opacity:.4}
.hh-top{display:flex;align-items:center;gap:8px;padding:0 0 8px}.hh-top button{min-height:38px;padding:0 10px;font-size:14px}.hh-top .t{flex:1;font-weight:600;font-size:15px}.hh-top .tm{font-variant-numeric:tabular-nums;font-weight:600}
.hh-mid{flex:1;display:grid;place-items:center;min-height:0;position:relative}
.hh-board{display:grid;border:2.5px solid #3b2a1c;border-radius:6px;touch-action:none;user-select:none;-webkit-user-select:none}
.hh-c{position:relative;display:grid;place-items:center;border-right:.5px solid #0002;border-bottom:.5px solid #0002;font-size:calc(var(--s)*.62);line-height:1;color:#3b2a1c;font-weight:700}
.hh-c.rb{border-right:2.5px solid #3b2a1c}.hh-c.bb{border-bottom:2.5px solid #3b2a1c}
.hh-c .x{font-size:calc(var(--s)*.42);opacity:.85}.hh-c .ax{font-size:calc(var(--s)*.34);opacity:.3}
.hh-c.bad::after{content:"";position:absolute;inset:3px;border-radius:50%;box-shadow:0 0 0 3px #d23a2c}
.hh-c.hint{animation:hhHint .7s ease-in-out 3}@keyframes hhHint{50%{filter:brightness(1.35)}}
.hh-tools{display:flex;gap:8px;padding:10px 0 8px}.hh-tools button{flex:1;font-size:14px;min-height:42px}
.hh-tools button.on{background:var(--ink);color:var(--panel)}
.hh-win{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:color-mix(in srgb,var(--bg) 55%,transparent)}
.hh-card{background:var(--panel);border-radius:22px;padding:20px;box-shadow:0 10px 40px #0004;text-align:center;width:min(100%,360px)}
.hh-card .big{font-size:52px}.hh-card h2{margin:6px 0;font-size:24px;font-weight:600}.hh-card .go{background:var(--red);color:#fff;font-weight:600;padding:0 18px}
.hh-ex{display:inline-grid;grid-template-columns:repeat(3,34px);border:2px solid #3b2a1c;border-radius:4px;margin:6px 0}.hh-ex span{height:34px;display:grid;place-items:center;font-size:20px;background:#b9d98c;border:.5px solid #0002}
`;
document.head.appendChild(css);

let P = null, key = "", m = {}, undo = [], tm = 0, timer = 0, done = false, hintCell = -1;
const box = () => $("#hh");
const pill = t => { if ($("#g-score")) $("#g-score").textContent = t; };

/* ---------- home ---------- */
function home() {
  stopTimer(); P = null; const st = ST(), n = dayNum(), dk = String(n), dt = st.day[dk];
  pill(`${solvedCount()}/${DATA.levels.length}`);
  box().innerHTML = `<div class="hh-scroll">
    <p class="hh-lead">One hoglet in every row, every column and every garden. Hoglets are shy: they never touch, not even at the corners.</p>
    <button class="hh-daily" id="hh-day"><span class="e">🌻</span><span><b>Today's garden</b><small>${dt !== undefined ? `Done in ${fmt(dt)}. A new one tomorrow.` : "The same garden for both of you, every day."}</small></span></button>
    <h3>Levels</h3><div class="hh-levels">${DATA.levels.map((a, i) => { const b = st.best[i]; return `<button data-l="${i}" class="${b !== undefined ? "done" : ""}" ${unlocked(i) ? "" : "disabled"} aria-label="Level ${i + 1}, ${a[0]} by ${a[0]}">${i + 1}<small>${b !== undefined ? fmt(b) : a[0] + "×" + a[0]}</small></button>`; }).join("")}</div>
    <div class="row" style="justify-content:center;margin-top:14px"><button id="hh-how">How to play</button></div></div>`;
  $("#hh-day").onclick = () => play("d" + n, parse(DATA.daily[((n % DATA.daily.length) + DATA.daily.length) % DATA.daily.length]));
  box().querySelectorAll("[data-l]").forEach(b => b.onclick = () => play("l" + b.dataset.l, parse(DATA.levels[+b.dataset.l])));
  $("#hh-how").onclick = how;
  if (!st.help) { st.help = 1; save(); how(); }
}
function how() {
  const o = document.createElement("div"); o.className = "hh-win"; o.id = "hh-how-o";
  o.innerHTML = `<div class="hh-card" role="dialog"><div class="big">${SP.hogI}🏡</div><h2>How to play</h2>
    <p>Each <b>row</b>, <b>column</b> and coloured <b>garden</b> gets exactly one hoglet.</p>
    <p>Hoglets never touch, <b>not even diagonally</b>:</p><div class="hh-ex"><span>${SP.hogI}</span><span style="background:#f2a7a0">✕</span><span>·</span><span style="background:#f2a7a0">✕</span><span style="background:#f2a7a0">✕</span><span>·</span><span>·</span><span>·</span><span>·</span></div>
    <p class="hh-lead">Tap once for ✕ (no hoglet here), twice for a hoglet. Drag over squares to cross out many at once. Every garden can be solved by thinking, no guessing needed.</p>
    <div class="row" style="justify-content:center"><button class="go" id="hh-ok" data-back>Let's go</button></div></div>`;
  box().appendChild(o); $("#hh-ok").onclick = () => o.remove(); o.onclick = e => { if (e.target === o) o.remove(); };
}

/* ---------- playing ---------- */
function play(k, puzzle) {
  P = puzzle; key = k; done = false; hintCell = -1; undo = [];
  const st = ST(); if (st.cur && st.cur.key === k) { m = Object.assign({}, st.cur.m); tm = st.cur.t || 0; } else { m = {}; tm = 0; }
  const isDay = k[0] === "d", lv = +k.slice(1);
  box().innerHTML = `<div class="hh-top"><button id="hh-back" data-back>‹ Gardens</button><span class="t">${isDay ? "Today's garden" : `Level ${lv + 1}`} · ${P.N}×${P.N}</span><span class="tm" id="hh-tm">${fmt(tm)}</span></div>
    <div class="hh-mid" id="hh-mid"><div class="hh-board" id="hh-b"></div></div>
    <div class="hh-tools"><button id="hh-undo">↶ Undo</button><button id="hh-hint">💡 Hint</button><button id="hh-auto" class="${st.auto ? "on" : ""}">Auto ✕</button><button id="hh-clear">Clear</button></div>`;
  $("#hh-back").onclick = home;
  $("#hh-undo").onclick = () => { if (done || !undo.length) return; m = undo.pop(); persist(); draw(); };
  $("#hh-hint").onclick = hint;
  $("#hh-auto").onclick = e => { st.auto = !st.auto; e.currentTarget.classList.toggle("on", st.auto); save(); draw(); };
  $("#hh-clear").onclick = e => { if (done) return; if (!e.currentTarget.dataset.sure) { e.currentTarget.dataset.sure = 1; e.currentTarget.textContent = "Sure?"; return; } push(); m = {}; persist(); draw(); e.currentTarget.dataset.sure = ""; e.currentTarget.textContent = "Clear"; };
  pill(isDay ? "daily" : `level ${lv + 1}`);
  draw(); input(); startTimer();
}
function size() { const mid = $("#hh-mid"); if (!mid) return 40; return Math.floor(Math.min(56, (mid.clientWidth - 6) / P.N, (mid.clientHeight - 6) / P.N)); }
function derived() {   // auto crosses around every hoglet; clashes between hoglets
  const N = P.N, hog = Object.keys(m).filter(i => m[i] === 2).map(Number), ax = new Set();
  if (ST().auto) for (const i of hog) { const r = (i / N) | 0, c = i % N;
    for (let k = 0; k < N * N; k++) if (k !== i && ((k / N | 0) === r || k % N === c || P.g[k] === P.g[i])) ax.add(k);
    for (const k of LOG.nb8(N, i)) ax.add(k); }
  return {hog, ax, bad: LOG.check(N, P.g, hog)};
}
function draw() {
  const b = $("#hh-b"); if (!b || !P) return;
  const N = P.N, s = size(), {ax, bad} = derived(), pal = dark() ? PALD : PAL;
  b.style.gridTemplateColumns = `repeat(${N},${s}px)`; b.style.setProperty("--s", s + "px");
  let h = "";
  for (let i = 0; i < N * N; i++) {
    const r = (i / N) | 0, c = i % N, cls = ["hh-c"];
    if (c < N - 1 && P.g[i] !== P.g[i + 1]) cls.push("rb"); if (r < N - 1 && P.g[i] !== P.g[i + N]) cls.push("bb");
    if (c === N - 1) cls.push("lastc"); if (bad.has(i)) cls.push("bad"); if (i === hintCell) cls.push("hint");
    const v = m[i] || 0, inner = v === 2 ? SP.hogI : v === 1 ? '<span class="x">✕</span>' : ax.has(i) ? '<span class="ax">✕</span>' : "";
    h += `<div class="${cls.join(" ")}" data-i="${i}" style="height:${s}px;background:${pal[P.g[i] % pal.length]}${c === N - 1 ? ";border-right:0" : ""}${r === N - 1 ? ";border-bottom:0" : ""}" aria-label="row ${r + 1} column ${c + 1}${v === 2 ? ", hoglet" : v === 1 ? ", crossed" : ""}" role="button">${inner}</div>`;
  }
  b.innerHTML = h;
}
function push() { undo.push(Object.assign({}, m)); if (undo.length > 200) undo.shift(); }
function persist() { const st = ST(); st.cur = {key, m, t: tm}; save(); }
function input() {
  const b = $("#hh-b"); let start = -1, mode = 0, painted = false, last = -1;
  const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const c = el && el.closest && el.closest(".hh-c"); return c && b.contains(c) ? +c.dataset.i : -1; };
  b.onpointerdown = e => { if (done) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} start = last = cellAt(e); if (start < 0) return; mode = (m[start] || 0) === 0 ? 1 : (m[start] === 1 ? -1 : 0); painted = false; };
  b.onpointermove = e => { if (start < 0 || done || !mode) return; const i = cellAt(e); if (i < 0 || i === last) return;
    if (!painted) { push(); painted = true; apply(start); } apply(i); last = i; draw(); };
  const apply = i => { const v = m[i] || 0; if (mode === 1 && v === 0) m[i] = 1; else if (mode === -1 && v === 1) delete m[i]; };
  b.onpointerup = b.onpointercancel = e => { if (start < 0 || done) return;
    if (!painted && e.type === "pointerup") { push(); const v = ((m[start] || 0) + 1) % 3; if (v) m[start] = v; else delete m[start]; if (v === 2) SP.tone(660, 990, .06, "triangle", .06); }
    start = -1; persist(); draw(); checkWin(); };
}
function hint() {
  if (done) return;
  const N = P.N, wrong = Object.keys(m).filter(i => m[i] === 2 && P.sol[(i / N) | 0] !== i % N).map(Number);
  if (wrong.length) { hintCell = wrong[0]; draw(); SP.toast("Spencer sniffs: this hoglet is in the wrong home."); setTimeout(() => { hintCell = -1; draw(); }, 2200); tm += 15; return; }
  const want = P.sol.map((c, r) => r * N + c).filter(i => m[i] !== 2);
  if (!want.length) return;
  const free = i => P.g.map((g, k) => g === P.g[i] && !m[k] ? 1 : 0).reduce((a, b) => a + b, 0);
  want.sort((a, b) => free(a) - free(b));
  push(); hintCell = want[0]; m[hintCell] = 2; tm += 15; persist(); draw(); SP.toast("Spencer sniffs out a home (+15 s).");
  setTimeout(() => { hintCell = -1; draw(); }, 2200); checkWin();
}
function checkWin() {
  const N = P.N, hog = Object.keys(m).filter(i => m[i] === 2).map(Number);
  if (hog.length !== N || LOG.check(N, P.g, hog).size) return;
  if (!hog.every(i => P.sol[(i / N) | 0] === i % N)) return;
  done = true; stopTimer();
  const st = ST(), isDay = key[0] === "d", id = key.slice(1), first = isDay ? st.day[id] === undefined : st.best[id] === undefined;
  const prev = isDay ? st.day[id] : st.best[id], best = prev === undefined || tm < prev;
  if (isDay) { if (best) st.day[id] = tm; } else if (best) st.best[id] = tm;
  st.cur = null; let acorns = 0;
  if (first) { acorns = isDay ? 12 : 4 + N; SP.S.best.homes = solvedCount(); SP.S.fun = SP.clamp(SP.S.fun + 10); SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin(); }
  save(); SP.SND.level();
  if (!reduced()) $("#hh-b").querySelectorAll(".hh-c").forEach((c, k) => { if (m[k] === 2) c.animate([{transform: "scale(1)"}, {transform: "scale(1.25)"}, {transform: "scale(1)"}], {duration: 500, delay: ((k / N | 0)) * 70}); });
  const nextI = isDay ? -1 : +id + 1;
  setTimeout(() => {
    const o = document.createElement("div"); o.className = "hh-win";
    o.innerHTML = `<div class="hh-card" role="dialog"><div class="big">${SP.hogI}🏡</div><h2>Every hoglet has a home!</h2><p>${fmt(tm)}${best && prev !== undefined ? " · new best!" : prev !== undefined ? ` · best ${fmt(prev)}` : ""}${acorns ? ` · +${acorns} acorns` : ""}</p>
      <div class="row" style="justify-content:center;margin-top:10px">${nextI >= 0 && nextI < DATA.levels.length ? `<button class="go" id="hh-next">Level ${nextI + 1}</button>` : ""}<button id="hh-home">Gardens</button></div></div>`;
    box() && box().appendChild(o);
    const nb = $("#hh-next"); if (nb) nb.onclick = () => play("l" + nextI, parse(DATA.levels[nextI]));
    $("#hh-home").onclick = home;
  }, reduced() ? 50 : 900);
}
function startTimer() { stopTimer(); timer = setInterval(() => { if (document.hidden || done || !P) return; tm++; const t = $("#hh-tm"); if (t) t.textContent = fmt(tm); if (tm % 10 === 0) persist(); }, 1000); }
function stopTimer() { clearInterval(timer); timer = 0; }

function start() { ST(); home(); window.addEventListener("resize", onResize); }
function stop() { stopTimer(); if (P && !done) persist(); P = null; window.removeEventListener("resize", onResize); }
const onResize = () => { if (P) draw(); };
SP.EXT.homes = {title: "Hoglet Homes", noIntro: true, html: `<div class="hh" id="hh"></div>`, start, stop, reward: () => 0,
  sub: () => { const n = solvedCount(); return n ? `${n} of ${DATA.levels.length} gardens` : "a brain puzzle"; },
  today: () => { const t = ST().day[String(dayNum())]; return t !== undefined ? `done in ${fmt(t)}` : "a new one is ready"; },      // for "Today" in the Play menu
  _t: {parse, play, home, get m() { return m; }, set m(v) { m = v; }, checkWin, hint, get P() { return P; }, DATA}};
})();
