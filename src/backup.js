/* ============================================================================================================
   backup.js (v0.7.0) – a week of progress, and a way back.
   The relay keeps one cloud save per person and every save overwrites it, so one bad save could lose everything.
   Now the first time the app is online each day it also stores that morning's progress in one of seven slots
   (app/<me>/bak/0..6, day number mod 7, retained): the last seven days she played on. Settings › Spencer › Earlier days
   lists them; going back first stores what she has now in app/<me>/bak/undo, so going back can be undone too.
   These topics are one level deeper than the app's normal subscription, so they're only downloaded when the list is open.
   A brand-new Spencer never overwrites a slot (after "Start over" the old days stay reachable for a while).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET;
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const slot = s => { const [y, m, d] = s.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5) % 7; };
const isNew = S => (S.lvl || 1) <= 1 && (S.xp || 0) < 20 && (S.boops || 0) < 5;
const keep = (name, extra) => NET.pub(`app/${NET.me}/bak/${name}`, Object.assign({v: 1, d: iso(), t: Date.now(), S: SP.S}, extra), {retain: true, qos: 1});

function daily() {
  if (!NET.me || !NET.connected || !NET.synced) return false;
  const S = SP.S, d = iso(); if (S.bakDay === d || isNew(S)) return false;
  const was = S.bakDay; S.bakDay = d;                       // travels with the save, so a second phone doesn't store the day again
  if (!keep(slot(d))) { S.bakDay = was; return false; }
  SP.save(); return true;
}
NET.on("synced", daily); NET.on("saved", daily);            // "saved" catches midnight while the app stays open
/** what she has right now, as one extra copy (before going back, and before "Start over") */
function undoCopy() { return !!(NET.me && NET.connected && !isNew(SP.S) && keep("undo")); }

/* ---------- the list in Settings › Spencer ---------- */
let got = {}, box = null, asked = 0, offT = 0;
NET.sub(/^app\/(kalina|frank)\/bak\/(\d|undo)$/, (m, s, parts) => {
  if (parts[1] !== NET.me) return;
  try { const b = JSON.parse(m.toString()); if (b && b.S && typeof b.S.lvl === "number" && b.d) { got[parts[3]] = b; draw(); } } catch (e) {}
});
const day = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const label = b => { const n = Math.round((day(iso()) - day(b.d)) / 864e5);
  return n === 0 ? "The start of today" : n === 1 ? "Yesterday" : day(b.d).toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long"}); };
const what = S => `level ${S.lvl} · ${(S.acorns || 0).toLocaleString("en-GB")} acorns · ${(S.boops || 0).toLocaleString("en-GB")} boops`;
// asked for once while the list is on screen (the MQTT library skips a repeated subscribe, so got is kept until it's really gone)
function open(el) {
  const again = !!box; box = el; if (again) return draw();
  asked = Date.now(); if (NET.me && NET.connected) NET.subscribeExtra(`app/${NET.me}/bak/+`);
  draw(); setTimeout(draw, 4200); clearInterval(offT); offT = setInterval(() => { if (!box || !box.isConnected || !SP.sheet.classList.contains("on") || !box.closest("details").open) close(); }, 1000);
}
function close() { if (!offT) return; clearInterval(offT); offT = 0; box = null; got = {}; if (NET.me) NET.unsubscribeExtra(`app/${NET.me}/bak/+`); }
function draw() {
  if (!box || !box.isConnected) return;
  if (box.querySelector(".bk-ask")) return;                 // don't redraw under her finger
  const list = Object.entries(got).filter(([k]) => k !== "undo").map(([, b]) => b).sort((a, b) => b.d < a.d ? -1 : 1), u = got.undo;
  box.innerHTML = !NET.me || !NET.connected ? `<p style="font-size:14px">Not connected right now. The earlier days are kept online.</p>`
    : !list.length && !u ? `<p style="font-size:14px">${Date.now() - asked < 4000 ? "Looking for earlier days…" : "No earlier days yet. Spencer keeps one copy a day from now on, for a week."}</p>`
    : `<p style="font-size:14px;margin:0 0 8px">One copy for each of the last seven days you played, as it was when you first opened the app that day.</p>`
      + (u ? row("undo", `Before you went back`, u) : "") + list.map(b => row(slot(b.d), label(b), b)).join("");
  box.querySelectorAll("[data-bk]").forEach(x => x.onclick = () => ask(x, got[x.dataset.bk]));
}
const row = (k, t, b) => `<button type="button" class="bk-day" data-bk="${k}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:10px 14px;border-radius:14px;min-height:48px"><b style="font-weight:600">${t}</b><br><small style="opacity:.75">${what(b.S)}</small></button>`;
function ask(btn, b) {
  if (!b) return; box.querySelectorAll(".bk-ask").forEach(x => x.remove());
  const o = document.createElement("div"); o.className = "bk-ask"; o.setAttribute("role", "alertdialog"); o.style.cssText = "border:2px solid #c8201a;border-radius:14px;padding:12px 14px;margin:6px 0";
  o.innerHTML = `<p style="margin:0 0 10px;font-size:15px">Go back to <b>${btn.querySelector("b").textContent.toLowerCase()}</b>? Spencer's level, acorns, wardrobe and scores become what they were then. What you have now stays in this list, so you can undo it.</p>
    <div class="row"><button type="button" data-no style="flex:1">No, keep</button><button type="button" data-yes style="flex:1;background:#c8201a;color:#fff">Go back</button></div>`;
  btn.after(o); o.scrollIntoView({block: "nearest"});
  o.querySelector("[data-no]").onclick = () => o.remove();
  o.querySelector("[data-yes]").onclick = () => restore(b);
}
function restore(b) {
  if (!NET.connected) return SP.toast("Not connected right now: try again in a moment.");
  const n = JSON.parse(JSON.stringify(b.S)); undoCopy();
  n.bakDay = iso();                                         // this morning's copy stays as it is
  SP.setS(n); SP.save(); NET.flushSave(); SP.closeSheet(); SP.toast(`${SP.S.name} is back to ${label(b).toLowerCase().replace("before you went back", "where you were")}.`);
}
window.SPENCER_BACKUP = {daily, undoCopy, open, restore, slot, iso, got: () => got};
SP.petSettings = SP.petSettings || [];
SP.petSettings.push({order: 2, make: fold => {
  const d = document.createElement("div"); d.innerHTML = fold("earlier", "Earlier days", "go back to one of the last 7", `<div id="bk-list"></div>`);
  const f = d.firstElementChild, go = () => { if (f.open) open(f.querySelector("#bk-list")); else close(); };
  f.addEventListener("toggle", go); if (f.open) setTimeout(() => { if (box !== f.querySelector("#bk-list")) go(); }, 0);
  return f;
}});
})();
