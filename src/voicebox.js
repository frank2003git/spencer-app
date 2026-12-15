/* ============================================================================================================
   voicebox.js (v0.5.5) – the voice box (decision 152).
   Your own hedgehog carries recorded lines from the other one that only play when asked (firmware 0.5.5 lists them in
   its status as vb). They unlock one by one as Spencer levels up (the first right away, then every 2 levels); an
   unlocked line can be replayed on your hedgehog any time (not in quiet hours). The other one can also send you one of
   them on purpose, at most 3 a day (counted on the sender's phone).
   Firmware command: voice <clip> (public, only "say" clips, one per 8 s).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
if (!SP || !NET) return;
const KEY = "spencer-voicebox-v1", SENDS_PER_DAY = 3;
let VB = {seen: [], sent: {d: "", n: 0}}; try { VB = Object.assign(VB, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(VB)); } catch (e) {} };
const them = () => NET.partner ? NET.name(NET.partner) : "your love";
const clips = hog => { const v = ((NET.hogStatus || {})[hog] || {}).vb; return v ? String(v).split(",").filter(Boolean) : []; };
const lvl = () => (SP.S && SP.S.lvl) || 1;
const unlockAt = i => i === 0 ? 1 : 1 + 2 * i;                          // level 1, 3, 5, 7, …
const title = (n, i) => `Voice note ${i + 1}`;

/* ---------- new unlocks: a toast once ---------- */
function checkNew() {
  const mine = clips(NET.myHog), open = mine.filter((c, i) => lvl() >= unlockAt(i)), fresh = open.filter(c => !VB.seen.includes(c));
  if (!fresh.length) return;
  const first = !VB.seen.length; VB.seen.push(...fresh); keep();
  if (!first) SP.toast(`New in your voice box from ${them()}! Settings → Voice box`);
}
NET.on("hogStatus", ({hog}) => { if (hog === NET.myHog) { checkNew(); const b = $("#vb-body"); if (b) { b.innerHTML = body(); wire(); } } });
setInterval(() => { if (!document.hidden) checkNew(); }, 15000);

/* ---------- the sheet ---------- */
function body() {
  const mine = clips(NET.myHog), theirs = clips(NET.partnerHog), st = (NET.hogStatus || {})[NET.myHog] || {};
  const today = new Date().toDateString(), left = VB.sent.d === today ? Math.max(0, SENDS_PER_DAY - VB.sent.n) : SENDS_PER_DAY;
  const row = (inner) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid rgba(0,0,0,.07)">${inner}</div>`;
  const play = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
  let h = `<p style="font-size:14px">Little voice notes from ${SP.esc(them())}, built into your hedgehog. A new one unlocks every 2 levels. Tap one and your hedgehog says it.</p>`;
  if (!mine.length) h += `<p style="opacity:.7">${st.v ? "No voice notes on your hedgehog yet." : "Your hedgehog reports its voice notes when it's online."}</p>`;
  else h += mine.map((c, i) => {
    const open = lvl() >= unlockAt(i);
    return row(open ? `<button data-vb="${SP.esc(c)}" style="min-width:48px;min-height:44px;border-radius:22px;display:grid;place-items:center">${play}</button><b style="flex:1">${title(c, i)}</b>`
      : `<span style="width:48px;display:grid;place-items:center;opacity:.45"><svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.2" fill="none"/></svg></span><span style="flex:1;opacity:.6">${title(c, i)}<small style="display:block">unlocks at level ${unlockAt(i)}</small></span>`);
  }).join("");
  if (theirs.length) {
    h += `<h3 style="margin-top:18px">Send one to ${SP.esc(them())}</h3><p style="font-size:14px">Their hedgehog says it right away (not in their quiet hours). ${left} of ${SENDS_PER_DAY} left today.</p>`;
    h += theirs.map((c, i) => row(`<button data-vs="${SP.esc(c)}" ${left ? "" : "disabled"} style="min-height:44px;padding:0 16px">Send</button><b style="flex:1">${title(c, i)}</b>`)).join("");
  }
  return h;
}
function wire() {
  document.querySelectorAll("[data-vb]").forEach(b => b.onclick = () => {
    if (!NET.connected) return SP.toast("Not connected.");
    NET.cmd(NET.myHog, "voice " + b.dataset.vb); SP.toast("Playing on your hedgehog");
  });
  document.querySelectorAll("[data-vs]").forEach(b => b.onclick = () => {
    if (!NET.connected) return SP.toast("Not connected.");
    const today = new Date().toDateString(); if (VB.sent.d !== today) VB.sent = {d: today, n: 0};
    if (VB.sent.n >= SENDS_PER_DAY) return SP.toast("That's all for today.");
    VB.sent.n++; keep();
    NET.cmd(NET.partnerHog, "voice " + b.dataset.vs);
    if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(NET.partner, "voice", `${NET.name(NET.me)} sent you a voice note`, "Your hedgehog just said it.");
    SP.toast(`Sent to ${them()}'s hedgehog`); const el = $("#vb-body"); if (el) { el.innerHTML = body(); wire(); }
  });
}
function sheet() { SP.openSheet(SP.head("Voice box", `from ${SP.esc(them())}`) + `<div id="vb-body">${body()}</div>`); wire(); }
document.addEventListener("click", e => { if (e.target.closest("#vbx-open")) { e.preventDefault(); sheet(); } });
window.SPENCER_VOICEBOX = {sheet, clips, unlockAt};
})();
