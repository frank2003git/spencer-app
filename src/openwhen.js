/* ============================================================================================================
   openwhen.js (v0.8.3): "open when…" letters (idea 11 of the big round).
   A sealed letter the other one can see but only opens when the moment is there: "when you can't sleep". Opening it tells the
   writer (and the reader knows that beforehand). An opened letter stays open and can be read again; the writer can change or
   take back a letter as long as it's sealed. "Sealed" is a promise of the app, not encryption.
   Two ways to write one: here in the app (both of you), or in the letter workshop (pack letters with w: "you can't sleep").
   Relay, retained: app/<me>/when   = {v: 1, t, notes: {id: {w: label, b: text, at, t} | {x: 1, t} taken back}}
                    app/<me>/opened = {v: 1, o: {id: time}}          (what I opened, also for pack letters)
   Everything is kept on the phone too, so a letter opens without internet; whatever is not sent yet goes out later.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), E = SP.esc;
const MAXW = 60, MAX = 3000, MAXN = 60, WRITER = "frank";     // WRITER: who writes the pack letters
const IDEAS = ["you miss me", "you can't sleep", "you've had a bad day", "you need a laugh", "you're nervous", "you're proud of yourself", "we've had an argument", "you feel alone", "it rains all day", "we've just said goodbye"];
const css = document.createElement("style"); css.textContent = `
.ow-card{display:flex;gap:14px;align-items:center;width:100%;text-align:left;padding:12px 14px;margin-bottom:14px;min-height:74px;background:#fbf1dc;color:#3e2b1e;border:0;box-shadow:inset 0 0 0 2px #ecdcb6}
.ow-card small{color:#7a5a3c}.ow-card.new{background:#fff3f5;box-shadow:inset 0 0 0 2px #f5b8c6}.ow-card .fan{position:relative;flex:none;width:62px;height:46px}
.ow-card .fan i{position:absolute;left:8px;top:8px;width:46px;height:31px;border-radius:4px;background:linear-gradient(160deg,#f3dcae,#e6c587);box-shadow:0 1px 3px #0004}
.ow-card .fan i:nth-child(1){transform:rotate(-13deg)}.ow-card .fan i:nth-child(2){transform:rotate(8deg)}.ow-card .fan i:nth-child(3)::after{content:"♥";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#c8201a;font-size:15px;font-style:normal}
.ow-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 12px;margin:6px 0 16px}
.ow-env{position:relative;display:block;width:100%;aspect-ratio:1.42;min-height:0;padding:0;border:0;border-radius:8px;background:linear-gradient(165deg,#f5e0b4,#e8c88c);color:#4a3218;box-shadow:0 5px 12px #0003;overflow:hidden;text-align:center}
.ow-env:nth-child(4n+1){transform:rotate(-1.2deg)}.ow-env:nth-child(4n+2){transform:rotate(.9deg)}.ow-env:nth-child(4n){transform:rotate(-.7deg)}
.ow-env::before{content:"";position:absolute;left:0;right:0;top:0;height:42%;background:#dcb673;clip-path:polygon(0 0,100% 0,50% 100%)}
.ow-env .sl{position:absolute;left:50%;top:37%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e0474f,#9e1b22);color:#ffd9dc;font-size:15px;line-height:30px;box-shadow:0 1px 3px #0005}
.ow-env .tx{position:absolute;left:8px;right:8px;top:51%;bottom:6px;display:flex;align-items:center;justify-content:center;font:400 21px/20px "Hand","Segoe Print",cursive;text-wrap:balance;overflow:hidden;overflow-wrap:anywhere}.ow-env .tx.l{font-size:17px;line-height:16px}
.ow-env .nw{position:absolute;right:7px;top:7px;padding:2px 8px;border-radius:9px;background:#c8201a;color:#fff;font-size:12px;font-weight:600}
.ow-env.op{background:linear-gradient(165deg,#efe2c6,#dfcba2)}.ow-env.op::before{height:46%;top:5%;left:9%;right:9%;background:#fffaf0;clip-path:none;border-radius:4px 4px 0 0;box-shadow:0 0 4px #0002}
.ow-env.op .ln{position:absolute;left:19%;right:19%;top:17%;height:2px;background:#d9c9a4;box-shadow:0 8px 0 #d9c9a4,0 16px 0 #d9c9a4}
.ow-big{max-width:300px;margin:10px auto 18px;pointer-events:none}.ow-big .ow-env{transform:none}.ow-big .ow-env .tx{font-size:31px;line-height:30px}.ow-big .ow-env .tx.l{font-size:25px;line-height:25px}.ow-big .ow-env .sl{width:46px;height:46px;margin:-23px 0 0 -23px;line-height:46px;font-size:23px}
.ow-go{background:var(--red);color:#fff;font-weight:600}.ow-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}.ow-chips button{min-height:44px;padding:6px 13px;font-size:14px}.ow-chips button.on{box-shadow:inset 0 0 0 2px var(--red)}
.sheet textarea.ow-in{display:block;width:100%;min-height:190px;resize:vertical;font:400 24px/31px "Hand","Segoe Print",cursive;color:#3a2e1c;background:#fffaf0;border:2px solid #ecdcb6;border-radius:18px;padding:12px 16px;user-select:text;-webkit-user-select:text}
.ow-in::placeholder{color:#8f8160}.ow-in:focus{outline:3px solid var(--red);outline-offset:1px}`; document.head.appendChild(css);

/* ---------- what's stored ---------- */
let me = "", W = null, ready = false;      // W = {mine, theirs: {id: note}, iOpened, theyOpened: {id: time}, dirty: {when, opened}}
const KEY = () => `spencer-when-v1-${NET.me}`;
function load() {
  if (!NET.me) return false; if (me === NET.me && W) return true;
  me = NET.me; W = null; try { W = JSON.parse(localStorage.getItem(KEY()) || "null"); } catch (e) {}
  if (!W || !W.mine) W = {mine: {}, theirs: {}, iOpened: {}, theyOpened: {}, dirty: {}}; return true;
}
const store = () => { try { localStorage.setItem(KEY(), JSON.stringify(W)); } catch (e) {} };
const them = () => NET.partner ? NET.name(NET.partner) : "your love";
const day = t => new Date(t).toLocaleDateString("en-GB", {day: "numeric", month: "long"});
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const pack = () => ((window.SPENCER_PACK || {}).letters || []).filter(l => l && l.w && l.id && l.body).map(l => ({id: l.id, w: clip(l.w, MAXW), b: l.body, title: l.title || "", sig: (window.SPENCER_PACK || {}).sign || "", pk: 1, at: 0}));
const list = side => Object.keys(W[side]).filter(id => W[side][id] && !W[side][id].x && W[side][id].b).map(id => Object.assign({id}, W[side][id])).sort((a, b) => a.at - b.at);
/** the letters for me, sealed ones first */
function forMe() { if (!load()) return []; const L = (me === WRITER ? [] : pack()).concat(list("theirs")); return L.filter(n => !W.iOpened[n.id]).concat(L.filter(n => W.iOpened[n.id]).sort((a, b) => W.iOpened[b.id] - W.iOpened[a.id])); }
const byMe = () => !load() ? [] : (me === WRITER ? pack() : []).concat(list("mine"));
const seen = () => SP.S.owSeen = SP.S.owSeen || [];
const fresh = () => forMe().filter(n => !W.iOpened[n.id] && !seen().includes(n.id));

/* ---------- to and from the relay ---------- */
function push() {
  if (!ready || !NET.connected || !load()) return false;
  if (W.dirty.when && NET.pub(`app/${me}/when`, {v: 1, t: Date.now(), notes: W.mine}, {retain: true, qos: 1})) delete W.dirty.when;
  if (W.dirty.opened && NET.pub(`app/${me}/opened`, {v: 1, o: W.iOpened}, {retain: true, qos: 1})) delete W.dirty.opened;
  store(); return true;
}
NET.sub(/^app\/(kalina|frank)\/(when|opened)$/, (m, s, parts) => {
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) { return; } if (!d || !load()) return;
  const own = parts[1] === me;
  if (parts[2] === "when" && d.notes && typeof d.notes === "object") {
    if (!own) W.theirs = d.notes;
    else { let more = false; for (const id in d.notes) if (!W.mine[id] || (d.notes[id].t || 0) > (W.mine[id].t || 0)) W.mine[id] = d.notes[id];   // my other phone wrote one: the newest version of each letter wins
      for (const id in W.mine) if (!d.notes[id] || (W.mine[id].t || 0) > (d.notes[id].t || 0)) more = true; if (more) W.dirty.when = 1; }
  } else if (parts[2] === "opened" && d.o && typeof d.o === "object") {
    if (!own) W.theyOpened = d.o;
    else { let more = false; for (const id in d.o) if (!W.iOpened[id]) W.iOpened[id] = d.o[id]; for (const id in W.iOpened) if (!d.o[id]) more = true; if (more) W.dirty.opened = 1; }
  } else return;
  store(); if (own && ready) push(); after();
});
NET.on("connect", () => { ready = false; setTimeout(() => { ready = true; push(); }, 4000); });   // my own stored letters arrive first
NET.on("pack", () => setTimeout(after, 300));
let told = 0;
function after() {
  SP.mailDot(); const c = $("#ow-card"); if (c) { c.innerHTML = cardInner(); wireCard(); }
  if ($("#ow-list")) draw(); if ($("#ow-sent")) sent($("#ow-sent"));
  const n = fresh().length, k = n - told; if (k > 0) { SP.toast(k > 1 ? `${k} letters for later from ${them()} ✉️` : `A letter for later from ${them()} ✉️`); SP.flyEnvelope(); SP.blush(2500); } told = n;
}

/* ---------- reading ---------- */
const env = (n, o = {}) => { const op = o.op, t = clip(n.w, MAXW); return `<${o.tag || "button"} class="ow-env ${op ? "op" : ""}" ${o.attr || ""}>${op ? `<span class="ln"></span>` : `<span class="sl">♥</span>`}${o.nw ? `<span class="nw">new</span>` : ""}<span class="tx ${t.length > (o.big ? 34 : 26) ? "l" : ""}"><span>Open when ${E(t)}</span></span></${o.tag || "button"}>`; };
function cardInner() {
  const L = forMe(); if (!L.length) return ""; const s = L.filter(n => !W.iOpened[n.id]).length, f = fresh().length;
  return `<button class="ow-card ${f ? "new" : ""}" id="ow-open"><span class="fan"><i></i><i></i><i></i></span><span><b>Open when…</b><br><small>${s ? `${s} sealed letter${s > 1 ? "s" : ""} for the right moment` : "All opened, to read again"}${f ? ` · ${f} new` : ""}</small></span></button>`;
}
const card = () => `<div id="ow-card">${cardInner()}</div>`;
function wireCard() { const b = $("#ow-open"); if (b) b.onclick = sheet; }
let newOnes = [];
function sheet() {
  newOnes = fresh().map(n => n.id);
  SP.openSheet(SP.head("Open when…", `From ${E(them())}. Leave them sealed until the moment is there.`) + `<div id="ow-list"></div>`, sheet); draw();
  if (newOnes.length) { seen().push(...newOnes); told = 0; SP.save(); SP.mailDot(); }
}
function draw() {
  const box = $("#ow-list"); if (!box) return; const L = forMe(), a = L.filter(n => !W.iOpened[n.id]), b = L.filter(n => W.iOpened[n.id]);
  box.innerHTML = (a.length ? `<div class="ow-grid">${a.map(n => env(n, {attr: `data-ow="${E(n.id)}"`, nw: newOnes.includes(n.id)})).join("")}</div>` : `<p>No sealed letters left. ${b.length ? "The ones you opened are below." : ""}</p>`)
    + (b.length ? `<h3>Opened</h3><div class="ow-grid">${b.map(n => env(n, {attr: `data-ow="${E(n.id)}" aria-label="Open when ${E(n.w)}, opened ${day(W.iOpened[n.id])}"`, op: 1})).join("")}</div>` : "");
  box.querySelectorAll("[data-ow]").forEach(x => x.onclick = () => { const n = forMe().find(y => y.id === x.dataset.ow); if (n) W.iOpened[n.id] ? read(n) : askFirst(n); });
}
function askFirst(n) {
  SP.openSheet(SP.head("Is this the moment?") + `<div class="ow-big">${env(n, {tag: "div", big: 1})}</div>
    <p style="text-align:center">Once it's open, it stays open. ${E(them())} gets a note that you opened it.</p>
    <div class="row" style="justify-content:center;margin-top:14px"><button id="ow-no">Not yet</button><button id="ow-yes" class="ow-go">Break the seal</button></div>`);
  $("#ow-no").onclick = SP.NAV.back;
  $("#ow-yes").onclick = () => { const x = forMe().find(y => y.id === n.id);
    if (!x) { SP.toast(`${them()} took this one back.`); return sheet(); }
    open(x); sheet(); SP.envelope(() => read(x), true); };
}
function open(n) {
  if (W.iOpened[n.id]) return; W.iOpened[n.id] = Date.now(); W.dirty.opened = 1; store(); push();
  if (window.SPENCER_PUSH) SPENCER_PUSH.notify(NET.partner, "when", `${NET.name(me)} opened one of your letters`, `Open when ${n.w}`);
}
function read(n) {
  const t = n.title && !/^open when/i.test(n.title) ? n.title : `When ${n.w}`;
  SP.openSheet(SP.head(E(t)) + `<div class="paper"><span class="when">open when ${E(n.w)} · opened ${day(W.iOpened[n.id] || Date.now())}</span>${E(n.b)}<div class="sig">${E(n.sig || them())}</div></div>
    <div class="row" style="margin-top:14px"><button id="ow-back">All of them</button><button id="ow-re" class="ow-go">Write back</button></div>`);
  $("#ow-back").onclick = SP.NAV.back; $("#ow-re").onclick = () => window.SPENCER_MAIL.compose(null, clip("Re: open when " + n.w, 60)); SP.blush(); SP.setFace("happy", 1500);
}

/* ---------- writing ---------- */
const tidy = s => { let t = String(s).trim().replace(/\s+/g, " ").replace(/^(open\s+)?when\s+/i, "").replace(/[\s.…]+$/, ""); if (/^(You|We|It|The|My|Your|You're|You've|We've)\b/.test(t)) t = t[0].toLowerCase() + t.slice(1); return t.slice(0, MAXW); };
function sent(box) {      // under "Sent": what I wrote and whether it's still sealed
  const L = byMe(); box.innerHTML = L.length ? `<h3 style="margin:16px 0 8px">For later</h3>` + L.map(n => { const o = W.theyOpened[n.id];
    return `<button class="letter" data-os="${E(n.id)}">${SP.ico("i-letter")}<span><b>Open when ${E(n.w)}</b><br><small>${o ? `opened ${day(o)}` : "still sealed"}${n.pk ? " · from the workshop" : ""}</small></span></button>`; }).join("") : "";
  box.querySelectorAll("[data-os]").forEach(b => b.onclick = () => { const n = byMe().find(x => x.id === b.dataset.os); if (!n) return;
    if (n.pk || W.theyOpened[n.id]) mine(n); else write(n.id); });
}
function mine(n) {
  const o = W.theyOpened[n.id];
  SP.openSheet(SP.head(`When ${E(n.w)}`) + `<div class="paper"><span class="when">open when ${E(n.w)} · ${o ? `${E(them())} opened it on ${day(o)}` : "still sealed"}</span>${E(n.b)}</div>${n.pk && !o ? `<p style="margin-top:12px;font-size:14px">Change this one in the letter workshop.</p>` : ""}`);
}
const DK = "spencer-when-draft";
function write(id) {
  const n = id ? list("mine").find(x => x.id === id) : null; if (!n && list("mine").length >= MAXN) return SP.toast("That's a lot of letters. Take one back first.");
  let d = null; if (!n) try { d = JSON.parse(localStorage.getItem(DK) || "null"); } catch (e) {} d = d || {};
  SP.openSheet(SP.head(n ? "Change this letter" : "A letter for later", n ? `It's still sealed, so ${E(them())} won't notice.` : `${E(them())} sees the envelope now and opens it when the moment is there.`) + `
    <label for="ow-w">Open when…</label><input id="ow-w" type="text" maxlength="${MAXW}" value="${E(n ? n.w : d.w || "")}" placeholder="you miss me">
    <div class="ow-chips">${IDEAS.map(t => `<button type="button" data-ch="${E(t)}">${E(t)}</button>`).join("")}</div>
    <label for="ow-b">Your letter</label><textarea id="ow-b" class="ow-in" maxlength="${MAX}">${E(n ? n.b : d.b || "")}</textarea>
    <div class="row" style="margin-top:12px"><button id="ow-send" class="ow-go">${n ? "Save changes" : "Seal and send"}</button>${n ? `<button id="ow-del">Take back</button>` : ""}</div>`);
  const w = $("#ow-w"), b = $("#ow-b"), keep = () => { if (!n) try { localStorage.setItem(DK, JSON.stringify({w: w.value, b: b.value})); } catch (e) {} chips(); };
  const chips = () => SP.sheet.querySelectorAll("[data-ch]").forEach(c => { const on = tidy(w.value) === c.dataset.ch; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  w.oninput = b.oninput = keep; chips(); SP.sheet.querySelectorAll("[data-ch]").forEach(c => c.onclick = () => { w.value = c.dataset.ch; keep(); });
  const gone = () => { if (!n || !W.theyOpened[n.id]) return false; SP.toast(`${them()} just opened it, so it stays as it is.`); SP.lettersSheet(); return true; };
  $("#ow-send").onclick = () => {
    const l = tidy(w.value), t = b.value.trim(); if (!l) { SP.toast("When may it be opened?"); return w.focus(); } if (!t) { SP.toast("Write something first."); return b.focus(); } if (gone()) return;
    const k = n ? n.id : "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), now = Date.now();
    W.mine[k] = {w: l, b: t.slice(0, MAX), at: n ? n.at : now, t: now}; W.dirty.when = 1; store(); const ok = push();
    if (!n) { try { localStorage.removeItem(DK); } catch (e) {}
      if (ok) { NET.cmd(NET.partnerHog, "alert letter"); if (window.SPENCER_PUSH) SPENCER_PUSH.notify(NET.partner, "when", `${NET.name(me)} left you a letter for later`, `Open when ${l}`); }
      SP.toast(ok ? `Sealed and on its way to ${them()}.` : "Sealed. It goes out as soon as you're connected."); SP.SND.level(); SP.blush();
    } else SP.toast("Changed. Still sealed.");
    SP.lettersSheet();
  };
  const del = $("#ow-del"); if (del) del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = "Tap again to take it back"; return; }
    if (gone()) return; W.mine[n.id] = {x: 1, t: Date.now()}; W.dirty.when = 1; store(); push(); SP.toast("Taken back."); SP.lettersSheet(); };
}
window.SPENCER_WHEN = {card, wireCard, sheet, write, sent, fresh: () => fresh().length, forMe, byMe, tidy, get ready() { return ready; }, get W() { return W; }};
})();
