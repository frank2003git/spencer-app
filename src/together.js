/* ============================================================================================================
   together.js – the partner menu: is the other one online, how is their Spencer doing, who is ahead,
   a heartbeat buzz to their hedgehog, and "watch their ride" when they are riding to Sofia.
   Reads the partner's cloud save (NET.partnerSave), presence and hedgehog status. Nothing is written here except
   the public "vib heart" command to the partner's hedgehog (allowed for phones by the relay rules).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const EMP = () => window.SPENCER_EMPIRE;
const GAMES = [["rider", "Ride to Sofia"], ["blade", "Pirate blade"], ["roll", "Hoglet roll"], ["mirror", "Mirror me"], ["snake", "Hoglet snake"], ["catch", "Apple catch"], ["memory", "Mushroom memory"]];

function ago(t) { if (!t) return "a while ago"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; }
function online(who) { const p = NET.presence[who]; return !!(p && p.on && Date.now() - (p.t || p.rx || 0) < 150000); }
function playing(who) { const p = NET.presence[who]; return online(who) && p.g ? p.g : ""; }

const css = document.createElement("style");
css.textContent = `
.tg-card{display:flex;gap:12px;align-items:center;padding:12px;border-radius:18px;background:var(--btn);margin-bottom:10px}
.tg-card svg{width:46px;height:46px;flex:none}.tg-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#9a9384;margin-right:6px}
.tg-dot.on{background:#3fae4a;box-shadow:0 0 0 3px #3fae4a33}
.tg-t{width:100%;border-collapse:collapse;font-size:15px}.tg-t td,.tg-t th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:right}
.tg-t td:first-child,.tg-t th:first-child{text-align:left;color:var(--soft)}.tg-t .win{font-weight:700}.tg-t .win::after{content:" ♛";color:#e0a21b}
.tg-live{background:var(--red);color:#fff;font-weight:600;animation:tgPulse 1.4s ease-in-out infinite}@keyframes tgPulse{50%{filter:brightness(1.15)}}
`;
document.head.appendChild(css);

function hogLine(hog) {
  const s = NET.hogStatus[hog]; if (!s) return "no news from their hedgehog yet";
  if (!s.on) return "their hedgehog is asleep";
  const bits = ["their hedgehog is awake"]; if (s.dock) bits.push("on the mushroom"); if (s.pct) bits.push(`battery ${s.pct} %`);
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
    <p style="font-size:14px;margin-top:-4px">A heartbeat makes ${SP.esc(name)}'s hedgehog buzz like a heart, wherever it is.</p>`;
  if (P) {
    const best = (s, id) => (s.best && s.best[id]) || 0, pe = P.emp || null, me_e = S.emp || null;
    html += `<h3>${SP.esc(S.name)} and ${SP.esc(P.name || "Spencer")}</h3><table class="tg-t"><tr><th></th><th>You</th><th>${SP.esc(name)}</th></tr>
      ${row("Level", S.lvl, P.lvl)}${row("Acorns", S.acorns, P.acorns)}${row("Boops", S.boops, P.boops)}
      ${row("km ridden", Math.round(S.rideKm || 0), Math.round(P.rideKm || 0))}
      ${E ? row("Empire worth", me_e ? E.worth(me_e) : 0, pe ? E.worth(pe) : 0, fmtN) : ""}
      ${row("Dutch lessons", (S.lang && S.lang.nl && S.lang.nl.lessons) || 0, (P.lang && P.lang.nl && P.lang.nl.lessons) || 0)}
      ${row("Bulgarian lessons", (S.lang && S.lang.bg && S.lang.bg.lessons) || 0, (P.lang && P.lang.bg && P.lang.bg.lessons) || 0)}
      ${GAMES.map(([id, n]) => (best(S, id) || best(P, id)) ? row(n, best(S, id), best(P, id)) : "").join("")}</table>
      <p style="font-size:13px;color:var(--soft);margin-top:8px">${SP.esc(name)}'s progress was saved ${ago(NET.partnerSaveT)}.</p>`;
  } else html += `<p>${SP.esc(name)}'s Spencer hasn't been saved to the relay yet. As soon as ${SP.esc(name)} opens the app with a connection, you'll see it here.</p>`;
  SP.openSheet(html);
  const w = $("#tg-watch"); if (w) w.onclick = () => window.SPENCER_LIVE && window.SPENCER_LIVE.watch(who);
  $("#tg-hb").onclick = () => {
    if (Date.now() - hbT < 4000) return SP.toast("One heartbeat at a time.");
    if (!NET.connected) return SP.toast("Not connected right now.");
    hbT = Date.now(); NET.cmd(NET.partnerHog, "vib heart"); SP.blush(1500); SP.tone(90, 70, .12, "sine", .3); SP.tone(90, 70, .12, "sine", .3, .22);
    SP.toast(`Heartbeat sent to ${name}'s hedgehog.`);
    if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(who, "heartbeat", `${NET.name(me)} sent you a heartbeat`, "Your hedgehog just buzzed.");
  };
}
const gameName = id => (SP.EXT[id] && SP.EXT[id].title) || ({snake: "Hoglet snake", catch: "Apple catch", memory: "Mushroom memory", school: "School"})[id] || id;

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

window.SPENCER_TOGETHER = {open: sheet, online, playing};
SP.EXT.together = {open: sheet, title: "Together"};
SP.section({title: "Together", sleepOk: true, note: () => NET.me ? `You and ${SP.esc(NET.name(NET.partner))}.` : "Connect once to see each other.",
  items: () => [{id: "together", name: "Together", icon: "i-heart", sub: () => NET.me ? (online(NET.partner) ? (playing(NET.partner) === "rider" ? "riding now!" : "online") : "offline") : "not connected"}]});
})();
