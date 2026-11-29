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
const canSW = "serviceWorker" in navigator && location.protocol === "https:";
let reg = null, installEvt = null;

if (canSW) {
  navigator.serviceWorker.register("sw.js").then(r => {
    reg = r;
    r.addEventListener("updatefound", () => {
      const n = r.installing; if (!n) return;
      n.addEventListener("statechange", () => { if (n.state === "installed" && navigator.serviceWorker.controller) SP.toast("A new version of Spencer is ready: close and reopen the app."); });
    });
    setInterval(() => r.update().catch(() => {}), 30 * 60000);
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("message", e => { const d = e.data || {}; if (d.type === "open" && d.tag === "ride" && d.who && window.SPENCER_LIVE) setTimeout(() => window.SPENCER_LIVE.watch(d.who), 1200); });
}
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
  LK.pushOn = true; NET.saveLK(); return true;
}
async function disablePush() {
  try { const r = reg || await navigator.serviceWorker.ready, sub = await r.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  try { await fetch(LK.push.url.replace(/\/$/, "") + "/subscribe", {method: "DELETE", headers: {"content-type": "application/json", "x-key": LK.push.key}, body: JSON.stringify({who: NET.me})}); } catch (e) {}
  LK.pushOn = false; NET.saveLK();
}
const sentAt = {};
/** ask the Worker to notify `who` (only if they enabled notifications; the Worker skips it when they're online) */
function notify(who, tag, title, body) {
  if (!LK.push || !LK.push.url || !LK.push.key || !who) return;
  const k = who + tag; if (Date.now() - (sentAt[k] || 0) < 60000) return; sentAt[k] = Date.now();   // max 1 per minute per kind
  fetch(LK.push.url.replace(/\/$/, "") + "/notify", {method: "POST", headers: {"content-type": "application/json", "x-key": LK.push.key},
    body: JSON.stringify({to: who, from: NET.me, tag, title, body})}).catch(() => {});
}
window.SPENCER_PUSH = {notify, enablePush, disablePush, pushReady};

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
  d.innerHTML = `<h3>App</h3>
    <p style="font-size:14px">Relay: ${conn}. ${NET.me ? `Progress is also saved on the relay${NET.lastCloudSave ? ` (last: ${new Date(NET.lastCloudSave).toLocaleTimeString()})` : ""}, so it continues on a new phone. "Start over" erases it there too.` : "Progress is saved on this phone only."}</p>
    <div class="row">
      ${standalone() ? "" : `<button id="app-inst">Install Spencer</button>`}
      <button id="app-push">${LK.pushOn ? "Notifications: on" : "Notifications: off"}</button>
      <button id="app-link">Hedgehog link</button>
    </div><p id="app-msg" style="font-size:14px;margin-top:8px"></p>${hogSwitchesHtml()}`;
  sh.appendChild(d);
  wireHogSwitches();
  const msg = t => { const m = $("#app-msg"); if (m) m.textContent = t; };
  const ib = $("#app-inst");
  if (ib) ib.onclick = async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r && r.outcome === "accepted") msg("Installed: Spencer is on your home screen."); installEvt = null; }
    else msg(/iphone|ipad/i.test(navigator.userAgent) ? "On iPhone: tap Share, then 'Add to Home Screen'." : "Use the browser menu (⋮) → 'Install app' or 'Add to Home screen'.");
  };
  $("#app-push").onclick = async e => {
    try {
      if (LK.pushOn) { await disablePush(); e.target.textContent = "Notifications: off"; msg("Notifications are off on this phone."); }
      else { await enablePush(); e.target.textContent = "Notifications: on"; msg("Notifications are on: rides, boops, heartbeats and hugs."); }
    } catch (err) { msg(err.message || String(err)); }
  };
  $("#app-link").onclick = () => SP.EXT.link.open();
}
/* ---------------- Settings: switches for my real hedgehog (sound / vibration / lights) ----------------
   Retained on app/<me>/hogset = {s, v, l, t}. Only my own app may publish there (relay rules), and my hedgehog reads it
   when it connects, also after sleeping. Everything is on until someone switches it off. */
const HS_KEYS = [["s", "Sounds", "voice clips and chirps"], ["v", "Vibration", "taps, heartbeats, shivers"], ["l", "Lights", "cheeks and the mushroom glow"]];
function hogSet() {   // the newest of: what the relay holds, what this phone last set
  const r = (NET.me && NET.hogset[NET.me]) || null, l = LK.hogset || null;
  return Object.assign({s: 1, v: 1, l: 1}, r && l ? ((r.t || 0) >= (l.t || 0) ? r : l) : (r || l || {}));
}
function hogSwitchesHtml() {
  if (!NET.me || !NET.myHog) return "";
  const h = hogSet();
  return `<h3>Your hedgehog</h3><p style="font-size:14px">What your real hedgehog may do. Boops still arrive and count when something is off.</p>
    <style>.hsw{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid rgba(0,0,0,.08)}
    .hsw small{display:block;opacity:.7;font-size:13px}.hsw input{appearance:none;-webkit-appearance:none;flex:none;width:52px;height:30px;border-radius:15px;
    background:#c9c4bb;position:relative;cursor:pointer;transition:background .2s;margin:0}.hsw input::after{content:"";position:absolute;top:3px;left:3px;
    width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .2s}
    .hsw input:checked{background:#c8201a}.hsw input:checked::after{left:25px}.hsw input:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
    .hsb{display:block;padding:10px 0;border-top:1px solid rgba(0,0,0,.08)}.hsb span{display:flex;justify-content:space-between;flex-wrap:wrap;gap:0 8px}
    .hsb small{display:block;width:100%;opacity:.7;font-size:13px}.hsb input{width:100%;height:44px;accent-color:#c8201a;margin:4px 0 0}.hsb input:disabled{opacity:.4}</style>
    ${HS_KEYS.map(([k, t, sub]) => `<label class="hsw" for="hs-${k}"><span>${t}<small>${sub}</small></span><input type="checkbox" role="switch" id="hs-${k}" ${h[k] ? "checked" : ""}></label>`).join("")}
    <label class="hsb" for="hs-b"><span>Brightness <b id="hs-bv">${pct(h.b)} %</b><small>the mushroom glows most evenly near 100 %</small></span>
      <input type="range" id="hs-b" min="10" max="100" step="5" value="${pct(h.b)}" ${h.l ? "" : "disabled"}></label>
    <p id="hs-msg" style="font-size:13px;margin-top:6px">${hogConfirm()}</p>`;
}
function pct(b) { return Math.round(((b || 255) / 255) * 20) * 5; }           // 8..255 -> 10..100 % in steps of 5
function hogConfirm() {
  const st = NET.hogStatus[NET.myHog], h = hogSet(), want = `${+!!h.s}${+!!h.v}${+!!h.l}`;
  if (!st || !st.o) return "";
  const same = st.o === want && (!h.b || st.br === undefined || Math.abs(st.br - h.b) <= 3);
  return same ? "Your hedgehog has these settings." : (st.on ? "Sending to your hedgehog…" : "Your hedgehog is asleep: it switches when it wakes up.");
}
function sendHogSet(h) {
  h.t = Date.now(); LK.hogset = Object.assign({}, h); NET.saveLK(); NET.hogset[NET.me] = h;
  const ok = NET.pub(`app/${NET.me}/hogset`, h, {retain: true, qos: 1});
  const m = $("#hs-msg"); if (m) m.textContent = ok ? hogConfirm() || "Saved. Your hedgehog picks it up as soon as it is online." : "Saved on this phone. Not connected right now: it is sent when the app reconnects.";
  if (!ok) pendingHogSet = true;
}
function wireHogSwitches() {
  const br = $("#hs-b");
  if (br) {
    br.oninput = () => { const v = $("#hs-bv"); if (v) v.textContent = br.value + " %"; };
    br.onchange = () => { const h = hogSet(); h.b = Math.max(8, Math.round(br.value * 2.55)); sendHogSet(h); };
  }
  for (const [k] of HS_KEYS) {
    const el = $("#hs-" + k); if (!el) continue;
    el.onchange = () => {
      const h = hogSet(); h[k] = el.checked ? 1 : 0;
      if (k === "l" && br) br.disabled = !el.checked;
      sendHogSet(h);
    };
  }
}
let pendingHogSet = false;
NET.on("status", s => { if (s === "on" && pendingHogSet && NET.me) { pendingHogSet = false; NET.pub(`app/${NET.me}/hogset`, hogSet(), {retain: true, qos: 1}); } });
NET.on("hogStatus", ({hog}) => { if (hog === NET.myHog) { const m = $("#hs-msg"); if (m) m.textContent = hogConfirm(); } });

if (NET.fromSetupLink) setTimeout(() => SP.toast("Set up! Connecting to your hedgehog…"), 900);
})();
