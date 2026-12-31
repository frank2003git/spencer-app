/* ============================================================================================================
   question.js (v0.8.0): the question of the day (idea 2 of the big round).
   Both phones show the same question each day (questions.js; day 1 = 1 Jan 2027). You see each other's answer only once
   both have answered. "Sealed" is a promise of the app, not encryption: the answers are on the relay, readable with a login.
   Pass = no answer today; the other one's answer then stays closed. Open questions can still be answered for two weeks.
   Ask your own: it takes the first free day from tomorrow on and stays a surprise until then.
   Relay (one level deeper than the normal subscription, like the diary): app/<me>/qa/<YYYY-MM> retained =
     {v: 1, t, days: {"2027-01-01": {a: answer | p: 1 passed, t, q: the question as it was}}, ask: {"2027-01-04": {q, t} | {x: 1, t} taken back}}
   Only last, this and next month are fetched; the whole book when it's opened. Same entry known twice: the newest t wins.
   Home screen: a note hangs from the branch while today's question is open, and an envelope when answers are waiting.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, LIST = window.SPENCER_QUESTIONS, SPICY = window.SPENCER_SPICY, $ = s => document.querySelector(s);
const START = "2027-01-01", LATE = 14, MAX = 600, MAXQ = 160;
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-question" viewBox="0 0 24 24"><path d="M12 1v4" stroke="#a5533a" stroke-width="1.3"/><path d="M12 3.4 19 7v13.4a1.6 1.6 0 0 1-1.6 1.6H6.6A1.6 1.6 0 0 1 5 20.400V7z" fill="#fff3d6" stroke="#d9b877" stroke-width="1"/><circle cx="12" cy="7.200" r="1.100" fill="#a5533a"/><path d="M9.600 12.400q0-2.400 2.500-2.400 2.400 0 2.400 2.100 0 1.500-1.600 2.200-.9.5-.9 1.500" fill="none" stroke="#c8201a" stroke-width="1.700" stroke-linecap="round"/><circle cx="12" cy="18.300" r="1.100" fill="#c8201a"/></symbol>`);
const css = document.createElement("style"); css.textContent = `
.qa-q{position:relative;text-align:center;padding:30px 20px 24px;font-size:31px;line-height:36px;text-wrap:balance;white-space:normal}
.qa-q::before{content:"";position:absolute;top:11px;left:50%;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;background:#a5533a55}
.qa-q small.hot{color:#c8201a;font-weight:700}.qa-q small.hot::before{content:"";display:inline-block;width:11px;height:14px;margin-right:5px;vertical-align:-2px;background:#c8201a;clip-path:polygon(50% 0,64% 26%,86% 42%,100% 68%,84% 92%,50% 100%,16% 92%,0 68%,16% 44%,30% 54%,36% 24%)}
.qa-q small{display:block;font:500 13px/1.4 Nunito,system-ui;color:#8a7a58;margin-top:10px}
.sheet textarea.qa-in{display:block;width:100%;margin-top:12px;min-height:128px;resize:vertical;font:400 24px/31px "Hand","Segoe Print",cursive;color:#3a2e1c;background:#fffaf0;border:2px solid #ecdcb6;border-radius:18px;padding:12px 16px;user-select:text;-webkit-user-select:text}
.qa-in::placeholder{color:#8f8160}.qa-in:focus{outline:3px solid var(--red);outline-offset:1px}
.qa-two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 10px;text-align:center;font-size:14px}
.qa-two svg{width:min(100%,120px);display:block;margin:0 auto 6px}.qa-two .no{opacity:.45}
.qa-ans{margin-top:14px;padding:16px 20px 18px;font-size:25px;line-height:32px;user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}
.qa-ans b{display:block;font:600 13px/1.3 Nunito,system-ui;color:#a5533a;margin-bottom:6px}
.qa-both{perspective:1100px}.qa-ans.new{position:relative;transform-style:preserve-3d;animation:qaTurn 1.25s cubic-bezier(.45,.05,.25,1) both}.qa-ans.new::after{content:"";position:absolute;inset:0;border-radius:inherit;transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Ccircle cx='24' cy='24' r='22' fill='%23b9252c'/%3E%3Cpath d='M24 36c-17-10-12-22-6-22 3.500 0 6 2.500 6 5 0-2.500 2.500-5 6-5 6 0 11 12-6 22z' fill='%23ffd9dc'/%3E%3C/svg%3E") 50% 54%/46px 46px no-repeat,url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 60' preserveAspectRatio='none'%3E%3Cpath d='M0 60 42 26M100 60 58 26' stroke='%23d0ab66' vector-effect='non-scaling-stroke' stroke-width='2'/%3E%3Cpath d='M0 0 50 34 100 0z' fill='%23ecc98a' stroke='%23d0ab66' vector-effect='non-scaling-stroke' stroke-width='2'/%3E%3C/svg%3E") 0 0/100% 100% no-repeat,linear-gradient(160deg,#f0d7a4,#e6c587);box-shadow:0 5px 14px #0003}.qa-ans.new>*{animation:qaShow 1.25s step-end both}
@keyframes qaTurn{0%{transform:rotateY(180deg)}30%{transform:rotateY(180deg) translateZ(40px) scale(1.03)}100%{transform:none}}@keyframes qaShow{0%{visibility:hidden}62%{visibility:visible}}
.qa-go{background:var(--red);color:#fff;font-weight:600}.qa-row{display:block;width:100%;text-align:left;padding:11px 14px;margin-bottom:8px;min-height:52px}
.qa-row small{color:var(--soft);display:block}.qa-row b{font-weight:600}
#q-tag .sw{transform-origin:0 0;animation:qaSw 5s ease-in-out infinite}@keyframes qaSw{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@media (prefers-reduced-motion:reduce){#q-tag .sw,.qa-ans.new{animation:none}}`; document.head.appendChild(css);

/* ---------- days ---------- */
const pad = n => String(n).padStart(2, "0"), iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const D8 = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = D8(s); d.setDate(d.getDate() + n); return iso(d); };
const num = s => { const [y, m, d] = s.split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2027, 0, 1)) / 864e5); };
const mon = s => s.slice(0, 7), addM = (m, n) => { const [y, k] = m.split("-").map(Number); return iso(new Date(y, k - 1 + n, 1)).slice(0, 7); };
const nice = s => { const n = num(iso()) - num(s); return n === 0 ? "Today" : n === 1 ? "Yesterday" : D8(s).toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long", year: D8(s).getFullYear() === new Date().getFullYear() ? undefined : "numeric"}); };
const months = () => { const m = mon(iso()); return [addM(m, -1), m, addM(m, 1)]; };

/* ---------- what's stored ---------- */
const them = () => NET.partner ? NET.name(NET.partner) : "your love", E = SP.esc;
let me = "", D = null, ready = false, brandNew = false, settled = false;      // D = {mine: {month: doc}, theirs: {month: doc}, dirty: [months]}
const KEY = () => `spencer-qa-v1-${NET.me}`;
function load() {
  if (!NET.me) return false; if (me === NET.me && D) return true;
  me = NET.me; D = null; try { D = JSON.parse(localStorage.getItem(KEY()) || "null"); } catch (e) {}
  brandNew = !D; if (!D || !D.mine) D = {mine: {}, theirs: {}, dirty: []}; return true;
}
const store = () => { try { localStorage.setItem(KEY(), JSON.stringify(D)); } catch (e) {} };
const doc = (side, m) => D[side][m] || {days: {}, ask: {}};
function own(m) { const o = D.mine[m] = D.mine[m] || {days: {}, ask: {}}; o.days = o.days || {}; o.ask = o.ask || {}; if (!D.dirty.includes(m)) D.dirty.push(m); return o; }
const mine = d => load() ? doc("mine", mon(d)).days[d] : null, theirs = d => load() ? (doc("theirs", mon(d)).days || {})[d] : null;
const askOf = (side, d) => { const a = (doc(side, mon(d)).ask || {})[d]; return a && a.q ? a : null; };
/* Fridays and Saturdays are for the spicy list (day 1 was a Friday, that one stays the New Year question). "Something milder" swaps
   it on both phones: it's stored like a planned question with s: 1, as long as nobody has answered. */
const mild = d => LIST[((num(d) % LIST.length) + LIST.length) % LIST.length];
const listQ = d => { const n = num(d); return n > 0 && n % 7 < 2 ? SPICY[(2 * Math.floor(n / 7) + n % 7 - 1) % SPICY.length] : mild(d); };
const spicy = d => { const n = num(d); return n > 0 && n % 7 < 2 && SPICY.includes(question(d).q); };
function swap(d) { if (!load() || !spicy(d) || mine(d) || theirs(d)) return false; own(mon(d)).ask[d] = {q: mild(d), t: 1, s: 1}; store(); push(); after(); return true; }
/** the question of a day: as it was when somebody answered it, else one that one of you planned, else the list */
function question(d) {
  if (load()) {
    const a = askOf("mine", d), b = askOf("theirs", d), w = a && b ? (a.t <= b.t ? a : b) : a || b;
    const e = [mine(d), theirs(d)].filter(x => x && x.q).sort((x, y) => (x.t0 || x.t) - (y.t0 || y.t))[0];
    if (e) return {q: e.q, by: w && !w.s && w.q === e.q ? (w === a ? me : NET.partner) : ""};
    if (w) return {q: w.q, by: w.s ? "" : w === a ? me : NET.partner};
  }
  return {q: listQ(d), by: ""};
}
/** open: not answered by me · wait: my turn is done · both · passed (me) · theypass */
function state(d) { const m = mine(d), t = theirs(d); return !m ? "open" : m.p ? "passed" : !t ? "wait" : t.p ? "theypass" : "both"; }
const seen = () => SP.S.qaSeen = SP.S.qaSeen || [];
const recent = () => { const out = [], t = iso(); for (let i = 0; i < LATE; i++) { const d = plus(t, -i); if (d < START) break; out.push(d); } return out; };
const fresh = () => load() ? recent().filter(d => state(d) === "both" && !seen().includes(d)) : [];
const stillOpen = () => load() ? recent().slice(1).filter(d => state(d) === "open") : [];

/* ---------- answering ---------- */
function put(d, e) {
  const old = mine(d), was = state(d); own(mon(d)).days[d] = Object.assign({t: Date.now(), t0: old && (old.t0 || old.t) || Date.now(), q: question(d).q}, e);
  store(); push(); try { localStorage.removeItem("spencer-qa-draft-" + d); } catch (x) {}
  if (e.p) return after();
  if (was === "open") SP.gain(4, 8);
  const now = state(d), P = window.SPENCER_PUSH;
  if (now === "both") {
    NET.cmd(NET.partnerHog, "cue letter 80 80"); if (P) P.notify(NET.partner, "question", "Your answers are open", spicy(d) ? "Read them when you're alone." : question(d).q); done(d);   // a spicy question never shows on a lock screen
  } else if (was === "open" && P) P.notify(NET.partner, "question", `${NET.name(me)} answered ${d === iso() ? "today's question" : "a question"}`, "Your turn: you can read it once you've answered too.");
  after();
}
const done = d => { if (d === iso() && window.SPENCER_DIARY && SPENCER_DIARY.mark) SPENCER_DIARY.mark("qa"); };
function after() { paint(true); const b = $("#qa-body"); if (b && SP.sheet.classList.contains("on")) draw(); }

/* ---------- your own questions ---------- */
function freeDay(from) { let d = from || plus(iso(), 1); if (d <= START) d = plus(START, 1); const end = addM(mon(iso()), 2);
  while (mon(d) < end) { if (!askOf("mine", d) && !askOf("theirs", d) && !theirs(d)) return d; d = plus(d, 1); } return ""; }
const planned = () => { const t = iso(), out = []; if (load()) for (const m of months()) for (const d in doc("mine", m).ask || {}) if (d > t && askOf("mine", d)) out.push(d); return out.sort(); };
function ask(q) { const d = freeDay(); if (!d) return ""; own(mon(d)).ask[d] = {q, t: Date.now()}; store(); push(); return d; }
function unask(d) { own(mon(d)).ask[d] = {x: 1, t: Date.now()}; store(); push(); }
function clash(m) {       // both planned the same day at the same time: the later one moves on
  for (const d of Object.keys(doc("mine", m).ask || {})) { const a = askOf("mine", d), b = askOf("theirs", d);
    if (a && b && d > iso() && (b.t < a.t || (b.t === a.t && NET.partner < me))) { const n = freeDay(d); if (n) { own(mon(n)).ask[n] = {q: a.q, t: a.t}; own(m).ask[d] = {x: 1, t: Date.now()}; store(); push(); } } }
}

/* ---------- to and from the relay ---------- */
function push() {
  if (!ready || !NET.connected || !load()) return false;
  for (const m of D.dirty.slice()) if (D.mine[m] && NET.pub(`app/${me}/qa/${m}`, {v: 1, t: Date.now(), days: D.mine[m].days, ask: D.mine[m].ask}, {retain: true, qos: 1})) D.dirty = D.dirty.filter(x => x !== m);
  store(); return true;
}
const newest = (a, b) => { for (const k in b || {}) if (b[k] && (!a[k] || b[k].t > a[k].t)) a[k] = b[k]; return a; };
NET.sub(/^app\/(kalina|frank)\/qa\/\d{4}-\d\d$/, (msg, s, parts) => {
  if (!load()) return; let d = null; try { d = JSON.parse(msg.toString()); } catch (e) { return; } if (!d || typeof d.days !== "object") return;
  const m = parts[3], t = iso();
  if (parts[1] === me) { const o = D.mine[m] = D.mine[m] || {days: {}, ask: {}}; newest(o.days = o.days || {}, d.days); newest(o.ask = o.ask || {}, d.ask); }
  else {
    const o = D.theirs[m] || {days: {}}, news = Object.keys(d.days).filter(k => k <= t && !(o.days || {})[k]);
    if (o.t && d.t < o.t) return; D.theirs[m] = {t: d.t, days: d.days, ask: d.ask || {}}; clash(m);
    if (settled) for (const k of news) { const st = state(k);
      if (st === "both") { SP.toast("Your answers are open!"); SP.blush(2500); SP.SND.level(); done(k); } else if (st === "open" && !d.days[k].p && k === t) SP.toast(`${them()} answered today's question.`); }
  }
  store(); after();
});
let readyT = 0;
NET.on("connect", () => {
  if (!load()) return; clearTimeout(readyT); for (const m of months()) NET.subscribeExtra(`app/+/qa/${m}`);
  // like the diary: publish only once the kept months had time to arrive
  readyT = setTimeout(() => { ready = settled = true; push(); after(); }, ready ? 1500 : brandNew ? 9000 : 4000);
});
NET.on("close", () => clearTimeout(readyT));

/* ---------- drawings ---------- */
const envelope = (seal, cls = "") => `<svg viewBox="0 0 120 84" class="${cls}" aria-hidden="true"><rect x="3" y="4" width="114" height="76" rx="8" fill="${seal ? "#f0d7a4" : "none"}" stroke="#d9b877" stroke-width="2.500" ${seal ? "" : `stroke-dasharray="6 6"`}/>
  ${seal ? `<path d="M4 76 48 42M116 76 72 42" stroke="#d9b877" stroke-width="2"/><path d="M4 8 60 52 116 8" fill="#ecc98a" stroke="#d9b877" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="48" r="13" fill="#b9252c"/><path d="M60 55c-10-6-7-13-3.500-13 2 0 3.500 2 3.500 3 0-1 1.500-3 3.500-3 3.500 0 6.500 7-3.500 13z" fill="#ffd9dc"/>` : `<text x="60" y="54" text-anchor="middle" font-size="32" fill="#d9b877" font-family="Hand,cursive">?</text>`}</svg>`;
let painted = "";
function paint(force) {     // the note on the branch
  const g = document.getElementById("q-tag"); if (!g) return; const t = iso(), n = t >= START && load() ? fresh().length : 0, st = t >= START && load() ? state(t) : "";
  const k = n ? "env" : st === "open" ? (theirs(t) && !theirs(t).p ? "ask+" : "ask") : ""; if (!force && k === painted && !!g.firstChild === !!k) return; painted = k;
  if (!k) { g.innerHTML = ""; return; }
  g.innerHTML = `<g transform="translate(226 -170)" role="button" tabindex="0" aria-label="${n ? "Your answers are open" : "Question of the day"}" style="cursor:pointer"><g class="sw"><rect x="-32" y="-6" width="64" height="96" fill="transparent"/><path d="M0 0V26" stroke="#a5533a" stroke-width="1.600"/>
    ${n ? `<g transform="translate(-27 24) scale(.45)">${envelope(true).replace(/<\/?svg[^>]*>/g, "")}</g>`
      : `<path d="M0 20 19 32V72a5 5 0 0 1-5 5H-14a5 5 0 0 1-5-5V32z" fill="#fff3d6" stroke="#d9b877" stroke-width="1.500"/><circle cy="31" r="2.600" fill="#a5533a"/><text y="64" text-anchor="middle" font-size="33" font-weight="700" fill="#c8201a" font-family="Hand,cursive">?</text>${k === "ask+" ? `<circle cx="17" cy="73" r="9" fill="#b9252c"/><path d="M17 78c-7-4-5-9-2.500-9 1.400 0 2.500 1.400 2.500 2 0-.6 1.100-2 2.500-2 2.500 0 4.500 5-2.500 9z" fill="#ffd9dc"/>` : ""}`}</g></g>`;
  const b = g.firstChild; const go = () => sheet(fresh()[0]);   // an envelope opens its answers, the note opens today's question
  b.onclick = e => { e.stopPropagation(); go(); }; b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
}
setInterval(() => { if (!document.hidden) paint(false); }, 1500);

/* ---------- the sheet ---------- */
let day = "", opened = "";
function sheet(d) {
  const f = fresh(); day = d || (f.length && state(iso()) !== "open" ? f[0] : iso());
  const h = day === iso() ? "Question of the day" : nice(day);
  SP.openSheet(SP.head(h, day === iso() ? E(D8(day).toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long"})) : "") + `<div id="qa-body"></div>`, ((x) => () => sheet(x))(day)); draw();
}
const paperQ = d => { const q = question(d); return `<div class="paper qa-q">${E(q.q)}${q.by ? `<small>asked by ${q.by === me ? "you" : E(them())}</small>` : spicy(d) ? `<small class="hot">a spicy one</small>` : ""}</div>`; };
const answer = (who, e, cls) => `<div class="paper qa-ans ${cls || ""}"><b>${E(who)}</b>${E(e.a)}</div>`;
function draw() {
  const b = $("#qa-body"); if (!b) return; const d = day;
  const keepText = $("#qa-in") && $("#qa-in").dataset.d === d ? $("#qa-in") : null;
  if (keepText && document.activeElement === keepText && !["both"].includes(state(d))) { const s = $("#qa-they"); if (s) s.textContent = they(d); return; }   // never redraw under her typing
  if (iso() < START) { b.innerHTML = `<div class="paper qa-q">The first question comes on 1 January.<small>From then on there's a new one every day, the same for both of you.</small></div>${foot(true)}`; return wire(); }
  if (!load()) { b.innerHTML = paperQ(d) + `<p style="margin-top:14px">Connect the app once to answer together.</p>`; return; }
  const st = state(d), m = mine(d), t = theirs(d); let h = paperQ(d);
  if (st === "open" || (b.dataset.edit === d && st !== "both")) {
    let dr = ""; try { dr = localStorage.getItem("spencer-qa-draft-" + d) || ""; } catch (e) {}
    h += `<textarea id="qa-in" class="qa-in" data-d="${d}" maxlength="${MAX}" aria-label="Your answer" placeholder="Your answer…">${E(dr || (m && m.a) || "")}</textarea>
      <p id="qa-they" style="font-size:14px;margin:8px 2px 12px" aria-live="polite">${E(they(d))}</p>
      <div class="row"><button class="qa-go" id="qa-send">${m && m.a ? "Save" : "Seal my answer"}</button>${m ? `<button id="qa-back">Cancel</button>` : `<button id="qa-pass">Pass</button>`}${!m && !theirs(d) && spicy(d) ? `<button id="qa-mild">Something milder</button>` : ""}</div>`;
  } else if (st === "wait") h += `<div class="qa-two"><div>${envelope(true)}You</div><div class="no">${envelope(false)}${E(them())}</div></div>
      <p style="text-align:center">Sealed. Both open as soon as ${E(them())} has answered.</p>${answer("You wrote", m)}<div class="row" style="margin-top:12px"><button id="qa-edit">Change it</button></div>`;
  else if (st === "both") h += seen().includes(d) ? `<div class="qa-both">` + answer("You", m, opened === d ? "new" : "") + answer(them(), t, opened === d ? "new" : "") + `</div>`
      : `<div class="qa-two"><div>${envelope(true)}You</div><div>${envelope(true)}${E(them())}</div></div><div class="row" style="justify-content:center"><button class="qa-go" id="qa-open">Open both</button></div>`;
  else if (st === "passed") h += `<p style="margin-top:14px">You passed on this one.${t && t.a ? ` ${E(them())}'s answer stays closed.` : ""}</p><div class="row"><button id="qa-edit">Answer after all</button></div>`;
  else h += answer("You wrote", m) + `<p style="margin-top:12px">${E(them())} passed on this one.</p>`;
  const again = b.dataset.d === d; b.innerHTML = h + foot(d === iso()); if (again) { const q = b.querySelector(".qa-q"); if (q) q.style.animation = "none"; } b.dataset.d = d; wire();   // the question itself only slides in once
}
const they = d => { const t = theirs(d); return !t ? `${them()} hasn't answered yet.` : t.p ? `${them()} passed on this one.` : `${them()} has answered. You can read it once you've answered too.`; };
const line = (d, sub) => `<button class="qa-row" data-qd="${d}"><b>${E(question(d).q)}</b><small>${E(nice(d))}${sub ? " · " + sub : ""}</small></button>`;
function foot(main) {
  if (!main) return ""; const f = iso() >= START ? fresh().filter(d => d !== day) : [], o = iso() >= START ? stillOpen() : [];
  return (f.length ? `<h3>New answers</h3>${f.map(d => line(d, "open them")).join("")}` : "") + (o.length ? `<h3>Still open</h3>${o.slice(0, 4).map(d => line(d, theirs(d) && theirs(d).a ? E(them()) + " answered" : "")).join("")}` : "")
    + `<div class="row" style="margin-top:20px">${iso() >= START ? `<button id="qa-book">Our book</button>` : ""}<button id="qa-ask">Ask your own</button></div>`;
}
function wire() {
  const b = $("#qa-body"), d = day, on = (s, f) => { const x = b.querySelector(s); if (x) x.onclick = f; }, ta = $("#qa-in");
  b.querySelectorAll("[data-qd]").forEach(x => x.onclick = () => sheet(x.dataset.qd));
  if (ta) ta.oninput = () => { try { localStorage.setItem("spencer-qa-draft-" + d, ta.value); } catch (e) {} };
  on("#qa-send", () => { const a = ta.value.trim().slice(0, MAX); if (!a) return SP.toast("Write something first."); b.dataset.edit = ""; ta.blur(); ta.remove(); const both = theirs(d) && theirs(d).a; put(d, {a});
    SP.blush(); if (!NET.connected) SP.toast("Kept on this phone. It goes out when you're connected."); else SP.toast(both ? "Your answers are open!" : `Sealed. ${them()} can't read it yet.`); });
  on("#qa-pass", () => { ta.remove(); put(d, {p: 1}); });
  on("#qa-mild", () => { ta.remove(); try { localStorage.removeItem("spencer-qa-draft-" + d); } catch (e) {} if (swap(d)) SP.toast("Swapped, on both phones."); else draw(); });
  on("#qa-edit", () => { b.dataset.edit = d; draw(); const x = $("#qa-in"); if (x) x.focus(); });
  on("#qa-back", () => { b.dataset.edit = ""; ta.remove(); try { localStorage.removeItem("spencer-qa-draft-" + d); } catch (e) {} draw(); });
  on("#qa-open", () => { const s = seen(); s.push(d); if (s.length > 60) s.splice(0, s.length - 60); SP.save(); opened = d; SP.SND.level(); SP.blush(3000); SP.setFace("happy", 2000); draw(); paint(true); opened = ""; });
  on("#qa-book", book); on("#qa-ask", askSheet);
}

/* ---------- the book ---------- */
let bookT = 0;
function bookDays() { const s = new Set(), t = iso(); if (load()) for (const side of ["mine", "theirs"]) for (const m in D[side]) for (const d in D[side][m].days || {}) if (d <= t) s.add(d); return [...s].sort().reverse().filter(d => state(d) === "both"); }
function book() {
  if (NET.connected && load()) { NET.subscribeExtra("app/+/qa/+"); clearTimeout(bookT); bookT = setTimeout(() => { NET.unsubscribeExtra("app/+/qa/+"); const x = $("#qa-pages"); if (x) x.innerHTML = pages(); }, 6000); }
  SP.openSheet(SP.head("Our book", "Every question you both answered") + `<div id="qa-pages">${pages()}</div>`, book);
}
function pages() {
  const l = bookDays(); if (!l.length) return `<p>Still empty. The first page comes when you've both answered a question.</p>`;
  let last = ""; return l.map(d => { const m = D8(d).toLocaleDateString("en-GB", {month: "long", year: "numeric"}), h = m === last ? "" : `<h3>${E(last = m)}</h3>`;
    return h + (seen().includes(d) || !fresh().includes(d) ? `<div class="paper" style="margin-bottom:12px;padding:16px 20px;font-size:23px;line-height:29px;animation:none;user-select:text;-webkit-user-select:text"><span class="when">${E(nice(d))}</span><span style="font-weight:700">${E(question(d).q)}</span>\n<span style="color:#a5533a">You:</span> ${E(mine(d).a)}\n<span style="color:#a5533a">${E(them())}:</span> ${E(theirs(d).a)}</div>`
      : `<p>${E(nice(d))}: still sealed. Open it on its own page first.</p>`); }).join("");
}

/* ---------- ask your own ---------- */
function askSheet() {
  const p = planned();
  SP.openSheet(SP.head("Ask your own", `${E(SP.S.name)} saves it for the first free day. ${E(them())} sees it then, and so do you.`) + `<div id="qa-own"><label for="qa-new">Your question</label>
    <textarea id="qa-new" class="qa-in" style="min-height:96px;margin-top:4px" maxlength="${MAXQ}" placeholder="What would you like to know?"></textarea>
    <div class="row" style="margin-top:12px"><button class="qa-go" id="qa-plan">Plan it</button></div>
    ${p.length ? `<h3>Planned by you</h3>${p.map(d => `<div class="row" style="margin-bottom:8px;flex-wrap:nowrap"><div style="flex:1"><b style="font-weight:600">${E(askOf("mine", d).q)}</b><br><small style="color:var(--soft)">${E(nice(d))}</small></div><button data-un="${d}">Take back</button></div>`).join("")}` : ""}</div>`, askSheet);
  $("#qa-plan").onclick = () => { if (!load()) return SP.toast("Connect the app once first."); const q = $("#qa-new").value.trim().slice(0, MAXQ); if (q.length < 3) return SP.toast("Write a question first.");
    const d = ask(q); if (!d) return SP.toast("All days are full. Try again next month."); askSheet(); SP.toast(`Planned for ${nice(d)}.`); };
  SP.sheet.querySelectorAll("[data-un]").forEach(b => b.onclick = () => { unask(b.dataset.un); askSheet(); });
}

const sub = () => { const t = iso(); if (t < START) return "starts on 1 January"; if (!load()) return "one for both of you"; if (fresh().length) return "your answers are open";
  const s = state(t); return s === "open" ? (theirs(t) && theirs(t).a ? E(them()) + " has answered" : "today's question") : s === "wait" ? "waiting for " + E(them()) : "answered"; };
SP.EXT.question = {title: "Question of the day", open: () => sheet(), noIntro: true};
window.SPENCER_QUESTION = {sheet, sub, state, question, mine, theirs, fresh, stillOpen, spicy, swap, ask, unask, freeDay, planned, put, book, push, paint, D: () => D, iso, num, card: () => ({id: "question", name: "Question", icon: "i-question", sub}), get ready() { return ready; }};
load();
})();
