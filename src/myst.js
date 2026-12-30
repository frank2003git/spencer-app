/* ===================== Quill & Dagger: history's mysteries, solved by Inspector Spencer (v0.5.6) =====================
   Owner: "a Murdle-like murder solver, based on real history (Caesar, Balthasar Gerards, Khan Krum…), think out of the box".
   A logic-grid detective game: every case is a real moment from history. Read the file, use the clues (and, in the hard
   cases, the statements: the culprit always lies) to fill the grid, accuse, then read what really happened and put the
   case's artefact in your cabinet. Cases: mystcases.js. Logic: mystsolve.js (also proves each case has one answer).
   State: SP.S.myst (travels with the cloud save). Own name and look; the genre's grid is generic. */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), esc = SP.esc;
const CASES = window.SPENCER_CASES || [], SOLVE = window.SPENCER_MYST_SOLVE, HIO = window.SPENCER_HOGIO;   // HIO: the real hedgehog as a hand (hogio.js)
const REG = {rome: ["Rome", "🏛️"], world: ["World", "🌍"], nl: ["Netherlands", "🌷"], bg: ["Bulgaria", "🌹"]};
const LVL = ["", "Easy", "Medium", "Hard"], LANG = {bg: "In Bulgarian", nl: "In Dutch"};
const NOPE = ["Spencer's nose twitches. That doesn't add up.", "Spencer checks his notes again. Not quite.", "Hmm. A good theory, but the clues disagree.", "Spencer shakes his head slowly. Try again."];
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function ST() { const S = SP.S; if (!S.myst || S.myst.v !== 1) S.myst = {v: 1, c: {}, help: 0, liar: 0, auto: true}; return S.myst; }
function rec(id) { const st = ST(); return st.c[id] = st.c[id] || {m: {}, u: [], wrong: 0, hints: 0, done: 0}; }
const solved = () => CASES.filter(C => (ST().c[C.id] || {}).done).length;
const stars = () => CASES.reduce((n, C) => n + ((ST().c[C.id] || {}).done || 0), 0);
const unlocked = i => i < solved() + 3;
const save = () => SP.save();
const models = {}; const M = C => models[C.id] = models[C.id] || SOLVE.make(C);

/* ---------- look ---------- */
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-qd" viewBox="0 0 24 24"><path d="M5 20 19 6" stroke="#8b8f96" stroke-width="2.4" stroke-linecap="round"/><path d="M19 6l1.6-2.6L18 5z" fill="#c9d3dc"/><path d="M4 18.5l3 3" stroke="#6b4a2e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M18.5 19.5C13 17 8.5 11.5 7 3.5c4 2 8.5 6.5 11.5 16z" fill="#f1ecdd" stroke="#6b4a2e" stroke-width="1.2"/><path d="M18.5 19.5 9.5 7" stroke="#6b4a2e" stroke-width="1"/><circle cx="18.5" cy="19.6" r="1.4" fill="#d23a2c"/></symbol>`);
const css = document.createElement("style");
css.textContent = `
.qd{position:absolute;inset:0 10px;display:flex;flex-direction:column;--qd-ok:#5b8f2d;--qd-no:#b0412f;--qd-ink2:color-mix(in srgb,var(--ink) 60%,transparent);--qd-paper:light-dark(#fbf6e9,#222b1f)}
.qd-scroll{flex:1;overflow:auto;padding:2px 2px 16px;-webkit-overflow-scrolling:touch;user-select:text;-webkit-user-select:text}
.qd h3{margin:14px 0 8px;font-size:17px;font-weight:600}.qd h3:first-child{margin-top:4px}.qd p{margin:6px 0;font-size:15px}
.qd-lead{color:var(--soft);font-size:14px;margin:2px 0 10px}
.qd-cab{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;scrollbar-width:none}.qd-cab button{flex:none;width:46px;height:46px;min-height:0;padding:0;font-size:24px;border-radius:14px;background:var(--qd-paper);box-shadow:inset 0 0 0 1px var(--line)}
.qd-cab button.no{opacity:.35;font-size:18px}
.qd-chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.qd-chips button{min-height:34px;font-size:14px;padding:0 12px;border-radius:99px}.qd-chips button.on{background:var(--ink);color:var(--panel)}
.qd-case{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px;margin-bottom:8px;border-radius:18px;background:var(--qd-paper);box-shadow:inset 0 0 0 1px var(--line);min-height:72px}
.qd-case .ic{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:26px;background:var(--btn)}
.qd-case .tx{flex:1;min-width:0}.qd-case b{display:block;font-weight:600;font-size:16px}.qd-case small{display:block;color:var(--soft);font-size:13px}
.qd-case .st{flex:none;text-align:right;font-size:13px;color:var(--soft)}.qd-case .st i{font-style:normal;color:#e0a21b;font-size:15px;letter-spacing:1px}
.qd-case.lock{opacity:.5}.qd-case.lock .ic{filter:grayscale(1)}
.qd-top{display:flex;align-items:center;gap:6px;padding:0 0 6px}.qd-top button{min-height:38px;padding:0 10px;font-size:14px}.qd-top .t{flex:1;font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qd-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:3px;border-radius:14px;background:var(--btn);margin-bottom:8px}
.qd-tabs button{min-height:36px;border-radius:11px;background:none;font-weight:600;font-size:14px}.qd-tabs button.on{background:var(--panel);box-shadow:0 1px 4px #0002}
.qd-bar{display:flex;gap:8px;padding:8px 0 8px}.qd-bar button{flex:1;font-weight:600}.qd-bar .go{background:var(--red);color:#fff;flex:1.4}
.qd-meta{font-size:13px;color:var(--soft);letter-spacing:.02em;text-transform:uppercase}
.qd-ask{background:var(--qd-paper);border-left:4px solid var(--red);padding:10px 12px;border-radius:12px;font-weight:600;margin:10px 0}
.qd-cards{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.qd-card{background:var(--qd-paper);border-radius:14px;padding:10px;box-shadow:inset 0 0 0 1px var(--line);font-size:13px;line-height:1.3}
.qd-card .e{font-size:26px;line-height:1}.qd-card b{display:block;font-size:14px;margin:4px 0 2px}.qd-card .tg{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}
.qd-card .tg span,.qd-tag{font-size:11px;padding:1px 7px;border-radius:99px;background:var(--btn);color:var(--soft)}
.qd-clue{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:14px;background:var(--qd-paper);box-shadow:inset 0 0 0 1px var(--line);font-size:15px;min-height:44px}
.qd-clue .n{flex:none;font-weight:600;color:var(--soft);min-width:18px}.qd-clue.used{opacity:.45;text-decoration:line-through}
.qd-clue.qd-scene{box-shadow:inset 0 0 0 2px var(--red)}.qd-clue .qd-who{font-size:22px;line-height:1}
.qd-grid{display:grid;gap:0;user-select:none;-webkit-user-select:none;margin:2px auto 0;touch-action:manipulation}
.qd-h{display:grid;place-items:center;font-size:22px;line-height:1;background:none;min-height:0;padding:0;border-radius:8px}
.qd-c{display:grid;place-items:center;min-height:0;padding:0;border-radius:0;background:var(--panel);box-shadow:inset 0 0 0 .5px var(--line);font-size:20px;font-weight:700;color:var(--ink)}
.qd-c.qx{color:var(--qd-no)}.qd-c.qax{color:color-mix(in srgb,var(--qd-no) 35%,transparent)}.qd-c.qv{color:#fff;background:var(--qd-ok)}
.qd-c.qbad{animation:qdBad .9s ease-in-out 2}.qd-c.qhint{background:#d4a021;color:#fff}.qd-c.qclash{background:color-mix(in srgb,var(--qd-no) 20%,var(--panel))}
@keyframes qdBad{50%{background:color-mix(in srgb,var(--qd-no) 45%,var(--panel))}}
.qd-c.qbl{box-shadow:inset 2px 0 0 var(--ink),inset 0 0 0 .5px var(--line)}.qd-c.qbt{box-shadow:inset 0 2px 0 var(--ink),inset 0 0 0 .5px var(--line)}.qd-c.qbl.qbt{box-shadow:inset 2px 2px 0 var(--ink),inset 0 0 0 .5px var(--line)}
.qd-legend{font-size:12.5px;color:var(--soft);margin-top:10px;line-height:1.55}.qd-legend b{color:var(--ink);font-weight:600}
.qd-row{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:10px;flex-wrap:wrap}.qd-row button{min-height:38px;font-size:14px}
.qd-modal{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:6px 0;background:color-mix(in srgb,var(--bg) 55%,transparent);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.qd-sheet{position:relative;background:var(--panel);border-radius:22px;box-shadow:0 10px 40px #0004;padding:18px 16px 16px;width:min(100%,400px);max-height:100%;overflow:auto;user-select:text;-webkit-user-select:text}
.qd-sheet h3{text-align:center;margin:0 0 10px;font-size:20px}.qd-x{position:absolute;top:8px;right:8px;width:40px;min-height:40px;padding:0;background:none;font-size:18px}
.qd-pick{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px}.qd-pick button{min-height:40px;font-size:13.5px;padding:0 10px;border-radius:12px;display:inline-flex;align-items:center;gap:6px}
.qd-pick button.on{background:var(--ink);color:var(--panel)}.qd-pick span{font-size:18px}
.qd-msg{min-height:22px;text-align:center;color:var(--red);font-size:14px;margin:4px 0}
.qd-closed{text-align:center;padding:6px 0 2px}.qd-closed .big{font-size:58px;line-height:1.1}.qd-closed h2{margin:4px 0;font-size:26px;font-weight:600}
.qd-closed .stars{font-size:28px;color:#e0a21b;letter-spacing:4px}.qd-closed .stars i{font-style:normal;color:var(--line)}
.qd-art{display:flex;gap:12px;align-items:center;background:var(--qd-paper);border-radius:16px;padding:12px;margin:12px 0;box-shadow:inset 0 0 0 1px var(--line)}.qd-art .e{font-size:38px}.qd-art small{color:var(--soft)}
.qd-facts{margin:6px 0;padding-left:20px;font-size:14.5px}.qd-facts li{margin:5px 0}
.qd-lang{background:var(--btn);border-radius:14px;padding:10px 12px;margin:12px 0;font-size:15px}.qd-lang b{font-size:18px}
.qd-go{background:var(--red);color:#fff;font-weight:600;padding:0 18px}
.qd-fall{position:absolute;top:-30px;z-index:7;pointer-events:none;font-size:22px}
.qd-cab button.gold{box-shadow:inset 0 0 0 2px #d4a021,0 0 10px #d4a02166}
.qd-clue.qd-sealed{background:repeating-linear-gradient(135deg,var(--qd-paper) 0 12px,var(--btn) 12px 24px);font-weight:600}
.qd-stage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.qd-stage h3{margin:0;font-size:19px}
.qd-art .crack{margin-top:8px;min-height:38px;font-size:14px;background:#3b3f45;color:#fff;font-weight:600}
`;
document.head.appendChild(css);

/* ---------- screens ---------- */
let cur = null, tab = "file", filter = "all", modalOn = false;
const box = () => $("#qd");
const pill = () => { if ($("#g-score")) $("#g-score").textContent = "★ " + stars(); };
function casebook() {
  cur = null; closeModal(); pill();
  const st = ST(), list = CASES.map((C, i) => ({C, i})).filter(x => filter === "all" || x.C.region === filter);
  box().innerHTML = `<div class="qd-scroll">
    <h3>Spencer's casebook</h3><p class="qd-lead">Real mysteries from history. Fill the grid, accuse, then find out what really happened.${HIO && HIO.live() ? " Your hedgehog is connected: turn him to move the magnifier, press his nose to click." : ""}</p>
    <div class="qd-cab" aria-label="Your cabinet of curiosities">${CASES.map(C => (st.c[C.id] || {}).done ? `<button data-art="${C.id}" class="${(st.c[C.id] || {}).safe ? "gold" : ""}" aria-label="${esc(C.art.name)}">${C.art.icon}</button>` : `<button class="no" disabled aria-label="Not found yet">?</button>`).join("")}</div>
    <div class="qd-chips">${[["all", "All"], ...Object.entries(REG).map(([k, v]) => [k, v[0]])].map(([k, n]) => `<button data-f="${k}" class="${filter === k ? "on" : ""}">${k === "all" ? "" : REG[k][1] + " "}${n}</button>`).join("")}</div>
    ${list.map(({C, i}) => { const r = st.c[C.id] || {}, open = unlocked(i), cover = C.L.find(l => l.id === C.crime.at).icon;
      return `<button class="qd-case ${open ? "" : "lock"}" data-c="${i}" ${open ? "" : 'aria-disabled="true"'}><span class="ic">${open ? cover : "🔒"}</span>
        <span class="tx"><b>${esc(C.title)}</b><small>${REG[C.region][1]} ${esc(C.place)} · ${esc(C.date)}</small></span>
        <span class="st">${r.done ? `<i>${"★".repeat(r.done)}${"☆".repeat(3 - r.done)}</i>` : open ? (Object.keys(r.m || {}).length ? "in progress" : LVL[C.level]) : "locked"}</span></button>`; }).join("")}
    <p class="qd-lead" style="text-align:center;margin-top:12px">${solved()} of ${CASES.length} cases closed. New cases open as you solve.</p></div>`;
  box().querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; casebook(); });
  box().querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const i = +b.dataset.c; if (!unlocked(i)) return SP.toast("Solve another case to open this one."); openCase(i); });
  box().querySelectorAll("[data-art]").forEach(b => b.onclick = () => artModal(CASES.find(C => C.id === b.dataset.art)));
}
function openCase(i, t) {
  cur = i; const C = CASES[i], r = rec(C.id);
  if (r.done && !t) return reveal(true);
  if (!r.drawer && !t && HIO) return drawer(i);
  tab = t || (Object.keys(r.m).length ? "grid" : "file");
  render();
  const st = ST();
  if (!st.help) { st.help = 1; save(); setTimeout(howModal, 300); }
  else if (C.says && !st.liar) { st.liar = 1; save(); setTimeout(liarModal, 300); }
}
function render() {
  const C = CASES[cur]; if (!C) return casebook();
  pill();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back aria-label="Back to the casebook">‹ Cases</button><span class="t">${esc(C.title)}</span>${wakeBtn()}</div>
    <div class="qd-tabs" role="tablist">${[["file", "Case file"], ["clues", "Clues"], ["grid", "Grid"]].map(([k, n]) => `<button role="tab" data-t="${k}" class="${tab === k ? "on" : ""}" aria-selected="${tab === k}">${n}</button>`).join("")}</div>
    <div class="qd-scroll" id="qd-body"></div>
    <div class="qd-bar"><button id="qd-hint">💡 Hint</button><button class="go" id="qd-accuse">☝️ Accuse</button></div>`;
  $("#qd-back").onclick = casebook; wireWake();
  box().querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  $("#qd-hint").onclick = hintModal; $("#qd-accuse").onclick = accuseModal;
  ({file: fileTab, clues: cluesTab, grid: gridTab})[tab](C);
}
// the hedgehog rests after 2 idle minutes (so he boops and sleeps normally again); this brings him back as the cursor
const wakeBtn = () => HIO && NET && NET.connected && !HIO.streaming ? `<button id="qd-wake" title="Use the real hedgehog as the cursor">${SP.hogI} Use him</button>` : "";
function wireWake() { const b = $("#qd-wake"); if (b) b.onclick = () => { HIO.wake(); b.remove(); SP.toast("Pick him up and turn him: the magnifier follows."); }; }
const card = c => `<div class="qd-card"><div class="e">${c.icon}</div><b>${esc(c.name)}</b>${esc(c.note)}${(c.tags || []).length ? `<div class="tg">${c.tags.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}</div>`;
function fileTab(C) {
  $("#qd-body").innerHTML = `<div class="qd-meta">${REG[C.region][1]} ${esc(C.place)} · ${esc(C.date)} · ${LVL[C.level]}</div>
    <p style="margin-top:8px">${esc(C.intro)}</p><div class="qd-ask">${esc(C.ask)}</div>
    <h3>Suspects</h3><div class="qd-cards">${C.S.map(card).join("")}</div>
    <h3>${esc(C.labels.w)}s</h3><div class="qd-cards">${C.W.map(card).join("")}</div>
    <h3>Places</h3><div class="qd-cards">${C.L.map(card).join("")}</div>
    <p class="qd-lead" style="margin-top:12px">Each suspect had exactly one ${esc(C.labels.w.toLowerCase())} and was in exactly one place. The little labels matter: clues use them. One clue is locked in an evidence box: open it with the key.</p>`;
}
function cluesTab(C) {
  const r = rec(C.id), used = new Set(r.u), byId = Object.fromEntries(C.S.map(s => [s.id, s]));
  let h = `<button class="qd-clue qd-scene" disabled><span class="n">📌</span><span><b>The scene.</b> ${esc(C.crime.text)}</span></button>`;
  h += C.clues.map(([t], k) => k === sealed(C) && !r.open ? `<button class="qd-clue qd-sealed" id="qd-seal"><span class="n">🔒</span><span>Sealed evidence. Open the lock to read clue ${k + 1}.</span></button>`
    : `<button class="qd-clue ${used.has("c" + k) ? "used" : ""}" data-u="c${k}"><span class="n">${k + 1}</span><span>${esc(t)}</span></button>`).join("");
  if (C.says) h += `<h3>Statements</h3><p class="qd-lead">Everyone tells the truth, except the culprit. The culprit always lies.</p>` +
    C.says.map(([who, t], k) => `<button class="qd-clue ${used.has("s" + k) ? "used" : ""}" data-u="s${k}"><span class="qd-who">${byId[who].icon}</span><span><b>${esc(byId[who].name)}:</b> “${esc(t)}”</span></button>`).join("");
  h += `<p class="qd-lead" style="text-align:center;margin-top:10px">Tap a clue to cross it off once you've used it.</p>`;
  $("#qd-body").innerHTML = h;
  const sb = $("#qd-seal"); if (sb) sb.onclick = () => lockModal(C);
  $("#qd-body").querySelectorAll("[data-u]").forEach(b => b.onclick = () => { const k = b.dataset.u, s = new Set(rec(C.id).u); s.has(k) ? s.delete(k) : s.add(k); rec(C.id).u = [...s]; save(); b.classList.toggle("used"); });
}

/* ---------- the grid: suspects and places down, things and places across ---------- */
function blocks(C) { const n = C.S.length; return {n, rows: [...C.S.map((c, i) => ["s", i, c]), ...C.L.map((c, i) => ["l", i, c])], cols: [...C.W.map((c, i) => ["w", i, c]), ...C.L.map((c, i) => ["l", i, c])]}; }
const keyOf = (rk, ri, ck, ci) => rk === "s" ? `s${ck}${ri}${ci}` : `lw${ri}${ci}`;     // sw / sl / lw blocks
function derived(C) {   // auto crosses: a tick crosses out the rest of its row and column inside its block; two ticks in a line clash
  const r = rec(C.id), n = C.S.length, ax = new Set(), clash = new Set();
  const tick = k => r.m[k] === 2;
  for (const b of ["sw", "sl", "lw"]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (!tick(b + i + j)) continue;
    for (let k = 0; k < n; k++) { if (k !== j) { const a = b + i + k; tick(a) ? clash.add(a).add(b + i + j) : ax.add(a); } if (k !== i) { const a = b + k + j; tick(a) ? clash.add(a).add(b + i + j) : ax.add(a); } }
  }
  return {ax: ST().auto ? ax : new Set(), clash};
}
function truthOf(C, k) {   // is this cell a tick in the real answer?
  const T = M(C).truth, b = k.slice(0, 2), i = +k[2], j = +k[3];
  return b === "sw" ? T.w[i] === j : b === "sl" ? T.l[i] === j : T.l.some((l, s) => l === i && T.w[s] === j);
}
function gridTab(C, flash) {
  const {n, rows, cols} = blocks(C), r = rec(C.id), {ax, clash} = derived(C);
  const W = Math.min($("#qd-body").clientWidth || 340, 420), head = 42, cell = Math.floor(Math.min(52, (W - head - 4) / (2 * n)));
  let h = `<div class="qd-grid" style="grid-template-columns:${head}px repeat(${2 * n},${cell}px);grid-auto-rows:${cell}px;grid-template-rows:${head}px">`;
  h += `<span></span>` + cols.map(([k, i, c]) => `<button class="qd-h" data-h="${k}${i}" aria-label="${esc(c.name)}">${c.icon}</button>`).join("");
  rows.forEach(([rk, ri, rc], y) => {
    h += `<button class="qd-h" data-h="${rk}${ri}" aria-label="${esc(rc.name)}">${rc.icon}</button>`;
    cols.forEach(([ck, ci, cc], x) => {
      if (rk === "l" && ck === "l") return h += `<span></span>`;
      const k = keyOf(rk, ri, ck, ci), v = r.m[k] || 0, cls = ["qd-c"];
      if (v === 2) cls.push("qv"); else if (v === 1) cls.push("qx"); else if (ax.has(k)) cls.push("qax");
      if (clash.has(k)) cls.push("qclash"); if (flash && flash.has(k)) cls.push("qbad"); if (r.hk && r.hk.includes(k) && v === 2) cls.push("qhint");
      if (x === n) cls.push("qbl"); if (y === n) cls.push("qbt");
      h += `<button class="${cls.join(" ")}" data-k="${k}" aria-label="${esc(rc.name)} and ${esc(cc.name)}: ${v === 2 ? "yes" : v === 1 || ax.has(k) ? "no" : "unknown"}">${v === 2 ? "✓" : v === 1 || ax.has(k) ? "✕" : ""}</button>`;
    });
  });
  h += `</div><div class="qd-legend">${[["Suspects", C.S], [C.labels.w + "s", C.W], ["Places", C.L]].map(([t, cs]) => `<b>${esc(t)}:</b> ${cs.map(c => `${c.icon} ${esc(c.name)}`).join(" · ")}`).join("<br>")}</div>
    <p class="qd-lead" style="margin-top:8px">Tap a square once for ✕ (not them), twice for ✓ (them). A ✓ crosses out the rest of its row and column.</p>
    <div class="qd-row"><button id="qd-auto">${ST().auto ? "Auto-cross: on" : "Auto-cross: off"}</button><button id="qd-clear">Clear grid…</button></div>`;
  $("#qd-body").innerHTML = h;
  $("#qd-body").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k, m = rec(C.id).m; m[k] = ((m[k] || 0) + 1) % 3; if (!m[k]) delete m[k]; save(); keepScroll(() => gridTab(C)); if (navigator.vibrate) navigator.vibrate(6); });
  $("#qd-body").querySelectorAll("[data-h]").forEach(b => b.onclick = () => SP.toast(b.getAttribute("aria-label")));
  $("#qd-auto").onclick = () => { ST().auto = !ST().auto; save(); keepScroll(() => gridTab(C)); };
  $("#qd-clear").onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = "Tap again to clear"; return; } rec(C.id).m = {}; rec(C.id).hk = []; save(); gridTab(C); };
}
function keepScroll(f) { const b = $("#qd-body"), y = b ? b.scrollTop : 0; f(); const b2 = $("#qd-body"); if (b2) b2.scrollTop = y; }

/* ---------- modals ---------- */
function modal(html) {
  closeModal();
  const o = document.createElement("div"); o.className = "qd-modal"; o.id = "qd-modal";
  o.innerHTML = `<div class="qd-sheet" role="dialog" aria-modal="true">${html}<button class="qd-x" data-back aria-label="Close">✕</button></div>`;
  box().appendChild(o); modalOn = true;
  o.onclick = e => { if (e.target === o) closeModal(); }; o.querySelector(".qd-x").onclick = closeModal;
  if (!reduced()) o.querySelector(".qd-sheet").animate([{transform: "translateY(20px)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 200, easing: "ease-out"});
  return o;
}
function closeModal() { const o = $("#qd-modal"); if (o) { const w = o.querySelector(".qd-hio"); if (w && w._hioStop) w._hioStop(); o.remove(); } modalOn = false; if (paused) { paused = false; HIO.cursor.pause(false); } }
let paused = false;
const sealed = C => C.clues.length - 1;   // the last clue of every case sits in the evidence box
function widgetModal(title, sub, run, then) {   // a lock / safe inside a modal; the cursor rests meanwhile (the nose is busy)
  modal(`<h3>${title}</h3><p class="qd-lead" style="text-align:center;margin:-4px 0 6px">${sub}</p><div class="qd-hio"></div>`);
  if (HIO.cursor.active || HIO.live()) { HIO.cursor.pause(true); paused = true; }
  run($("#qd-modal .qd-hio")).then(() => { if (!$("#qd-modal")) return; closeModal(); then(); });
}
function lockModal(C) {
  widgetModal("The evidence box", "Inside: the last clue of this case.", HIO.twist, () => { rec(C.id).open = 1; save(); tab = "clues"; render(); SP.toast(`Clue ${sealed(C) + 1} is out of the box.`); });
}
function drawer(i) {
  const C = CASES[i]; closeModal();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back>‹ Cases</button><span class="t">${esc(C.title)}</span></div>
    <div class="qd-stage"><h3>${esc(C.title)}</h3><p class="qd-lead" style="margin:0">${REG[C.region][1]} ${esc(C.place)} · ${esc(C.date)}</p><div class="qd-hio" style="margin-top:6px"></div></div>`;
  $("#qd-back").onclick = casebook;
  const w = $(".qd-stage .qd-hio"); HIO.cursor.pause(true);
  HIO.pull(w, {label: C.title}).then(() => { HIO.cursor.pause(false); if (cur !== i || !box()) return; rec(C.id).drawer = 1; save(); openCase(i); });
  const back = $("#qd-back"); back.onclick = () => { if (w._hioStop) w._hioStop(); HIO.cursor.pause(false); casebook(); };
}
function safeModal(C) {
  widgetModal("Spencer's safe", "The treasure is locked inside. Three numbers, found by feel.", HIO.dial, () => {
    const r = rec(C.id); if (!r.safe) { r.safe = 1; SP.gain(4, 5); SP.SND.coin(); } save(); reveal(lastAgain); SP.toast(`${C.art.name}: in your cabinet, polished. +5 acorns`); });
}
function howModal() {
  modal(`<h3>How it works</h3><p>${SP.hogI} Inspector Spencer is on the case. Each case is a real moment from history.</p>
    <p><b>1. Read the case file.</b> Suspects, things and places, each with little labels.</p>
    <p><b>2. Fill the grid with the clues.</b> Every suspect had exactly one thing and was in exactly one place. Mark ✕ for "no", ✓ for "yes".</p>
    <p><b>3. Accuse.</b> Who, with what, and where. Then read what really happened, and keep the case's treasure in your cabinet.</p>
    <p class="qd-lead">Wrong accusations and hints each cost a star. Stars earn acorns for Spencer.</p>
    <div class="qd-row"><button class="qd-go" id="qd-ok">On the case</button></div>`);
  $("#qd-ok").onclick = closeModal;
}
function liarModal() {
  modal(`<h3>New: statements</h3><p>From now on the suspects talk. <b>Everyone tells the truth, except the culprit, who always lies.</b></p>
    <p>Try a suspect as the culprit: if their statement turns out true, or someone else's turns out false, it wasn't them.</p>
    <div class="qd-row"><button class="qd-go" id="qd-ok">Got it</button></div>`);
  $("#qd-ok").onclick = closeModal;
}
function artModal(C) { modal(`<div class="qd-closed"><div class="big">${C.art.icon}</div><h2>${esc(C.art.name)}</h2></div><p style="text-align:center">${esc(C.art.text)}</p><p class="qd-lead" style="text-align:center">${esc(C.title)} · ${esc(C.place)}, ${esc(C.date)}</p>
  <div class="qd-row"><button class="qd-go" id="qd-read">Read the case again</button></div>`); $("#qd-read").onclick = () => { closeModal(); openCase(CASES.indexOf(C)); }; }
function hintModal() {
  const C = CASES[cur];
  modal(`<h3>Ask Spencer</h3><p class="qd-lead" style="text-align:center">Each hint costs a star on this case.</p>
    <div class="qd-row" style="flex-direction:column;align-items:stretch"><button id="qd-check">🔍 Check my grid for mistakes</button><button id="qd-fact">👃 Sniff out one fact</button></div>`);
  $("#qd-check").onclick = () => {
    const r = rec(C.id), bad = new Set(Object.entries(r.m).filter(([k, v]) => (v === 2) !== truthOf(C, k)).map(([k]) => k));
    r.hints++; save(); closeModal(); tab = "grid"; render(); gridTab(C, bad);
    SP.toast(bad.size ? `Spencer found ${bad.size} mistake${bad.size > 1 ? "s" : ""} (flashing red).` : "No mistakes so far. Carry on, inspector!");
  };
  $("#qd-fact").onclick = () => {
    const r = rec(C.id), T = M(C).truth, n = C.S.length, todo = [];
    for (let s = 0; s < n; s++) { if (r.m[`sw${s}${T.w[s]}`] !== 2) todo.push([`sw${s}${T.w[s]}`, `${C.S[s].name} had ${C.W[T.w[s]].name.replace(/^A /, "a ").replace(/^An /, "an ")}`]);
      if (r.m[`sl${s}${T.l[s]}`] !== 2) todo.push([`sl${s}${T.l[s]}`, `${C.S[s].name} was at ${C.L[T.l[s]].name.replace(/^The /, "the ").replace(/^A /, "a ").replace(/^An /, "an ")}`]); }
    closeModal(); if (!todo.length) return SP.toast("Spencer has nothing to add: your grid already says it all.");
    const culprit = M(C).culprit(T), safe = todo.filter(([k]) => +k[2] !== culprit), pick = (safe.length ? safe : todo)[Math.floor(Math.random() * (safe.length ? safe : todo).length)];
    r.m[pick[0]] = 2; r.hk = [...(r.hk || []), pick[0]]; r.hints++; save(); tab = "grid"; render(); SP.toast(`👃 ${pick[1]}.`);
  };
}
function accuseModal() {
  const C = CASES[cur], pick = {s: -1, w: -1, l: -1};
  const row = (k, cs) => `<div class="qd-pick" data-p="${k}">${cs.map((c, i) => `<button data-i="${i}"><span>${c.icon}</span>${esc(c.name)}</button>`).join("")}</div>`;
  modal(`<h3>Accuse</h3><p class="qd-lead" style="text-align:center">${esc(C.ask)}</p>
    <b>Who</b>${row("s", C.S)}<b>With what</b>${row("w", C.W)}<b>Where</b>${row("l", C.L)}
    <div class="qd-msg" id="qd-msg"></div><div class="qd-row"><button class="qd-go" id="qd-do" disabled>Accuse!</button></div>`);
  $("#qd-modal").querySelectorAll("[data-p]").forEach(g => g.querySelectorAll("button").forEach(b => b.onclick = () => {
    pick[g.dataset.p] = +b.dataset.i; g.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("#qd-do").disabled = Object.values(pick).some(v => v < 0); $("#qd-msg").textContent = "";
  }));
  $("#qd-do").onclick = () => {
    const T = M(C).truth, k = M(C).culprit(T), ok = pick.s === k && pick.w === T.w[k] && pick.l === T.l[k];
    if (!ok) { const r = rec(C.id); r.wrong++; save(); $("#qd-msg").textContent = NOPE[r.wrong % NOPE.length]; SP.SND.no();
      const sh = $("#qd-modal .qd-sheet"); if (sh && !reduced()) sh.animate([0, -8, 8, -5, 5, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 400}); return; }
    solve(C);
  };
}

/* ---------- solved: what really happened ---------- */
function solve(C) {
  const r = rec(C.id), first = !r.done, s = Math.max(1, 3 - r.wrong - r.hints);
  if (first) {
    r.done = s; r.at = Date.now();
    const acorns = s * (4 + 3 * C.level); r.paid = acorns;
    SP.S.best.myst = solved(); SP.S.fun = SP.clamp(SP.S.fun + 8);
    SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin();
    const cheer = !(SP.S.word && SP.S.word.set && SP.S.word.set.cheer === false);
    if (cheer && NET && NET.myHog && NET.connected) NET.cue("win");   // the real hedgehog: fanfare (not in quiet hours)
  }
  save(); closeModal(); SP.SND.level(); reveal(false); fall(C);
}
let lastAgain = false;
function reveal(again) {
  lastAgain = again;
  const C = CASES[cur], r = rec(C.id), next = CASES.findIndex((X, i) => i > cur && !(ST().c[X.id] || {}).done && unlocked(i));
  pill();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back>‹ Cases</button><span class="t">${esc(C.title)}</span></div><div class="qd-scroll">
    <div class="qd-closed"><div class="big">${again ? "📁" : SP.hogI}</div><h2>Case closed${again ? "" : "!"}</h2>
      <div class="stars">${"★".repeat(r.done)}<i>${"★".repeat(3 - r.done)}</i></div>${!again && r.paid ? `<p class="qd-lead">+${r.paid} acorns for Spencer</p>` : ""}</div>
    <div class="qd-art"><span class="e">${r.safe || !HIO ? C.art.icon : "🔐"}</span><div><b>${esc(C.art.name)}</b><br><small>${esc(C.art.text)}</small>${!r.safe && HIO ? `<br><button class="crack" id="qd-crack">Crack the safe to polish it (+5 acorns)</button>` : ""}</div></div>
    <h3>What really happened</h3>${C.truth.map(t => `<p>${esc(t)}</p>`).join("")}
    <h3>Did you know?</h3><ul class="qd-facts">${C.facts.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
    ${C.lang ? `<div class="qd-lang">${LANG[C.lang.code]}: <b>${esc(C.lang.word)}</b>${C.lang.say ? ` (${esc(C.lang.say)})` : ""} = ${esc(C.lang.means)}</div>` : ""}
    <div class="qd-row">${next >= 0 ? `<button class="qd-go" id="qd-next">Next case</button>` : ""}<button id="qd-again">Play it again</button><button id="qd-book">Casebook</button></div></div>`;
  $("#qd-back").onclick = casebook; $("#qd-book").onclick = casebook;
  const cb = $("#qd-crack"); if (cb) cb.onclick = () => safeModal(C);
  $("#qd-again").onclick = () => { r.m = {}; r.u = []; r.hk = []; save(); openCase(cur, "file"); };
  const nb = $("#qd-next"); if (nb) nb.onclick = () => openCase(next);
}
function fall(C) {
  if (reduced() || !box()) return;
  for (let k = 0; k < 18; k++) {
    const s = document.createElement("span"); s.className = "qd-fall"; s.textContent = [C.art.icon, "📜", "🔍", "✨", "🦔"][k % 5];
    s.style.left = Math.random() * 92 + "%"; box().appendChild(s);
    s.animate([{transform: "translateY(0) rotate(0)"}, {transform: `translateY(${box().clientHeight + 40}px) rotate(${Math.random() * 600 - 300}deg)`}],
      {duration: 1900 + Math.random() * 1300, delay: Math.random() * 500, easing: "cubic-bezier(.3,.1,.6,1)"}).onfinish = () => s.remove();
  }
}

/* ---------- start / stop / menu ---------- */
function start() { ST(); filter = "all"; casebook(); if (HIO) { HIO.begin("myst"); HIO.cursor.on(box()); setTimeout(() => { if (HIO.live() && !cur && box() && $(".qd-case")) casebook(); }, 2500); } }
function stop() { closeModal(); cur = null; if (HIO) { HIO.cursor.off(); HIO.end(); } }
function sub() { const n = solved(); return n >= CASES.length ? `all ${n} cases closed!` : n ? `${n} of ${CASES.length} closed · ★ ${stars()}` : `${CASES.length} real cases`; }
SP.EXT.myst = {title: "Quill & Dagger", noIntro: true, html: `<div class="qd" id="qd"></div>`, open: () => { SP.startGame("myst"); },
  start, stop, reward: () => 0, _t: {CASES, openCase, casebook, solve, truthOf, rec, accuse: () => accuseModal(), tab: t => { tab = t; render(); }, lock: i => lockModal(CASES[i]), safe: i => safeModal(CASES[i])}};
SP.section({title: "History mysteries", order: -1.8, sleepOk: true, note: () => "Real cases from history, from Rome to Delft to the Balkans. Inspector Spencer needs you.",
  items: () => [{id: "myst", name: "Quill & Dagger", icon: "i-qd", sub}]});
})();
