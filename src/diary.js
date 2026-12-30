/* ============================================================================================================
   diary.js (v0.7.0) – Spencer's diary, the quiet part: he remembers what happened each day, for a book later.
   Per day only sweet facts and totals: boops, records, catches, solved cases, lessons, letters (how many), the weather in
   both cities. No times of day, no text of letters or answers. Settings › Spencer shows what he noted today and has the switch.
   How: after every save the new state is compared with the last one, and what grew is added to today. So no game has to know
   about the diary. A state that arrives from elsewhere (cloud, another phone, "Earlier days", "Start over") only moves the
   starting point and is never counted.
   Storage: this phone + app/<me>/diary/<YYYY-MM> (retained, one message a month = {v, t, days: {"30": {…}}, hn}). A level
   deeper than the app's normal subscription: only my own current and previous month are fetched.
   Day fields: b boops in the app · hm / hp boops + hugs with the real hedgehogs (mine / the other's) · ml [sent, received]
   letters · lv level reached · km ridden · g {game: times finished} · r {game: new record} · fc fish caught · fn new kinds ·
   fr {kind: record kg} · c cases solved · hh gardens solved · w word of the day found · ls {course: lessons} · bt full baths ·
   o things earned or bought · qa 1 = both answered the question of the day · d duels [won, lost] · x {e, s} weather [code, high] Enschede / Sofia · v 1 = together that day
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET;
const pad = n => String(n).padStart(2, "0"), ym = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const thisM = () => ym(new Date()), prevM = () => { const d = new Date(); return ym(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };
const KEY = () => `spencer-diary-v1-${NET.me}`;
let me = "", D = null, last = null, ref = null, ready = false, brandNew = false, dirty = new Set(), pubT = 0, queue = [];

function load() {
  if (!NET.me) return false; if (me === NET.me && D) return true;
  me = NET.me; D = null; try { D = JSON.parse(localStorage.getItem(KEY()) || "null"); } catch (e) {}
  brandNew = !D; if (!D || !D.months) D = {months: {}, hn: {}}; D.hn = D.hn || {}; return true;
}
const store = () => { try { localStorage.setItem(KEY(), JSON.stringify(D)); } catch (e) {} };
const on = () => !SP.S.diaryOff;
function entry(date) {      // null for anything older than last month: those months aren't loaded here and must not be overwritten
  const m = ym(date); if (m !== thisM() && m !== prevM()) return null;
  const M = D.months[m] = D.months[m] || {days: {}}, k = String(date.getDate()); dirty.add(m); return M.days[k] = M.days[k] || {};
}

/* ---------- what grew since the last save ---------- */
const num = x => +x || 0, clone = x => JSON.parse(JSON.stringify(x));
function sum(S) {
  const ls = {}, fish = {}, du = Object.values(S.duels || {}), W = (S.word || {}).st || {};
  for (const k in S.lang || {}) ls[k] = num(S.lang[k] && S.lang[k].lessons);
  for (const k in (S.fish || {}).c || {}) fish[k] = S.fish.c[k].slice(0, 2);
  return {b: num(S.boops), lv: num(S.lvl), km: num(S.rideKm), bt: num((S.bath || {}).fulls), w: num(W.won), best: clone(S.best || {}), ls, fish,
    c: Object.entries((S.myst || {}).c || {}).filter(([, r]) => r && r.done).map(([k]) => k), o: (S.owned || []).slice(),
    d: [du.reduce((n, x) => n + num(x.w), 0), du.reduce((n, x) => n + num(x.l), 0)]};
}
const COUNTS = {homes: "hh"}, NOREC = ["myst", "homes", "word", "memory"];
function add(e, k, n) { if (n > 0) { e[k] = +(num(e[k]) + n).toFixed(1); return true; } return false; }
function put(e, k, v) { const a = e[k] = e[k] || []; if (!a.includes(v)) a.push(v); return true; }
function compare(a, b, e) {      // a = before, b = now, e = today
  let hit = false; const h = x => { if (x) hit = true; };
  h(add(e, "b", b.b - a.b)); h(add(e, "km", b.km - a.km)); h(add(e, "bt", b.bt - a.bt)); if (b.w > a.w) { e.w = 1; hit = true; }
  if (b.lv > a.lv) { e.lv = b.lv; hit = true; }
  for (const g in b.best) { const n = num(b.best[g]), p = num(a.best[g]); if (n <= p) continue;
    if (COUNTS[g]) h(add(e, COUNTS[g], n - p)); else if (!NOREC.includes(g)) { (e.r = e.r || {})[g] = Math.round(n); hit = true; } }
  for (const k in b.ls) { const n = b.ls[k] - num(a.ls[k]); if (n > 0) { e.ls = e.ls || {}; h(add(e.ls, k, n)); } }
  for (const k in b.fish) { const [n, kg] = b.fish[k], p = a.fish[k]; if (n <= (p ? p[0] : 0)) continue;
    h(add(e, "fc", n - (p ? p[0] : 0))); if (!p) h(put(e, "fn", k)); if (!p || kg > p[1]) { (e.fr = e.fr || {})[k] = kg; } }
  for (const k of b.c) if (!a.c.includes(k)) h(put(e, "c", k));
  for (const k of b.o) if (!a.o.includes(k)) h(put(e, "o", k));
  if (b.d[0] > a.d[0] || b.d[1] > a.d[1]) { const d = e.d || [0, 0]; e.d = [d[0] + Math.max(0, b.d[0] - a.d[0]), d[1] + Math.max(0, b.d[1] - a.d[1])]; hit = true; }
  return hit;
}
const rebase = () => { ref = SP.S; last = sum(SP.S); };
function look() {
  if (!load()) return; const S = SP.S;
  if (!last || S !== ref || !on()) return rebase();                  // a different state object = it came from elsewhere
  const now = sum(S); if (now.b < last.b || now.lv < last.lv) return rebase();
  const e = {}; if (compare(last, now, e)) { const t = entry(new Date()); if (t) grow(t, e); changed(); }
  last = now;
}
/** add the small entry e to day t */
function grow(t, e) {
  for (const k in e) { const v = e[k];
    if (k === "lv" || k === "w") t[k] = Math.max(num(t[k]), v);
    else if (typeof v === "number") add(t, k, v);
    else if (k === "d") t.d = [num((t.d || [])[0]) + v[0], num((t.d || [])[1]) + v[1]];
    else if (Array.isArray(v)) v.forEach(x => put(t, k, x));
    else { const o = t[k] = t[k] || {}; for (const j in v) if (k === "ls" || k === "g") add(o, j, v[j]); else o[j] = Math.max(num(o[j]), v[j]); } }
}
/** the same day known in two places: keep the most of both */
function merge(t, e) {
  for (const k in e) { const v = e[k];
    if (typeof v === "number") t[k] = Math.max(num(t[k]), v);
    else if (k === "d" || k === "ml") t[k] = [0, 1].map(i => Math.max(num((t[k] || [])[i]), num(v[i])));
    else if (Array.isArray(v)) v.forEach(x => put(t, k, x));
    else { const o = t[k] = t[k] || {}; for (const j in v) o[j] = Array.isArray(v[j]) ? v[j] : Math.max(num(o[j]), num(v[j])); } }
}
const setS0 = SP.setS; SP.setS = n => { const r = setS0(n); if (load()) rebase(); return r; };
SP.SAVE_HOOKS.push(look);
SP.END_HOOKS.push(id => { if (!load() || !on()) return; const t = entry(new Date()); if (t) { t.g = t.g || {}; add(t.g, id, 1); changed(); } });

/* ---------- things that don't live in the save ---------- */
function hogEvent({hog, e}) {        // every hedgehog counts its own boops and hugs (n), also while no phone was open
  if (!load() || !e || !+e.n) return; if (!ready) return void queue.push({hog, e});
  const n = +e.n, p = D.hn[hog]; if (p === n) return; D.hn[hog] = n; dirty.add(thisM());
  if (p !== undefined && n > p && n - p < 1000 && on()) { const t = entry(e.t ? new Date(Math.min(Date.now(), e.t * 1000)) : new Date()); if (t) add(t, hog === NET.myHog ? "hm" : "hp", n - p); }
  changed();
}
NET.on("hogEvent", hogEvent);
NET.sub(/^app\/(kalina|frank)\/mail$/, (m, s, parts) => {      // letters carry their own date: count them per day, never the text
  if (!load() || !on()) return; let d = null; try { d = JSON.parse(m.toString()); } catch (e) { return; }
  if (!d || !Array.isArray(d.notes)) return; const i = parts[1] === NET.me ? 0 : 1, per = {};
  for (const n of d.notes) if (n && n.at) { const x = new Date(n.at), k = `${ym(x)}|${x.getDate()}`; per[k] = per[k] || {x, n: 0}; per[k].n++; }
  for (const k in per) { const t = entry(per[k].x); if (!t) continue; const ml = t.ml || [0, 0]; if (per[k].n > ml[i]) { ml[i] = per[k].n; t.ml = ml; changed(); } }
});
function around() {                  // the weather of today in both cities, and whether it's a day together
  if (!load() || !on()) return; const W = window.SPENCER_WEATHER && SPENCER_WEATHER.W(), V = window.SPENCER_VISIT, now = new Date();
  if (W && W.c && Date.now() - W.t < 36e5) { const x = {e: [W.c.frank.code, Math.round(W.c.frank.hi)], s: [W.c.kalina.code, Math.round(W.c.kalina.hi)]}, M = D.months[thisM()], old = M && M.days[now.getDate()];
    if (!old || JSON.stringify(old.x) !== JSON.stringify(x)) { const t = entry(now); if (t) { t.x = x; changed(); } } }
  if (V && V.daysLeft() === 0) { const t = entry(now); if (t && !t.v) { t.v = 1; changed(); } }
}
setInterval(() => { if (!document.hidden) around(); }, 60000); setTimeout(around, 9000);

/* ---------- to and from the relay ---------- */
function changed() { store(); if (!pubT) pubT = setTimeout(push, 90000); }
function push() {
  clearTimeout(pubT); pubT = 0; if (!ready || !NET.connected || !load()) return;
  for (const m of [...dirty]) { const M = D.months[m]; if (!M) { dirty.delete(m); continue; }
    if (NET.pub(`app/${me}/diary/${m}`, {v: 1, t: Date.now(), days: M.days, hn: m === thisM() ? D.hn : undefined}, {retain: true, qos: 1})) dirty.delete(m); }
}
NET.sub(/^app\/(kalina|frank)\/diary\/\d{4}-\d\d$/, (m, s, parts) => {
  if (parts[1] !== NET.me || !load()) return; let d = null; try { d = JSON.parse(m.toString()); } catch (e) { return; } if (!d || !d.days) return;
  const M = D.months[parts[3]] = D.months[parts[3]] || {days: {}}, before = JSON.stringify(M.days);
  for (const k in d.days) merge(M.days[k] = M.days[k] || {}, d.days[k]);
  for (const h in d.hn || {}) D.hn[h] = Math.max(num(D.hn[h]), num(d.hn[h]));
  if (JSON.stringify(M.days) !== before) store();
});
let readyT = 0;
NET.on("connect", () => {
  if (!load()) return; clearTimeout(readyT);
  NET.subscribeExtra(`app/${me}/diary/${thisM()}`); NET.subscribeExtra(`app/${me}/diary/${prevM()}`);
  // publish only after the kept months had time to arrive (longer on a phone that knows nothing yet), so they're never overwritten
  readyT = setTimeout(() => { ready = true; if (!D.months[thisM()] || !Object.keys(D.months[thisM()].days).length) entry(new Date()); const q = queue; queue = []; q.forEach(hogEvent); around(); store(); push(); }, ready ? 1500 : brandNew ? 12000 : 5000);
});
NET.on("close", () => clearTimeout(readyT));
document.addEventListener("visibilitychange", () => { if (document.hidden && dirty.size) push(); });
if (load()) rebase();

/* ---------- Settings › Spencer: what he noted, and the switch ---------- */
const pl = (n, a, b) => `${Math.round(n).toLocaleString("en-GB")} ${Math.round(n) === 1 ? a : b || a + "s"}`;
function say(e) {
  const out = [], T = id => ((SP.EXT[id] || {}).title || id), hog = num(e.hm) + num(e.hp), ks = o => Object.keys(o || {});
  if (e.v) out.push("a day together"); if (e.b) out.push(pl(e.b, "boop")); if (hog) out.push(pl(hog, "boop with the real hedgehogs", "boops with the real hedgehogs"));
  if (e.ml && e.ml[0]) out.push(pl(e.ml[0], "letter") + " sent"); if (e.ml && e.ml[1]) out.push(pl(e.ml[1], "letter") + " received");
  if (e.lv) out.push("level " + e.lv); ks(e.r).forEach(g => out.push(`a record in ${T(g)}`)); if (e.w) out.push("the word of the day"); if (e.qa) out.push("the question of the day");
  if (e.fn) out.push(pl(e.fn.length, "new fish", "new fish")); else if (e.fc) out.push(pl(e.fc, "fish", "fish")); if (e.c) out.push(pl(e.c.length, "case") + " solved");
  if (e.hh) out.push(pl(e.hh, "garden") + " solved"); const n = ks(e.ls).reduce((s, k) => s + e.ls[k], 0); if (n) out.push(pl(n, "lesson")); if (e.bt) out.push("a full bath");
  if (Math.round(e.km) > 0) out.push(`${Math.round(e.km)} km ridden`); if (e.x) out.push(`${e.x.e[1]}° in Enschede, ${e.x.s[1]}° in Sofia`);
  return out;
}
SP.petSettings = SP.petSettings || [];
SP.petSettings.push({order: 1, make: () => {
  const d = document.createElement("div"); d.id = "diary-set"; if (!load()) return d;
  const draw = () => { const M = D.months[thisM()] || {days: {}}, t = say(M.days[new Date().getDate()] || {}), n = Object.values(D.months).reduce((s, m) => s + Object.keys(m.days).length, 0);
    d.innerHTML = `<div class="row" style="margin-top:14px"><button type="button" id="dy-on" aria-pressed="${on()}">Diary: ${on() ? "on" : "off"}</button></div>
      <p style="font-size:14px;margin-top:8px">${on() ? `${SP.esc(SP.S.name)} notes what happens each day, for a book later: totals and records, never times or what's in a letter. ${pl(n, "day")} so far.${t.length ? `<br>Today: ${SP.esc(t.slice(0, 6).join(", "))}.` : ""}`
        : `${SP.esc(SP.S.name)} isn't noting anything. The days he already has stay.`}</p>`;
    d.querySelector("#dy-on").onclick = () => { const S = SP.S; if (on()) S.diaryOff = 1; else delete S.diaryOff; rebase(); SP.save(); draw(); }; };
  draw(); return d;
}});
window.SPENCER_DIARY = {D: () => D, say, push, look, rebase, merge, grow, get ready() { return ready; }, around,
  mark: k => { if (!load() || !on()) return; const t = entry(new Date()); if (t && !t[k]) { t[k] = 1; changed(); } }};
})();
