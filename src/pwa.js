/* ============================================================================================================
   pwa.js – installable app + notifications.
   - registers sw.js (offline cache, push handler) when the page is served over https (GitHub Pages)
   - "Install Spencer" button in Settings (Android/Chrome install prompt; iPhone: Share → Add to Home Screen)
   - notifications: subscribes this phone at the Cloudflare Worker (LK.push = {url, key, vapid}, from the setup link)
     and lets the other modules send one to the partner: SPENCER_PUSH.notify(who, tag, title, body)
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const LK = NET.LK;
/* v0.5: which release is running. "spencer-202612141300" -> "14 Dec 2026, 13:00". When it differs from the last one this phone ran,
   say so once (the old "ready: close and reopen" toast only showed if the app stayed open while the update arrived) */
const appVer = () => { const m = /(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(window.APP_VERSION || ""); if (!m) return "dev";
  return `${+m[3]} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m[2] - 1]} ${m[1]}, ${m[4]}:${m[5]}`; };
SP.appVer = appVer;
try { const seen = localStorage.getItem("aboop-seen-version"), now = window.APP_VERSION || "";
  if (now && seen && seen !== now) setTimeout(() => SP.toast(`Spencer was updated (version of ${appVer()}).`), 2500);
  if (now) localStorage.setItem("aboop-seen-version", now); } catch (e) {}
const canSW = "serviceWorker" in navigator && location.protocol === "https:";
let reg = null, installEvt = null;

const hadSW = canSW && !!navigator.serviceWorker.controller;   // first visit: no reload for the very first install
if (canSW) {
  navigator.serviceWorker.register("sw.js").then(r => {
    reg = r;
    r.addEventListener("updatefound", () => {
      const n = r.installing; if (!n) return;
      // v0.5: a new version took over: reload straight into it, unless a game is running (then say so; it loads next time)
      n.addEventListener("statechange", () => { if (n.state === "activated" && hadSW) { if (SP.G && SP.G.on) SP.toast("A new version of Spencer is ready: it opens next time you open the app."); else { const go = () => window.SPENCER_NY && SPENCER_NY.on ? setTimeout(go, 1000) : location.reload(); go(); } } });      // never in the middle of the fireworks
    });
    setInterval(() => r.update().catch(() => {}), 30 * 60000);
    // v0.5: also look for an update whenever the app comes back to the front (a phone often resumes it instead of reloading)
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") r.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("message", e => { const d = e.data || {}; if (d.type === "do") return later(d.what); if (d.type === "open" && d.tag === "ride" && d.who && window.SPENCER_LIVE) setTimeout(() => window.SPENCER_LIVE.watch(d.who), 1200); });
}
/* ---------- v0.8.7: one tap from outside ("Boop back" on a notification, the shortcuts under the app icon: ./?do=…) ----------
   Kept for a minute, so it survives the reload of an update, and done once as soon as the relay is there. */
const DO = {boop: 1, heartbeat: 1, word: 0, glow: 0};       // 1 = needs the connection
let boopT = 0;
/** a boop from the phone: their hedgehog dings, buzzes twice and blushes (the real "a-boop" can only come from a hedgehog) */
function boop() {
  if (!NET.connected || !NET.partner) return void SP.toast("Not connected right now."); if (Date.now() - boopT < 4000) return;
  boopT = Date.now(); const who = NET.name(NET.partner); NET.cmd(NET.partnerHog, "cue letter 80 80"); NET.pub(`app/${NET.me}/boop`, {t: boopT});
  notify(NET.partner, "boop", `${NET.name(NET.me)} booped you back`, "Your hedgehog blushed."); SP.toast(`Boop sent to ${who}.`); SP.blush(1500); SP.SND.boop(); if (window.SPENCER_NEIGHBOUR) SPENCER_NEIGHBOUR.heart(); return true;
}
NET.sub(/^app\/(kalina|frank)\/boop$/, (m, s, parts) => { if (parts[1] !== NET.partner) return; let d = null; try { d = JSON.parse(m.toString()); } catch (e) {} if (!d || Math.abs(Date.now() - d.t) > 6e4) return;
  SP.toast(`${NET.name(NET.partner)} booped you back!`); SP.S.love = SP.clamp(SP.S.love + 8); SP.blush(2500); SP.SND.coin(); SP.render(); if (window.SPENCER_NEIGHBOUR) SPENCER_NEIGHBOUR.heart(); });
const keep = v => { try { v ? sessionStorage.setItem("spencer-do", JSON.stringify(v)) : sessionStorage.removeItem("spencer-do"); } catch (e) {} };
let doing = null;
function later(what) { if (!(what in DO)) return; doing = {what, t: Date.now()}; keep(doing); go(); }
function go() {
  if (!doing) return; if (Date.now() - doing.t > 6e4) { doing = null; keep(); return; }
  if (DO[doing.what] && !NET.connected) { if (!doing.said && Date.now() - doing.t > 12000) { doing.said = 1; SP.toast(NET.configured() ? "Waiting for the connection…" : "Link the app to your hedgehog first."); } setTimeout(go, 300); return; }
  const w = doing.what; doing = null; keep();
  if (w === "boop") boop(); else if (w === "heartbeat") SPENCER_TOGETHER.heartbeat(); else if (w === "word") SP.startGame("word"); else if (w === "glow") SPENCER_GLOW.open();
}
{ const u = new URL(location.href), w = u.searchParams.get("do"); if (w) { u.searchParams.delete("do"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); setTimeout(() => later(w), 900); }
  else try { const k = JSON.parse(sessionStorage.getItem("spencer-do") || "null"); if (k && k.what in DO && Date.now() - k.t < 6e4) { doing = k; setTimeout(go, 900); } } catch (e) {} }
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;

/* ---------------- push ---------------- */
function b64uToBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
const pushReady = () => !!(LK.push && LK.push.url && LK.push.key && LK.push.vapid && canSW && "PushManager" in window && NET.me);
async function enablePush() {
  if (!pushReady()) throw new Error(LK.push ? "This browser can't receive notifications." : "Notifications need the setup link with the notification part (ask Frank).");
  const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error("Notifications were not allowed.");
  const r = reg || await navigator.serviceWorker.ready;
  let sub = await r.pushManager.getSubscription();
  if (!sub) sub = await r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64uToBytes(LK.push.vapid)});
  const res = await fetch(LK.push.url.replace(/\/$/, "") + "/subscribe", {method: "POST", headers: {"content-type": "application/json", "x-key": LK.push.key},
    body: JSON.stringify({who: NET.me, sub: sub.toJSON(), prefs: LK.pushPrefs || {}})});
  if (!res.ok) throw new Error("The notification server said no (" + res.status + ").");
  LK.pushOn = true; LK.pushWho = NET.me; LK.pushDay = new Date().toDateString(); NET.saveLK(); return true;
}
async function disablePush() {
  // v0.7.0: only THIS phone. The old call (DELETE /subscribe with just the person) removed every phone of that person. The new
  // address names this phone's own subscription; a worker that doesn't know it yet answers 404, and it then drops this phone
  // by itself at the next notification (the browser has already cancelled the subscription).
  let endpoint = "";
  try { const r = reg || await navigator.serviceWorker.ready, sub = await r.pushManager.getSubscription(); if (sub) { endpoint = sub.endpoint; await sub.unsubscribe(); } } catch (e) {}
  if (endpoint) try { await fetch(LK.push.url.replace(/\/$/, "") + "/unsubscribe", {method: "POST", headers: {"content-type": "application/json", "x-key": LK.push.key}, body: JSON.stringify({who: NET.me, endpoint})}); } catch (e) {}
  LK.pushOn = false; NET.saveLK();
}
/* v0.7.0 once a day a phone with notifications on registers itself again (and at once when another person logs in on it), so a
   phone that got lost on the server comes back by itself. If the phone's own permission is gone, the button says "off". */
async function healPush() {
  if (!LK.pushOn || !pushReady()) return;
  if (Notification.permission !== "granted") { LK.pushOn = false; NET.saveLK(); return; }
  if (LK.pushDay === new Date().toDateString() && LK.pushWho === NET.me) return;
  try { await enablePush(); } catch (e) { console.warn("[push]", e); }
}
NET.on("connect", () => setTimeout(healPush, 4000));
const sentAt = {};
/** ask the Worker to notify `who` (only if they enabled notifications; the Worker skips it when they're online) */
function notify(who, tag, title, body) {
  if (!LK.push || !LK.push.url || !LK.push.key || !who) return;
  const k = who + tag; if (Date.now() - (sentAt[k] || 0) < 60000) return; sentAt[k] = Date.now();   // max 1 per minute per kind
  fetch(LK.push.url.replace(/\/$/, "") + "/notify", {method: "POST", headers: {"content-type": "application/json", "x-key": LK.push.key},
    body: JSON.stringify({to: who, from: NET.me, tag, title, body})}).catch(() => {});
}
window.SPENCER_PUSH = {boop, later, notify, enablePush, disablePush, pushReady, healPush};

/* ---------------- Settings: "App" section, added below the existing settings ---------------- */
const origSet = SP.EXT.__settingsWrapped ? null : true;
const btnSet = $("#b-set");
if (btnSet && origSet) {
  SP.EXT.__settingsWrapped = true;
  const old = btnSet.onclick;
  btnSet.onclick = () => { old && old(); setTimeout(addAppSection, 0); };
}
function addAppSection() {
  const sh = SP.sheet; if (!sh.classList.contains("on") || $("#app-sec")) return;
  const d = document.createElement("div"); d.id = "app-sec";
  const conn = NET.configured() ? (NET.connected ? `connected as <b>${SP.esc(NET.name(NET.me) || LK.user)}</b>` : SP.esc(NET.statusMsg || "not connected")) : "not set up yet";
  const R1 = (id, ic, t, sub, right = "") => `<button class="srow" id="${id}"><i>${ic}</i><span><b>${t}</b><small>${sub}</small></span>${right || `<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`}</button>`;
  d.innerHTML = `<style>.srow{display:flex;align-items:center;gap:13px;width:100%;text-align:left;background:none;border-radius:16px;padding:9px 6px;min-height:62px;color:var(--ink)}.srow+.srow{border-top:1px solid var(--line);border-radius:0}.srow i{flex:none;width:42px;height:42px;border-radius:13px;background:var(--btn);display:grid;place-items:center}.srow i svg{width:25px;height:25px}.srow span{flex:1;min-width:0}.srow b{display:block;font-weight:600;font-size:16px}.srow small{display:block;font-size:13.5px;color:var(--soft);line-height:1.3}.srow .chev{width:18px;height:18px;flex:none;color:var(--soft)}.srow em{flex:none;font-style:normal;font-size:14px;font-weight:600;border-radius:99px;padding:5px 13px;background:var(--btn);color:var(--soft)}.srow em.on{background:#4f8526;color:#fff}</style>
    <h3>This phone</h3>
    ${standalone() ? "" : R1("app-inst", SP.ico("i-hog"), "Install Spencer", "On your home screen, like any other app")}
    ${R1("app-push", SP.em("letter"), "Notifications", "Letters, boops, rides and hugs, also when the app is closed", `<em class="${LK.pushOn ? "on" : ""}">${LK.pushOn ? "on" : "off"}</em>`)}
    ${R1("app-link", SP.ico("i-link"), "Hedgehog link", "Which hedgehog belongs to this phone")}
    <p id="app-msg" style="font-size:14px;margin:6px 4px 10px" role="status"></p>
    ${fold("adv", "Advanced", conn.replace(/<\/?b>/g, ""), `<p style="font-size:14px">Relay: ${conn}. ${NET.me ? `Progress is also saved there${NET.lastCloudSave ? ` (last: ${new Date(NET.lastCloudSave).toLocaleTimeString()})` : ""}, so it continues on a new phone. "Start over" erases it there too.` : "Progress is saved on this phone only."}</p>
      ${window.SPENCER_HEALTH ? R1("hl-open", SP.ico("i-heart"), "Health check", "How both hedgehogs are doing") : ""}
      ${NET.configured() ? R1("app-ctest", SP.em("bolt"), "Connection test", "Which way to the relay works on this network") : ""}
      <p id="app-ct" style="font-size:13px;margin-top:6px;line-height:1.45"></p>`)}
    <p style="font-size:14px;color:var(--soft);margin-top:14px">Looking for the next visit or the voice box? They live in <button id="app-tog" style="display:inline;min-height:0;padding:0;background:none;color:var(--red);font:inherit;font-weight:600">Together</button> now.</p>
    <p style="font-size:12px;opacity:.6;margin-top:16px">App version: ${appVer()}${(NET.hogStatus[NET.myHog] || {}).v ? ` · hedgehog firmware ${SP.esc(NET.hogStatus[NET.myHog].v)}` : ""}</p>
    <div id="hog-sec">${hogSwitchesHtml() || `<h3>Your hedgehog</h3><p style="font-size:14px">Link the app to your hedgehog first (App → Hedgehog link).</p>`}</div>`;
  sh.appendChild(d);
  tabify(sh, d);
  wireHogSwitches(); wireFolds(sh);
  const msg = t => { const m = $("#app-msg"); if (m) m.textContent = t; };
  const ib = $("#app-inst");
  if (ib) ib.onclick = async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r && r.outcome === "accepted") msg("Installed: Spencer is on your home screen."); installEvt = null; }
    else msg(/iphone|ipad/i.test(navigator.userAgent) ? "On iPhone: tap Share, then 'Add to Home Screen'." : "Use the browser menu (⋮) → 'Install app' or 'Add to Home screen'.");
  };
  const tg = $("#app-tog"); if (tg) tg.onclick = () => window.SPENCER_TOGETHER && SPENCER_TOGETHER.open();
  $("#app-push").onclick = async () => {
    const lab = on => { const m = $("#app-push em"); if (m) { m.textContent = on ? "on" : "off"; m.classList.toggle("on", on); } };
    try {
      if (LK.pushOn) { await disablePush(); lab(false); msg("Notifications are off on this phone. Your other devices keep theirs."); }
      else { await enablePush(); lab(true); msg("Notifications are on: rides, boops, heartbeats and hugs."); }
    } catch (err) { msg(err.message || String(err)); }
  };
  $("#app-link").onclick = () => SP.EXT.link.open();
  const ct = $("#app-ctest");
  if (ct) ct.onclick = async () => {   // v0.6.10: which route works on this network, and why not
    const o = $("#app-ct"), d = NET.diag || {}; ct.disabled = true;
    o.innerHTML = "Testing both routes… (up to 20 seconds)";
    const r = await NET.testRoutes(), line = (n, x) => `${SP.em(x.ok ? "yes" : "no")} <b>${n}</b>: ${SP.esc(x.why)} (${(x.ms / 1000).toFixed(1)} s)`;
    o.innerHTML = `${line("Direct (port 8084)", r.direct)}<br>${line("Bridge (port 443)", r.bridge)}<br>
      <span style="opacity:.7">Now: ${NET.connected ? "connected via " + NET.route_() : "not connected, trying " + (NET.route_ ? NET.route_() : "?")} · tries direct ${(d.tries || {}).direct || 0}, bridge ${(d.tries || {}).bridge || 0}${d.last ? " · last error " + SP.esc(d.last) : ""}</span>
      ${!NET.connected && r.bridge.ok ? `<br><button id="app-usebr" style="margin-top:6px">Use the bridge now</button>` : ""}`;
    ct.disabled = false;
    const ub = $("#app-usebr"); if (ub) ub.onclick = () => { NET.useBridge(true); o.innerHTML += "<br>Switched to the bridge, connecting…"; };
  };
}
/* v0.5 settings in tabs (owner: "a very long list to scroll"). Tabs: Hedgehog (the real one) · Spencer (the app pet) · App.
   Master switches, quiet hours, brightness and status stay in sight; the rest folds into dropdowns with a one-line summary.
   The open tab and the open folds are remembered on this phone (LK.setTab, LK.folds). */
const fold = (id, title, sum, inner) => `<details class="hzones fold" data-fold="${id}" ${(LK.folds || {})[id] ? "open" : ""}><summary><span style="flex:1">${title}</span><small style="opacity:.6;font-size:13px">${sum || ""}</small></summary><div class="foldin">${inner}</div></details>`;
function wireFolds(sh) {
  sh.querySelectorAll("details[data-fold]").forEach(d => d.ontoggle = () => { LK.folds = Object.assign({}, LK.folds, {[d.dataset.fold]: d.open}); NET.saveLK(); });
}
function tabify(sh, appSec) {
  const headEl = sh.querySelector(".sh-head"); if (!headEl || sh.querySelector(".stabs")) return;
  const hogSec = appSec.querySelector("#hog-sec");
  const pane = id => { const p = document.createElement("div"); p.className = "spane"; p.dataset.pane = id; return p; };
  const pHog = pane("hog"), pPet = pane("pet"), pApp = pane("app");
  // Spencer: everything core put in the sheet (name, sound, start over), with "Move progress" folded away
  const core = [...sh.children].filter(n => n !== headEl && n !== appSec);
  const mv = core.findIndex(n => n.tagName === "H3" && /Move progress/.test(n.textContent));
  core.forEach((n, i) => { if (mv < 0 || i < mv) pPet.appendChild(n); else if (i === mv) n.remove(); });
  if (mv >= 0) {
    const f = document.createElement("div"); f.innerHTML = fold("move", "Move progress", "to another phone or copy", ""); const box = f.querySelector(".foldin");
    core.slice(mv + 1).forEach(n => box.appendChild(n)); pPet.appendChild(f.firstElementChild);
  }
  for (const x of (SP.petSettings || []).slice().sort((a, b) => a.order - b.order)) pPet.appendChild(x.make(fold));   // v0.7.0 diary, earlier days
  if (hogSec) pHog.appendChild(hogSec);
  pApp.appendChild(appSec);
  const tabs = document.createElement("div"); tabs.className = "stabs"; tabs.setAttribute("role", "tablist");
  const T = [["hog", "Hedgehog"], ["pet", SP.esc(SP.S.name || "Spencer")], ["app", "App"]];
  tabs.innerHTML = `<style>.stabs{display:flex;gap:6px;position:sticky;top:-1px;z-index:2;background:var(--panel);padding:8px 0 10px;margin:0 0 4px}
    .stabs button{flex:1;min-height:44px;border-radius:22px;font-size:15px;padding:6px 4px}.stabs button[aria-selected="true"]{background:var(--red);color:#fff}
    .spane{display:none}.spane.on{display:block}.spane > h3:first-child,.spane > div > h3:first-child{margin-top:4px}
    .fold summary{gap:8px}.fold .foldin{padding:0 0 6px 6px}</style>` +
    T.map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="false">${t}</button>`).join("");
  headEl.after(tabs); tabs.after(pHog, pPet, pApp);
  if (window.SPENCER_FIND) { headEl.insertAdjacentHTML("afterend", window.SPENCER_FIND.bar()); window.SPENCER_FIND.wire(sh); }
  sh.style.minHeight = "min(78dvh, 640px)";   // the sheet keeps its size when switching tabs; other sheets get their own size back
  if (!sh.__tabWatch) { sh.__tabWatch = new MutationObserver(() => { if (!sh.querySelector(".stabs")) sh.style.minHeight = ""; }); sh.__tabWatch.observe(sh, {childList: true}); }
  const show = id => { tabs.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === id)); sh.querySelectorAll(".spane").forEach(p => p.classList.toggle("on", p.dataset.pane === id)); LK.setTab = id; NET.saveLK(); sh.scrollTop = 0; };
  tabs.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => show(b.dataset.tab));
  show(LK.setTab || (NET.me && NET.myHog ? "hog" : "pet"));
}
/* ---------------- Settings: my real hedgehog ----------------
   Retained on app/<me>/hogset = {s, v, l, b, vo, vs, g, gb, t}. Only my own app may publish there (relay rules), and my
   hedgehog reads it when it connects, also after sleeping. s/v/l = sounds, vibration, lights on; b = light brightness 8..255;
   v0.3 (firmware 0.3.0): vo = volume %, vs = vibration strength %, g = battery gauge 0 off / 1 a minute after docking / 2 always,
   gb = gauge brightness 8..255. Older firmware ignores the new fields. Game levels (LK.gamefx) stay on this phone. */
const HS_KEYS = [["s", "Sounds", "voice clips and chirps"], ["v", "Vibration", "taps, heartbeats, shivers"], ["l", "Lights", "cheeks and the mushroom glow"]];
const GAUGE = [["0", "Off"], ["1", "1 min after docking"], ["2", "Always"]];
function hogSet() {   // the newest of: what the relay holds, what this phone last set
  const r = (NET.me && NET.hogset[NET.me]) || null, l = LK.hogset || null;
  return Object.assign({s: 1, v: 1, l: 1}, r && l ? ((r.t || 0) >= (l.t || 0) ? r : l) : (r || l || {}));
}
const gamefx = () => Object.assign({s: 100, v: 100}, LK.gamefx || {});
function slider(id, label, sub, val, min = 0, max = 100, step = 5, dis = false, unit = " %") {
  return `<label class="hsb" for="${id}"><span>${label} <b id="${id}v" data-unit="${unit}">${unit === "min" && +val === 0 ? "off" : val + (unit === "min" ? " min" : unit)}</b><small>${sub}</small></span>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" ${dis ? "disabled" : ""}></label>`;
}
function hogCard() {
  const st = NET.hogStatus[NET.myHog];
  if (!st) return `<div class="hcard"><b>No news from your hedgehog yet.</b><small>It reports in when it is awake and online.</small></div>`;
  if (!st.on) return `<div class="hcard"><b>Your hedgehog is asleep.</b><small>Battery ${st.pct ?? "?"} % when it fell asleep. A nose press or the station wakes it.</small></div>`;
  const docked = !!st.dock, p = docked && st.gp ? st.gp : st.pct;
  const bat = st.full ? "full" : `${p} %${docked ? (st.chg ? ", charging on the station" : ", on the station") : ""}`;
  const sig = st.rssi > -60 ? "strong" : st.rssi > -72 ? "good" : st.rssi > -82 ? "weak" : "very weak";
  const rr = st.rr && !/power-on|deep sleep|restart command/.test(st.rr) ? `<small style="color:#b3261e">Last restart: ${SP.esc(st.rr)}</small>` : "";
  return `<div class="hcard"><b>Battery ${SP.esc(String(bat))}</b><small>Wi-Fi ${sig} (${st.rssi} dBm) · firmware ${SP.esc(st.v || "?")}${st.up ? ` · awake ${Math.round(st.up / 60)} min` : ""}</small>${rr}</div>`;
}
function hogSwitchesHtml() {
  if (!NET.me || !NET.myHog) return "";
  const h = hogSet(), st = NET.hogStatus[NET.myHog] || {}, gfx = gamefx();
  const newFw = st.v && st.v.localeCompare("0.3.0", undefined, {numeric: true}) >= 0;
  const g = String(h.g ?? st.g ?? 1);
  return `<h3>Your hedgehog</h3>
    <div id="hs-card">${hogCard()}</div>` + hogBody(h, st, gfx, newFw, g);
}
function hogBody(h, st, gfx, newFw, g) {
  return `<style>.hsw{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid rgba(0,0,0,.08)}
    .hsw small{display:block;opacity:.7;font-size:13px}.hsw input{appearance:none;-webkit-appearance:none;flex:none;width:52px;height:30px;border-radius:15px;
    background:#c9c4bb;position:relative;cursor:pointer;transition:background .2s;margin:0}.hsw input::after{content:"";position:absolute;top:3px;left:3px;
    width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .2s}
    .hsw input:checked{background:var(--red)}.hsw input:checked::after{left:25px}.hsw input:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
    .hsb{display:block;padding:10px 0;border-top:1px solid rgba(0,0,0,.08)}.hsb span{display:flex;justify-content:space-between;flex-wrap:wrap;gap:0 8px}
    .hzones{border-top:1px solid rgba(0,0,0,.08);padding:4px 0 6px}.hzones summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-size:15px;opacity:.85;list-style:none}
    .hzones summary::-webkit-details-marker{display:none}.hzones summary::before{content:"▸";width:18px;display:inline-block}.hzones[open] summary::before{content:"▾"}
    .hzones .hsb{padding-left:12px}
    .hsb small{display:block;width:100%;opacity:.7;font-size:13px}.hsb input{width:100%;height:44px;accent-color:var(--red);margin:4px 0 0}.hsb input:disabled{opacity:.4}
    .hcard{background:rgba(200,32,26,.07);border-radius:14px;padding:12px 14px;margin:6px 0 10px}.hcard b{display:block}.hcard small{display:block;font-size:13px;opacity:.8;margin-top:2px}
    .hseg{display:flex;gap:6px;margin-top:6px}.hseg button{flex:1;min-height:44px;padding:6px 4px;font-size:14px}.hseg button[aria-pressed="true"]{background:var(--red);color:#fff}</style>
    <p style="font-size:14px">What your real hedgehog may do. Boops still arrive and count when something is off.</p>
    ${HS_KEYS.map(([k, t, sub]) => `<label class="hsw" for="hs-${k}"><span>${t}<small>${sub}</small></span><input type="checkbox" role="switch" id="hs-${k}" ${h[k] ? "checked" : ""}></label>`).join("")}
    ${quietHtml(h, st)}
    ${tricksHtml(h, st)}
    ${slider("hs-b", "Brightness", "the mushroom glows most evenly near 100 %", pct(h.b), 10, 100, 5, !h.l)}
    ${zonesHtml(h, st)}
    ${newFw ? fold("vol", "Volume and vibration strength", `${h.vo ?? st.vo ?? 60} % · ${h.vs ?? st.vs ?? 100} %`,
      slider("hs-vo", "Volume", "voice clips and sounds", h.vo ?? st.vo ?? 60, 0, 100, 5, !h.s) +
      slider("hs-vs", "Vibration strength", "for everything: boops, hugs, games", h.vs ?? st.vs ?? 100, 0, 100, 5, !h.v)) +
      fold("gauge", "Battery on the station", GAUGE.find(x => x[0] === g)[1].toLowerCase(),
      `<div class="hsb"><span><small>while he charges, the base ring shows how full he is: green, orange or red; the LED that is filling breathes</small></span>
        <div class="hseg" role="group" aria-label="Battery gauge">${GAUGE.map(([v, t]) => `<button type="button" data-g="${v}" aria-pressed="${g === v}">${t}</button>`).join("")}</div></div>
      ${slider("hs-gb", "Gauge brightness", "dimmer at night by itself", pct(h.gb ?? st.gb ?? 90), 10, 100, 5, g === "0")}`) :
      `<p style="font-size:13px;opacity:.75">Volume, vibration strength and the battery gauge appear here once your hedgehog runs firmware 0.3.0.</p>`}
    ${fold("games", "In games", `sounds ${gfx.s} % · vibration ${gfx.v} %`, `<p style="font-size:14px">How loud and strong your hedgehog plays along in the motion games (each game also has its own quick sliders).</p>
    ${slider("gfx-s", "Game sounds", "hoof clops, splashes, fanfares", gfx.s)}
    ${slider("gfx-v", "Game vibration", "jumps, bites, rumbles", gfx.v)}`)}
    ${fold("bed", "Bedtime on the station", bed().sleep ? "sleeps while charging" : "off", bedHtml(h, st))}
    <p id="hs-msg" style="font-size:13px;margin-top:6px">${hogConfirm()}</p>`;
}
/* v0.5 bedtime on the station. On this phone (LK.bed): sleep = Spencer sleeps while the real one charges, lull = a lullaby here
   when he falls asleep, roo = a rooster here when he is lifted off, lv = their volume %. On the hedgehog (hogset, firmware 0.4.7; 0.4.10: also in quiet hours):
   sn = snoring minutes after docking (0 off), sl = snoring level %, yw = a yawn when lifted off after a nap. Never in quiet hours. */
const bed = () => Object.assign({sleep: 1, lull: 1, roo: 1, lv: 60}, LK.bed || {});
SP.bed = bed;
SP.hogSet = () => hogSet(); SP.sendHogSet = h => sendHogSet(h);   // v0.6.6: lights out (nightlight.js) sets dk
function bedHtml(h, st) {
  const b = bed(), fw = st.v && st.v.localeCompare("0.4.7", undefined, {numeric: true}) >= 0;
  const sw = (id, t, sub, on, dis = false) => `<label class="hsw" for="${id}"><span>${t}<small>${sub}</small></span><input type="checkbox" role="switch" id="${id}" ${on ? "checked" : ""} ${dis ? "disabled" : ""}></label>`;
  return `<p style="font-size:14px">While your hedgehog charges, ${SP.esc(SP.S.name)} sleeps in the app. Lifting it off wakes him up.</p>
    ${sw("bd-sleep", "Sleeps while charging", "off: the station only charges", b.sleep)}
    ${sw("bd-lull", "Lullaby on this phone", "when he falls asleep", b.lull, !b.sleep)}
    ${sw("bd-roo", "Rooster on this phone", "when he wakes up", b.roo, !b.sleep)}
    ${slider("bd-lv", "Phone volume for these", "lullaby and rooster", b.lv, 10, 100, 10, !b.sleep)}
    ${fw ? slider("bd-sn", "Snoring on the hedgehog", "for the first minutes on the station, also in quiet hours (0 = off)", h.sn ?? st.sn ?? 2, 0, 10, 1, !h.s, "min") +
      slider("bd-sl", "Snoring volume", "soft is cosier", h.sl ?? st.sl ?? 50, 10, 100, 10, !h.s) +
      sw("bd-yw", "Yawn when lifted off", "after a nap of at least 20 s", (h.yw ?? st.yw ?? 1) ? 1 : 0, !h.s)
      : `<p style="font-size:13px;opacity:.75">Snoring and yawning on the hedgehog appear here once it runs firmware 0.4.7.</p>`}`;
}
function wireBed() {
  const setB = o => { LK.bed = Object.assign(bed(), o); NET.saveLK(); };
  const tog = (id, k, after) => { const el = $("#" + id); if (el) el.onchange = () => { setB({[k]: el.checked ? 1 : 0}); if (after) after(el.checked); }; };
  tog("bd-sleep", "sleep", on => { ["bd-lull", "bd-roo", "bd-lv"].forEach(i => { const d = $("#" + i); if (d) d.disabled = !on; }); if (window.SPENCER_REALHOG) window.SPENCER_REALHOG.onStatus(); });
  tog("bd-lull", "lull", on => { if (on && window.SPENCER_BED) window.SPENCER_BED.lullaby(6); });
  tog("bd-roo", "roo", on => { if (on && window.SPENCER_BED) window.SPENCER_BED.rooster(); });
  wireSlider("bd-lv", v => { setB({lv: v}); if (window.SPENCER_BED) window.SPENCER_BED.rooster(); });
  wireSlider("bd-sn", v => { const h = hogSet(); h.sn = v; sendHogSet(h); });
  wireSlider("bd-sl", v => { const h = hogSet(); h.sl = v; if (h.sn === undefined) h.sn = 2; sendHogSet(h); });
  const yw = $("#bd-yw"); if (yw) yw.onchange = () => { const h = hogSet(); h.yw = yw.checked ? 1 : 0; sendHogSet(h); };
}
/* v0.5 quiet hours (firmware 0.4.11, hogset qo / qf / qt): no boop sounds, voice lines or dock / pick-up lines between these hours,
   in the hedgehog's own time. Default on, 22–08. Bedtime snoring and the yawn have their own switches and ignore these. */
function quietHtml(h, st) {
  if (!(st.v && st.v.localeCompare("0.4.11", undefined, {numeric: true}) >= 0)) return "";
  const on = (h.qo ?? st.qo ?? 1) ? 1 : 0, f = h.qf ?? st.qf ?? 22, t = h.qt ?? st.qt ?? 8;
  const opts = sel => Array.from({length: 24}, (_, i) => `<option value="${i}" ${i === +sel ? "selected" : ""}>${String(i).padStart(2, "0")}:00</option>`).join("");
  return `<label class="hsw" for="hs-qo"><span>Quiet hours<small>no sounds at night (vibration still works, lights dim); in the hedgehog's own time</small></span><input type="checkbox" role="switch" id="hs-qo" ${on ? "checked" : ""}></label>
    <div class="hsb" style="display:flex;gap:10px;align-items:center;border-top:0;padding-top:0"><label style="flex:1">from <select id="hs-qf" ${on ? "" : "disabled"} style="width:100%;min-height:44px">${opts(f)}</select></label>
    <label style="flex:1">until <select id="hs-qt" ${on ? "" : "disabled"} style="width:100%;min-height:44px">${opts(t)}</select></label></div>`;
}
/* v0.5 tricks (firmware 0.5.0, hogset tm = on/off, tk = bit mask): how the hedgehog reacts to being handled */
const TRICK_BITS = [["spin", "Spin around", "whee!"], ["dizzy", "Spin 3 times", "dizzy"], ["taps", "Pats", "peep / giggle / purr"], ["flip", "Upside down", "help!"],
  ["headrush", "Held upside down", "blood rush"], ["cradle", "Rocked gently", "lullaby"], ["toss", "Tossed + caught", "oof"], ["shake", "Shaken", "grumpy"],
  ["pump", "Pumped forward / back", "police!"], ["battery", "Docked / lifted", "battery colour on the cheeks"]];
function tricksHtml(h, st) {
  if (!(st.v && st.v.localeCompare("0.5.0", undefined, {numeric: true}) >= 0)) return "";
  const on = (h.tm ?? st.tm ?? 1) ? 1 : 0, mask = h.tk ?? st.tk ?? 1023;
  return `<label class="hsw" for="hs-tm"><span>Tricks<small>reactions when she spins, pats, rocks or shakes it (outside games)</small></span><input type="checkbox" role="switch" id="hs-tm" ${on ? "checked" : ""}></label>
    <details class="hzones" ${LK.tricksOpen ? "open" : ""} id="hs-tkd"><summary>Which tricks</summary>
    ${TRICK_BITS.map(([k, n, sub], i) => `<label class="hsw" for="hs-tk${i}" style="padding-left:12px"><span>${n}<small>${sub}</small></span><input type="checkbox" role="switch" id="hs-tk${i}" data-bit="${i}" ${(mask >> i) & 1 ? "checked" : ""} ${on ? "" : "disabled"}></label>`).join("")}
    </details>`;
}
function wireTricks() {
  const tm = $("#hs-tm"); if (!tm) return;
  const d = $("#hs-tkd"); if (d) d.ontoggle = () => { LK.tricksOpen = d.open; NET.saveLK(); };
  const send = () => { const h = hogSet(); h.tm = tm.checked ? 1 : 0; let m = 0; document.querySelectorAll("[data-bit]").forEach(b => { if (b.checked) m |= 1 << +b.dataset.bit; b.disabled = !tm.checked; }); h.tk = m; sendHogSet(h); };
  tm.onchange = send; document.querySelectorAll("[data-bit]").forEach(b => b.onchange = send);
}
function wireQuiet() {
  const qo = $("#hs-qo"), qf = $("#hs-qf"), qt = $("#hs-qt"); if (!qo) return;
  const send = () => { const h = hogSet(); h.qo = qo.checked ? 1 : 0; h.qf = +qf.value; h.qt = +qt.value; sendHogSet(h); qf.disabled = qt.disabled = !qo.checked; };
  qo.onchange = send; qf.onchange = send; qt.onchange = send;
}
/* v0.5 per-light brightness (firmware 0.4.13, hogset tl / tr / tb / tc in %, 5–100), on top of the master Brightness.
   Folded away under the master slider to save space; each change blushes once on the hedgehog so she sees the result. */
function zonesHtml(h, st) {
  if (!(st.v && st.v.localeCompare("0.4.13", undefined, {numeric: true}) >= 0)) return "";
  const v = k => h[k] ?? st[k] ?? 100, dis = !h.l;
  return `<details class="hzones" ${LK.zonesOpen ? "open" : ""} id="hs-zd"><summary>Each light separately</summary>
    ${slider("hz-tl", "Left cheek", "", v("tl"), 5, 100, 5, dis)}${slider("hz-tr", "Right cheek", "", v("tr"), 5, 100, 5, dis)}
    ${slider("hz-tb", "Base ring", "the ring on the station's base", v("tb"), 5, 100, 5, dis)}${slider("hz-tc", "Mushroom ring", "the ring in the mushroom cap", v("tc"), 5, 100, 5, dis)}
  </details>`;
}
function wireZones() {
  const d = $("#hs-zd"); if (d) d.ontoggle = () => { LK.zonesOpen = d.open; NET.saveLK(); };
  [["hz-tl", "tl"], ["hz-tr", "tr"], ["hz-tb", "tb"], ["hz-tc", "tc"]].forEach(([id, k]) => wireSlider(id, v => { const h = hogSet(); h[k] = v; sendHogSet(h); }));
}
function pct(b) { return Math.round(((b || 255) / 255) * 20) * 5; }           // 8..255 -> 10..100 % in steps of 5
function hogConfirm() {
  const st = NET.hogStatus[NET.myHog], h = hogSet(), want = `${+!!h.s}${+!!h.v}${+!!h.l}`;
  if (!st || !st.o) return "";
  const near = (a, b, d) => a === undefined || b === undefined || Math.abs(a - b) <= d;
  const same = st.o === want && near(h.b, st.br, 3) && near(h.vo, st.vo, 1) && near(h.vs, st.vs, 1) && near(h.g, st.g, 0) && near(h.gb, st.gb, 3) &&
    near(h.sn, st.sn, 0) && near(h.sl, st.sl, 1) && near(h.qo === undefined ? undefined : +!!h.qo, st.qo, 0) && near(h.qf, st.qf, 0) && near(h.qt, st.qt, 0) &&
    near(h.tl, st.tl, 0) && near(h.tr, st.tr, 0) && near(h.tb, st.tb, 0) && near(h.tc, st.tc, 0) && near(h.tm === undefined ? undefined : +!!h.tm, st.tm, 0) && near(h.tk, st.tk, 0) && near(h.yw === undefined ? undefined : +!!h.yw, st.yw, 0);
  return same ? "Your hedgehog has these settings." : (st.on ? "Sending to your hedgehog…" : "Your hedgehog is asleep: it switches when it wakes up.");
}
function sendHogSet(h) {
  h.t = Date.now(); LK.hogset = Object.assign({}, h); NET.saveLK(); NET.hogset[NET.me] = h;
  const ok = NET.pub(`app/${NET.me}/hogset`, h, {retain: true, qos: 1});
  const m = $("#hs-msg"); if (m) m.textContent = ok ? hogConfirm() || "Saved. Your hedgehog picks it up as soon as it is online." : "Saved on this phone. Not connected right now: it is sent when the app reconnects.";
  if (!ok) pendingHogSet = true;
}
function wireSlider(id, onSet) {
  const el = $("#" + id); if (!el) return;
  el.oninput = () => { const v = $("#" + id + "v"); if (!v) return; const u = v.dataset.unit || " %"; v.textContent = u === "min" ? (+el.value ? el.value + " min" : "off") : el.value + u; };
  el.onchange = () => onSet(+el.value);
}
function wireHogSwitches() {
  wireSlider("hs-b", v => { const h = hogSet(); h.b = Math.max(8, Math.round(v * 2.55)); sendHogSet(h); });
  wireSlider("hs-vo", v => { const h = hogSet(); h.vo = v; sendHogSet(h); });
  wireSlider("hs-vs", v => { const h = hogSet(); h.vs = v; sendHogSet(h); });
  wireSlider("hs-gb", v => { const h = hogSet(); h.gb = Math.max(8, Math.round(v * 2.55)); if (h.g === undefined) h.g = 1; sendHogSet(h); });
  wireBed(); wireQuiet(); wireZones(); wireTricks();
  wireSlider("gfx-s", v => { LK.gamefx = Object.assign(gamefx(), {s: v}); NET.saveLK(); NET.cue("ding"); });
  wireSlider("gfx-v", v => { LK.gamefx = Object.assign(gamefx(), {v: v}); NET.saveLK(); NET.cue("tick"); });
  document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
    const h = hogSet(); h.g = +b.dataset.g; if (h.gb === undefined) h.gb = (NET.hogStatus[NET.myHog] || {}).gb || 90; sendHogSet(h);
    document.querySelectorAll("[data-g]").forEach(x => x.setAttribute("aria-pressed", x === b));
    const gb = $("#hs-gb"); if (gb) gb.disabled = h.g === 0;
  });
  for (const [k] of HS_KEYS) {
    const el = $("#hs-" + k); if (!el) continue;
    el.onchange = () => {
      const h = hogSet(); h[k] = el.checked ? 1 : 0;
      const dep = {l: ["hs-b", "hz-tl", "hz-tr", "hz-tb", "hz-tc"], s: ["hs-vo", "bd-sn", "bd-sl", "bd-yw"], v: ["hs-vs"]}[k] || [];
      dep.forEach(id => { const d = $("#" + id); if (d) d.disabled = !el.checked; });
      sendHogSet(h);
    };
  }
}
let pendingHogSet = false;
NET.on("status", s => { if (s === "on" && pendingHogSet && NET.me) { pendingHogSet = false; NET.pub(`app/${NET.me}/hogset`, hogSet(), {retain: true, qos: 1}); } });
NET.on("hogStatus", ({hog}) => {
  if (hog !== NET.myHog) return;
  const m = $("#hs-msg"); if (m) m.textContent = hogConfirm();
  const c = $("#hs-card"); if (c) c.innerHTML = hogCard();
});

if (NET.fromSetupLink) setTimeout(() => SP.toast("Set up! Connecting to your hedgehog…"), 900);
})();
