/* ============================================================================================================
   visit.js (v0.5.5) – Countdown to the next visit.
   Either phone sets the date (shared over the relay, newest wins). A pill on the home screen counts down; the sheet
   shows Spencer's suitcase, which fills up as the day comes closer (one more thing packed at 30, 21, 14, 10, 7, 5, 3,
   2 and 1 days). On the day the pill turns pink, Spencer cheers, and each phone that opens the app asks its own hedgehog
   to glow pink once (only when it's on the station and no nightlight is running).
   Relay: app/<me>/visit (retained) = {d: "YYYY-MM-DD" or "", t: when set}.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
if (!SP || !NET) return;
const LKEY = "spencer-visit-v1";
let V = {d: "", t: 0}; try { V = Object.assign(V, JSON.parse(localStorage.getItem(LKEY) || "{}")); } catch (e) {}
const keep = () => { try { localStorage.setItem(LKEY, JSON.stringify(V)); } catch (e) {} };
const them = () => NET.partner ? NET.name(NET.partner) : "your love";

/* ---------- dates (local days) ---------- */
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysLeft = () => { const d = parse(V.d); return d ? Math.round((d - today()) / 864e5) : null; };
const nice = s => { const d = parse(s); return d ? d.toLocaleDateString([], {weekday: "long", day: "numeric", month: "long"}) : ""; };

/* ---------- the suitcase: what's packed by how many days are left ---------- */
const PACK = [   // [days left ≤, name, svg drawn inside the open case (x 0-120, y 0-60)]
  [30, "a map of the way", `<rect x="8" y="30" width="30" height="22" rx="2" fill="#f3e6cf" transform="rotate(-8 23 41)"/><path d="M12 44 q8 -10 14 -2 t12 -6" stroke="#c8201a" stroke-width="2" fill="none" stroke-dasharray="3 2" transform="rotate(-8 23 41)"/>`],
  [21, "the warm scarf", `<path d="M40 46 q14 -10 30 0 q-14 8 -30 0z" fill="#c8201a"/><path d="M66 44 l4 12 M70 44 l6 10" stroke="#c8201a" stroke-width="4" stroke-linecap="round"/>`],
  [14, "acorn snacks", `<g fill="#b07a3c"><ellipse cx="88" cy="48" rx="6" ry="7"/><ellipse cx="100" cy="50" rx="6" ry="7"/></g><g fill="#6b4a2e"><path d="M81 44 q7 -7 14 0z"/><path d="M93 46 q7 -7 14 0z"/></g>`],
  [10, "a toothbrush", `<rect x="10" y="20" width="44" height="5" rx="2.5" fill="#3a8ad0" transform="rotate(12 32 22)"/><rect x="48" y="16" width="10" height="6" rx="1" fill="#fff" transform="rotate(12 32 22)"/>`],
  [7, "a photo of you two", `<rect x="58" y="14" width="26" height="22" rx="2" fill="#fff" stroke="#d8cdb6" transform="rotate(6 71 25)"/><g transform="rotate(6 71 25)"><circle cx="66" cy="24" r="4" fill="#d23a5c"/><circle cx="76" cy="24" r="4" fill="#d23a5c"/><path d="M62 25 L71 33 L80 25z" fill="#d23a5c"/></g>`],
  [5, "his little hat", `<path d="M92 34 q12 -22 24 0z" fill="#d23a2c"/><circle cx="100" cy="26" r="2" fill="#fff"/><circle cx="108" cy="29" r="2" fill="#fff"/><rect x="89" y="33" width="30" height="4" rx="2" fill="#f3e6cf"/>`],
  [3, "a charging cable", `<path d="M14 14 q20 16 4 26 t24 8" stroke="#2b2418" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="38" y="44" width="8" height="5" rx="1" fill="#8e8f91"/>`],
  [2, "a bag of hugs", `<path d="M48 12 q10 -8 20 0 l4 18 h-28z" fill="#e0a21a"/><path d="M53 22 q5 -5 10 0 q-5 6 -10 0z" fill="#d23a5c"/>`],
  [1, "Spencer's toothbrush too", `<rect x="84" y="6" width="26" height="4" rx="2" fill="#3ab88a" transform="rotate(-10 97 8)"/>`],
];
function suitcase(left) {
  const packed = PACK.filter(p => left !== null && left <= p[0]), closed = left !== null && left <= 0;
  const body = `<rect x="10" y="70" width="140" height="78" rx="12" fill="#b0643a"/><rect x="10" y="70" width="140" height="78" rx="12" fill="none" stroke="#8a4a26" stroke-width="3"/>
    <rect x="18" y="98" width="124" height="8" fill="#8a4a26" opacity=".5"/><rect x="66" y="58" width="28" height="14" rx="5" fill="none" stroke="#6b3a1e" stroke-width="5"/>
    <rect x="30" y="66" width="10" height="10" rx="2" fill="#e0a21a"/><rect x="120" y="66" width="10" height="10" rx="2" fill="#e0a21a"/>`;
  if (closed) return `<svg viewBox="0 0 160 160" style="width:150px;height:150px">${body}<path d="M64 120 q16 -18 32 0 q-16 18 -32 0z" fill="#ffd0dc"/><text x="80" y="140" text-anchor="middle" font-size="13" fill="#fff" font-weight="700">ready!</text></svg>`;
  return `<svg viewBox="0 0 160 160" style="width:150px;height:150px">
    <path d="M14 72 L26 14 Q28 8 34 8 H126 Q132 8 134 14 L146 72z" fill="#c9784a" stroke="#8a4a26" stroke-width="3"/>
    <path d="M30 64 L38 22 H122 L130 64z" fill="#e8c9a8"/>
    ${body}<g transform="translate(20 74)">${packed.map(p => p[2]).join("")}</g></svg>`;
}

/* ---------- sharing ---------- */
function setVisit(d) {
  V = {d, t: Date.now()}; keep();
  if (NET.me) NET.pub(`app/${NET.me}/visit`, V, {retain: true, qos: 1});
  if (d && window.SPENCER_PUSH) window.SPENCER_PUSH.notify(NET.partner, "visit", `${NET.name(NET.me)} set your next visit`, `${nice(d)}: Spencer starts packing!`);
  paint(true);
}
NET.sub(/^app\/(kalina|frank)\/visit$/, msg => {
  try { const m = JSON.parse(msg.toString()); if (m && m.t > (V.t || 0)) { V = {d: m.d || "", t: m.t}; keep(); paint(true); const b = $("#vs-body"); if (b) { b.innerHTML = sheetBody(); wire(); } } } catch (e) {}
});

/* ---------- the home pill ---------- */
let painted = "";
function paint(force) {
  const g = document.getElementById("visit-pill"); if (!g) return;
  const left = daysLeft(), key = V.d + "|" + left;
  if (!force && key === painted && g.firstChild) return;
  painted = key;
  if (left === null || left < 0) { g.innerHTML = ""; return; }
  const day = left === 0, txt = day ? "Together today!" : left === 1 ? "Tomorrow!" : `${left} days`, sub = day ? "" : "until we meet";
  const fill = Math.max(0, Math.min(1, PACK.filter(p => left <= p[0]).length / PACK.length));
  const w = Math.round(48 + Math.max(txt.length * (sub ? 4.900 : 5.500), sub.length * 3.700));      // v0.9.0: as wide as its words
  g.innerHTML = `<g transform="translate(${352 - w} 24)" style="cursor:pointer"><rect width="${w}" height="30" rx="15" fill="${day ? "#d23a5c" : "#1d1712"}" opacity="${day ? ".95" : ".78"}"/>
    <g transform="translate(9 7)"><rect x="0" y="4" width="20" height="13" rx="3" fill="#b0643a"/><rect x="7" y="1" width="6" height="4" rx="1.5" fill="none" stroke="#e8c9a8" stroke-width="1.5"/>
      <rect x="1.5" y="${(15.5 - 11 * fill).toFixed(1)}" width="17" height="${(11 * fill).toFixed(1)}" rx="1.5" fill="#ffd0dc" opacity=".85"/></g>
    <text x="36" y="${sub ? 12.5 : 19}" font-size="${sub ? 9 : 10}" font-weight="700" fill="#fff" font-family="Nunito,system-ui">${txt}</text>
    ${sub ? `<text x="36" y="22.5" font-size="7.5" fill="#d9cfbf" font-family="Nunito,system-ui">${sub}</text>` : ""}</g>`;
  g.firstChild.onclick = e => { e.stopPropagation(); sheet(); };
}
setInterval(() => { if (!document.hidden) paint(false); }, 1000);

/* ---------- on the day ---------- */
function theDay() {
  if (daysLeft() !== 0) return;
  const k = "spencer-visit-day", d = iso(today());
  let done = ""; try { done = localStorage.getItem(k) || ""; } catch (e) {}
  if (done === d + V.d) return;
  try { localStorage.setItem(k, d + V.d); } catch (e) {}
  setTimeout(() => { SP.toast(`Today you see ${them()}! Spencer packed everything.`); SP.blush && SP.blush(); }, 1500);
  const st = (NET.hogStatus || {})[NET.myHog] || {};
  if (NET.connected && NET.myHog && st.on && st.dock && !st.gl) NET.cmd(NET.myHog, "glow breathe 7 90 40 ff3c8c 0");   // pink breaths, until changed
}
NET.on("hogStatus", ({hog}) => { if (hog === NET.myHog) theDay(); });
setTimeout(theDay, 4000);

/* ---------- the sheet ---------- */
function sheetBody() {
  const left = daysLeft(), packed = PACK.filter(p => left !== null && left <= p[0]), next = PACK.find(p => left !== null && left > p[0]);
  const min = iso(today());
  const head = left === null || left < 0 ? `<p>When do you see each other next? Pick the day and Spencer starts packing. ${SP.esc(them())} sees it too.</p>`
    : left === 0 ? `<p style="font-size:20px;font-weight:700;color:#d23a5c">Today is the day!</p>`
    : `<p style="font-size:20px;font-weight:700;margin-bottom:2px">${left === 1 ? "Tomorrow!" : `${left} days to go`}</p><p style="opacity:.75;margin-top:0">${SP.esc(nice(V.d))}</p>`;
  return `${head}
    ${left !== null && left >= 0 ? `<div style="display:flex;gap:14px;align-items:center">${suitcase(left)}<div style="font-size:14px">
      ${packed.length ? `<b>Packed:</b><br>${packed.map(p => SP.esc(p[1])).join("<br>")}` : "<b>The suitcase is still empty.</b>"}
      ${next && left > 0 ? `<p style="opacity:.7;margin:8px 0 0">Next: ${SP.esc(next[1])} at ${next[0]} days.</p>` : ""}</div></div>` : ""}
    <label style="display:block;margin-top:14px;font-size:14px">Day of the visit<input type="date" id="vs-date" min="${min}" value="${SP.esc(V.d && left >= 0 ? V.d : "")}"
      style="font:inherit;font-size:16px;width:100%;padding:10px 12px;border-radius:14px;border:2px solid var(--line);background:var(--bg);color:var(--ink);margin-top:4px;min-height:48px;box-sizing:border-box"></label>
    <div class="row" style="margin-top:10px"><button id="vs-set" style="background:var(--red);color:#fff">Save</button>${V.d ? `<button id="vs-clear">Clear</button>` : ""}</div>`;
}
function wire() {
  const s = $("#vs-set"); if (s) s.onclick = () => { const v = $("#vs-date").value; if (!parse(v)) return SP.toast("Pick a day first."); setVisit(v); $("#vs-body").innerHTML = sheetBody(); wire(); SP.toast(`Saved: ${nice(v)}`); };
  const c = $("#vs-clear"); if (c) c.onclick = () => { setVisit(""); $("#vs-body").innerHTML = sheetBody(); wire(); };
}
function sheet() { SP.openSheet(SP.head("Next visit", "Spencer is packing") + `<div id="vs-body">${sheetBody()}</div>`); wire(); }

window.SPENCER_VISIT = {sheet, setVisit, daysLeft, V: () => V, paint};
})();
