/* ============================================================================================================
   together.js – the partner menu: is the other one online, how is their Spencer doing, who is ahead,
   a heartbeat buzz to their hedgehog, and "watch their ride" when they are riding to Sofia.
   Reads the partner's cloud save (NET.partnerSave), presence and hedgehog status. Nothing is written here except
   the public "vib heart" command to the partner's hedgehog (allowed for phones by the relay rules).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const EMP = () => window.SPENCER_EMPIRE;
const GAMES = [["word", "Wordhog streak"], ["myst", "History cases closed"], ["rider", "Ride to Sofia"], ["roll", "Hoglet roll"], ["mirror", "Mirror me"], ["snake", "Hoglet snake"], ["homes", "Hoglet Homes gardens"], ["memory", "Mushroom memory"]];

function ago(t) { if (!t) return "a while ago"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; }
function online(who) { const p = NET.presence[who]; return !!(p && p.on && Date.now() - (p.t || p.rx || 0) < 150000); }
function playing(who) { const p = NET.presence[who]; return online(who) && p.g ? p.g : ""; }

const css = document.createElement("style");
css.textContent = `
.tg-card{display:flex;gap:12px;align-items:center;padding:12px;border-radius:18px;background:var(--btn);margin-bottom:10px}
.tg-card svg{width:46px;height:46px;flex:none}.tg-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#9a9384;margin-right:6px}
.tg-dot.on{background:#3fae4a;box-shadow:0 0 0 3px #3fae4a33}
.tg-t{width:100%;border-collapse:collapse;font-size:15px}.tg-t td,.tg-t th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:right}
.tg-t td:first-child,.tg-t th:first-child{text-align:left;color:var(--soft)}.tg-t .win{font-weight:700}.tg-t .win::after{content:"";display:inline-block;width:1.1em;height:1em;margin-left:5px;vertical-align:-.1em;background:#e0a21b;clip-path:polygon(4% 88%,0 26%,26% 52%,50% 6%,74% 52%,100% 26%,96% 88%)}
.tt-wrap{display:flex;align-items:center;gap:14px;margin:6px 0 14px}.tt-pad{flex:none;width:96px;height:96px;border-radius:50%;border:0;background:radial-gradient(circle at 40% 35%,#4a3a30,#1d1712);box-shadow:0 6px 0 #0003;touch-action:none;transition:transform .06s}
.tt-pad span{display:block;width:34px;height:24px;margin:auto;border-radius:50%;background:#e8b6c0;opacity:.0;transition:opacity .08s}.tt-pad.on{transform:translateY(4px) scale(.96);box-shadow:0 2px 0 #0003}
.tt-pad.on span,.tt-pad.in span{opacity:1}.tt-pad.in{box-shadow:0 0 0 8px #ff6fa555}.tt-msg{font-size:15px;color:var(--soft)}
.tg-live{background:var(--red);color:#fff;font-weight:600;animation:tgPulse 1.4s ease-in-out infinite}@keyframes tgPulse{50%{filter:brightness(1.15)}}
`;
document.head.appendChild(css);

function hogLine(hog) {
  const s = NET.hogStatus[hog]; if (!s) return "no news from their hedgehog yet";
  if (!s.on) return "their hedgehog is asleep";
  const bits = ["their hedgehog is awake"]; if (s.dock) bits.push("on the station"); if (s.pct) bits.push(`battery ${s.pct} %`);
  return bits.join(", ");
}
function row(label, a, b, fmt = v => v) {
  const A = +a || 0, B = +b || 0;
  return `<tr><td>${label}</td><td class="${A > B ? "win" : ""}">${fmt(A)}</td><td class="${B > A ? "win" : ""}">${b === null ? "–" : fmt(B)}</td></tr>`;
}
let hbT = 0;
function sheet() {
  const me = NET.me, who = NET.partner, P = NET.partnerSave, S = SP.S, name = NET.name(who);
  if (!NET.configured() || !me) {
    SP.openSheet(SP.head("Together") + `<p>Connect this app once with your setup QR code (or the relay settings in <b>Hedgehog link</b>) to see each other here.</p>
      <div class="row"><button id="tg-link" style="background:var(--red);color:#fff">Hedgehog link</button></div>`);
    $("#tg-link").onclick = () => SP.EXT.link.open(); return;
  }
  const on = online(who), pres = NET.presence[who] || {}, g = playing(who), E = EMP();
  const fmtN = E ? E.fmt : String;
  let html = SP.head("Together", NET.connected ? "" : "Not connected right now; this is what the relay last told us.");
  html += `<div class="tg-card">${SP.ico("i-hog")}<div><b><span class="tg-dot ${on ? "on" : ""}"></span>${SP.esc(name)}</b><br>
    <small>${on ? (g ? `playing ${SP.esc(gameName(g))}` : "online now") : `last seen ${ago(pres.t || pres.rx)}`} · ${SP.esc(hogLine(NET.partnerHog))}</small></div></div>`;
  html += `<div class="row" style="margin-bottom:12px">${g === "rider" ? `<button id="tg-watch" class="tg-live">Watch ${SP.esc(name)} ride</button>` : ""}
    <button id="tg-hb" style="background:var(--red);color:#fff">Send a heartbeat</button></div>
    <p style="font-size:14px;margin-top:-4px">A heartbeat makes ${SP.esc(name)}'s hedgehog buzz like a heart, wherever it is.</p>
    <h3>Tap talk</h3><p style="font-size:14px;margin-top:-4px">Tap a rhythm on the nose: ${SP.esc(name)}'s hedgehog buzzes it back with pink cheeks. (On the real hedgehog: three or more quick nose presses.)</p>
    <div class="tt-wrap"><button id="tt-pad" class="tt-pad" aria-label="Tap a rhythm here"><span></span></button><div id="tt-msg" class="tt-msg">tap, tap, tap…</div></div>`;
  if (P) {
    const best = (s, id) => (s.best && s.best[id]) || 0, pe = P.emp || null, me_e = S.emp || null;
    html += `<h3>${SP.esc(S.name)} and ${SP.esc(P.name || "Spencer")}</h3><table class="tg-t"><tr><th></th><th>You</th><th>${SP.esc(name)}</th></tr>
      ${row("Level", S.lvl, P.lvl)}${row("Acorns", S.acorns, P.acorns)}${row("Boops", S.boops, P.boops)}
      ${row("km ridden", Math.round(S.rideKm || 0), Math.round(P.rideKm || 0))}
      ${E ? row("Valley worth", me_e ? E.worth(me_e) : 0, pe ? E.worth(pe) : 0, fmtN) : ""}
      ${row("Dutch lessons", (S.lang && S.lang.nl && S.lang.nl.lessons) || 0, (P.lang && P.lang.nl && P.lang.nl.lessons) || 0)}
      ${row("Bulgarian lessons", (S.lang && S.lang.bg && S.lang.bg.lessons) || 0, (P.lang && P.lang.bg && P.lang.bg.lessons) || 0)}
      ${GAMES.map(([id, n]) => (best(S, id) || best(P, id)) ? row(n, best(S, id), best(P, id)) : "").join("")}</table>
      <p style="font-size:13px;color:var(--soft);margin-top:8px">${SP.esc(name)}'s progress was saved ${ago(NET.partnerSaveT)}.</p>`;
  } else html += `<p>${SP.esc(name)}'s Spencer hasn't been saved to the relay yet. As soon as ${SP.esc(name)} opens the app with a connection, you'll see it here.</p>`;
  SP.openSheet(html);
  wirePad(name);
  const w = $("#tg-watch"); if (w) w.onclick = () => window.SPENCER_LIVE && window.SPENCER_LIVE.watch(who);
  $("#tg-hb").onclick = heartbeat;
}
/** a heartbeat for the partner's hedgehog; true when it went out (also used by the hedgehog on the hill) */
function heartbeat() {
    const who = NET.partner, me = NET.me, name = NET.name(who);
    if (Date.now() - hbT < 4000) return void SP.toast("One heartbeat at a time.");
    if (!NET.connected) return void SP.toast("Not connected right now.");
    hbT = Date.now(); NET.cmd(NET.partnerHog, "vib heart"); SP.blush(1500); SP.tone(90, 70, .12, "sine", .3); SP.tone(90, 70, .12, "sine", .3, .22);
    SP.toast(`Heartbeat sent to ${name}'s hedgehog.`);
    if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(who, "heartbeat", `${NET.name(me)} sent you a heartbeat`, "Your hedgehog just buzzed.");
    return true;
}
/* v0.5.2 tap talk. Phone → their hedgehog: "tap <on,off,on… ms>" on its cmd topic (public, ≥ 2 s apart in the firmware) and
   app/<me>/tap for their phone. Their hedgehog → this phone: <hog>/live {"k":"tap","p":…}. Same rules as the firmware
   (taptalk.h): presses within 0.7 s belong together, the rhythm ends 1.1 s after the last one, taps 70–600 ms, pauses 60–700 ms. */
const TT = {ON: [70, 600], OFF: [60, 700], GAP: 700, END: 1100, MAX: 16};
const cl = (v, [a, b]) => Math.round(Math.max(a, Math.min(b, v)));
let ttSent = 0;
function wirePad(name) {
  const pad = $("#tt-pad"), msg = $("#tt-msg"); if (!pad) return;
  let steps = [], down = 0, up = 0, taps = 0, endT = 0;
  const finish = () => {
    if (!taps) return;
    if (steps.length % 2 === 0) steps.pop();
    const p = steps.join(","); const n = taps; steps = []; taps = 0;
    if (n < 2) { msg.textContent = "a few more taps make a rhythm"; return; }
    if (!NET.connected) { msg.textContent = "not connected right now"; return; }
    if (Date.now() - ttSent < 2500) { msg.textContent = "one rhythm at a time"; return; }
    ttSent = Date.now(); NET.cmd(NET.partnerHog, "tap " + p); NET.pub(`app/${NET.me}/tap`, {p, t: Date.now()});
    msg.textContent = `sent ${n} taps to ${name}`; SP.blush(800);
  };
  pad.onpointerdown = e => {
    e.preventDefault(); clearTimeout(endT); const t = performance.now();
    if (taps && t - up > TT.GAP) finish();
    if (taps && taps < TT.MAX) steps.push(cl(t - up, TT.OFF));
    if (taps < TT.MAX) taps++;
    down = t; pad.classList.add("on"); SP.tone(880, 660, .06, "sine", .08); if (navigator.vibrate) navigator.vibrate(30);
    msg.textContent = `${taps} tap${taps > 1 ? "s" : ""}…`;
  };
  pad.onpointerup = pad.onpointercancel = () => {
    if (!pad.classList.contains("on")) return; pad.classList.remove("on");
    const t = performance.now(); if (steps.length < TT.MAX * 2 - 1) steps.push(cl(t - down, TT.ON)); up = t;
    endT = setTimeout(finish, TT.END);
  };
}
function playRhythm(p, from) {   // a rhythm arrived: buzz the phone (where it can) and blush Spencer in step
  const ms = String(p).split(",").map(Number).filter(v => v > 0).slice(0, 31); if (!ms.length) return;
  if (navigator.vibrate) navigator.vibrate(ms);
  let t = 0; ms.forEach((d, i) => { if (i % 2 === 0) { setTimeout(() => { SP.blush(Math.max(160, d)); SP.tone(990, 990, Math.min(.25, d / 1000), "sine", .07); }, t); } t += d; });
  SP.toast(`${NET.name(from)} tapped you a rhythm`); if (SP.moment) SP.moment("tap");
  const pad = $("#tt-pad"); if (pad) { let k = 0; ms.forEach((d, i) => { if (i % 2 === 0) setTimeout(() => { pad.classList.add("in"); setTimeout(() => pad.classList.remove("in"), d); }, k); k += d; }); }
}
let ttLast = "";
NET.sub(/^(hers|his)\/live$/, (m, s, parts) => {   // their hedgehog's nose (not mine: I tapped that one myself)
  if (parts[0] !== NET.partnerHog) return;
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) {} if (!d || d.k !== "tap" || !d.p) return;
  if (d.p === ttLast) return; ttLast = d.p; setTimeout(() => { ttLast = ""; }, 3000);
  playRhythm(d.p, NET.partner);
});
NET.sub(/^app\/\w+\/tap$/, (m, s, parts) => {       // their phone's tap pad
  if (parts[1] !== NET.partner) return;
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) {} if (!d || !d.p || Date.now() - (d.t || 0) > 60000) return;
  if (d.p === ttLast) return; ttLast = d.p; setTimeout(() => { ttLast = ""; }, 3000);
  playRhythm(d.p, NET.partner);
});
window.SPENCER_TAPTALK = {playRhythm};
const gameName = id => (SP.EXT[id] && SP.EXT[id].title) || ({snake: "Hoglet snake", memory: "Mushroom memory", school: "School"})[id] || id;

/* live updates of the open sheet + a small badge when the partner comes online / starts riding */
let lastG = "";
NET.on("presence", ({who}) => {
  if (who !== NET.partner) return;
  const g = playing(who);
  if (g === "rider" && lastG !== "rider") {
    SP.toast(`${NET.name(who)} is riding to Sofia. Open Play → Together to watch.`);
  }
  lastG = g;
  if (SP.sheet.classList.contains("on") && $("#tg-hb")) sheet();
});
NET.on("partner", () => { if (SP.sheet.classList.contains("on") && $("#tg-hb")) sheet(); });

window.SPENCER_TOGETHER = {open: sheet, online, playing, heartbeat, gameName: id => gameName(id)};
SP.EXT.together = {open: sheet, title: "Together"};
SP.section({title: "Together", sleepOk: true, note: () => NET.me ? `You and ${SP.esc(NET.name(NET.partner))}.` : "Connect once to see each other.",
  items: () => [{id: "together", name: "Together", icon: "i-heart", sub: () => NET.me ? (online(NET.partner) ? (playing(NET.partner) === "rider" ? "riding now!" : "online") : "offline") : "not connected"}]});
})();
