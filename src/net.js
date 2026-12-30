/* ============================================================================================================
   net.js – ONE relay connection for the whole app (MQTT over secure WebSockets, EMQX).
   Identity comes from the relay login: web-kalina -> "kalina" (her hedgehog "hers"), web-frank -> "frank" ("his").
   Topics: see PLAN.md. Everything personal (letters, names) arrives as the retained pack after login.
   Exposes window.NET. Other modules: NET.on(event, fn), NET.sub(suffix, fn), NET.pub(suffix, payload, opts).
   ============================================================================================================ */
(() => {
const SP = window.SP;
const MQTT_URL = "lib/mqtt-5.10.1.min.js";   // our own copy (v0.8.6)
const LINK_KEY = "aboop-link-v1", DEV_KEY = "aboop-device-v1";
const PEOPLE = {kalina: {hog: "hers", other: "frank"}, frank: {hog: "his", other: "kalina"}};

const LK = {host: "", user: "", pass: "", pair: "", dev: "", mount: null, bias: [0, 0, 0], push: null, auto: true};
try { Object.assign(LK, JSON.parse(localStorage.getItem(LINK_KEY) || "{}")); } catch (e) {}
const saveLK = () => { try { localStorage.setItem(LINK_KEY, JSON.stringify(LK)); } catch (e) {} };
let DEVICE = ""; try { DEVICE = localStorage.getItem(DEV_KEY) || ""; if (!DEVICE) { DEVICE = Math.random().toString(36).slice(2, 10); localStorage.setItem(DEV_KEY, DEVICE); } } catch (e) { DEVICE = "x" + Math.random().toString(36).slice(2, 8); }

const handlers = {}, subs = [];             // NET.on events, NET.sub topic handlers [{suffix|regex, fn}]
const emit = (e, d) => (handlers[e] || []).forEach(f => { try { f(d); } catch (err) { console.warn("[net]", e, err); } });

const NET = window.NET = {
  LK, saveLK, DEVICE, client: null, connected: false, status: "off",
  get me() { const m = /^web-(\w+)$/.exec(LK.user || ""); return m && PEOPLE[m[1]] ? m[1] : ""; },
  get partner() { const p = PEOPLE[NET.me]; return p ? p.other : ""; },
  get myHog() { const p = PEOPLE[NET.me]; return p ? p.hog : ""; },
  get partnerHog() { const p = PEOPLE[NET.partner]; return p ? p.hog : ""; },
  name(who) { const p = window.SPENCER_PACK || {}, n = who === "kalina" ? p.her : who === "frank" ? p.him : ""; return n || (who && who === NET.me ? "you" : who ? "your love" : "someone"); },
  base() { return `aboop/${LK.pair}/`; },
  configured() { return !!(LK.host && LK.user && LK.pass && LK.pair); },
  on(e, f) { (handlers[e] = handlers[e] || []).push(f); return NET; },
  /** handler for topics under aboop/PAIR/ ; suffix like "app/frank/live" or a RegExp on the suffix */
  sub(match, fn) { subs.push({match, fn}); return NET; },
  pub(suffix, payload, opts = {}) {
    const c = NET.client; if (!c || !NET.connected) return false;
    const body = typeof payload === "string" || payload instanceof Uint8Array ? payload : JSON.stringify(payload);   // 0.5.5: binary (voice boops)
    try { c.publish(NET.base() + suffix, body, Object.assign({qos: 0, retain: false}, opts)); return true; } catch (e) { return false; }
  },
  /** send a public command to a hedgehog: "game", "vib heart", "alert ride" */
  cmd(hog, text) { return hog ? NET.pub(`${hog}/cmd`, text) : false; },
  /** v0.3 game cue on MY hedgehog (firmware 0.3.0+): sound + vibration + light in one, at the levels she chose.
      lv = {s, v} 0..100 for this game (multiplied with Settings → In games); arg = gallop tempo % or a colour "rrggbb". */
  cue(name, lv = {}, arg = "") {
    const g = Object.assign({s: 100, v: 100}, LK.gamefx || {});
    const s = Math.round((lv.s ?? 100) * g.s / 100), v = Math.round((lv.v ?? 100) * g.v / 100);
    return NET.cmd(NET.myHog, `cue ${name} ${s} ${v}${arg ? " " + arg : ""}`.trim());
  },
  subscribeExtra(suffix) { if (NET.client && NET.connected) NET.client.subscribe(NET.base() + suffix); extra.add(suffix); },
  unsubscribeExtra(suffix) { extra.delete(suffix); if (NET.client && NET.connected) NET.client.unsubscribe(NET.base() + suffix); },
  start, stop, get synced() { return sync.done; },
  partnerSave: null, partnerSaveT: 0, presence: {}, hogStatus: {}, pack: null, hogset: {},
};
const extra = new Set();

const scripts = {};
function loadScript(src) {
  return scripts[src] = scripts[src] || new Promise((res, rej) => {
    if (src === MQTT_URL && window.mqtt) return res();
    const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => { delete scripts[src]; rej(new Error("load")); }; document.head.appendChild(s);
  });
}
NET.loadScript = loadScript;

function setStatus(s, msg) { NET.status = s; NET.statusMsg = msg || ""; emit("status", s); }

let starting = null, presT = 0;
async function start() {
  if (NET.client) return true;
  if (!NET.configured()) { setStatus("off", "Fill in the relay settings first."); return false; }
  if (starting) return starting;
  starting = (async () => {
    setStatus("connecting", "Connecting…");
    try { await loadScript(MQTT_URL); } catch (e) { setStatus("error", "Could not load the connection library (no internet?)."); return false; }
    /* v0.6.9 owner: "the app only connects on 5G, not on our mesh Wi-Fi": that network blocks the relay's WebSocket port
       8084. After two failed tries the app switches to the bridge in the notification worker (port 443, see
       worker/push-worker.js /mqtt) and back again if that fails too. */
    const direct = LK.host.includes("://") ? LK.host : `wss://${LK.host}:8084/mqtt`;
    const bridge = LK.push && LK.push.url ? LK.push.url.replace(/^http/, "ws").replace(/\/$/, "") + "/mqtt" : "";
    /* v0.6.11 owner chose "direct first, bridge as backup" (direct is end-to-end encrypted with one hop less): every start
       quickly checks whether the direct route opens at all (up to 3 s, no login); only when it doesn't, the bridge is used. */
    let useBridge = false;
    if (bridge) {
      const ok = await new Promise(res => { let ws, t;
        const fin = v => { clearTimeout(t); try { ws && ws.close(); } catch (e) {} res(v); };
        try { ws = new WebSocket(direct, ["mqtt"]); } catch (e) { return res(false); }
        t = setTimeout(() => fin(false), 3000); ws.onopen = () => fin(true); ws.onerror = () => fin(false); ws.onclose = () => fin(false); });
      useBridge = !ok || !!NET.forceBridge_; NET.forceBridge_ = false; NET.probe_ = ok ? "direct opens" : "direct blocked, using the bridge";
    }
    let fails = 0, upNow = false;
    NET.route_ = () => (useBridge ? "bridge" : "direct");
    NET.diag = {bridge: !!bridge, tries: {direct: 0, bridge: 0}, last: ""};
    const url = useBridge ? bridge : direct;
    const me = NET.me, will = me ? {topic: NET.base() + `app/${me}/presence`, payload: JSON.stringify({on: 0}), qos: 0, retain: true} : undefined;
    let c;
    try {
      c = window.mqtt.connect(url, {username: LK.user, password: LK.pass, clientId: `spencer-${me || "x"}-${DEVICE}-${Math.random().toString(16).slice(2, 6)}`,
        reconnectPeriod: 5000, connectTimeout: 9000, clean: true, keepalive: 45, will,
        transformWsUrl: () => { const r = useBridge && bridge ? "bridge" : "direct"; NET.diag.tries[r]++; return r === "bridge" ? bridge : direct; }});
    } catch (e) { setStatus("error", "No connection (blocked here?)."); return false; }
    NET.client = c;
    c.on("connect", () => {
      upNow = true; fails = 0;
      NET.connected = true; setStatus("on", useBridge ? "Connected (through the bridge)." : "Connected.");
      const b = NET.base();
      // v0.7.0: "app/+" and "app/+/+" instead of "app/#": the deeper app/<me>/bak/… and /diary/… are only fetched when needed (data quota)
      c.subscribe([b + "app/+", b + "app/+/+", b + "+/event", b + "+/status", b + "+/live"]);
      for (const s of extra) c.subscribe(b + s);
      presence(true); sync.onConnect(); emit("connect");
    });
    c.on("message", (t, m) => route(t, m));
    c.on("close", () => {
      if (!upNow && bridge && ++fails >= 2) { useBridge = !useBridge; fails = 0; console.info("[net] trying the", useBridge ? "bridge" : "direct", "route"); }
      upNow = false;
      if (NET.connected) { NET.connected = false; setStatus("connecting", "Reconnecting…"); emit("close"); } });
    c.on("offline", () => { NET.connected = false; setStatus("connecting", "Offline, retrying…"); });
    c.on("error", e => { const s = String(e && e.message || e); NET.diag.last = (useBridge ? "bridge: " : "direct: ") + s.slice(0, 120); if (/auth|not authori[sz]ed|bad user/i.test(s)) { setStatus("error", "The relay refused the login (user/password)."); } });
    return true;
  })();
  const r = await starting; starting = null; return r;
}
/* v0.6.10 connection test (Settings › App): opens each route by hand and sends one MQTT CONNECT with this phone's login.
   The relay's answer (CONNACK) proves the whole path; the result says where it breaks. */
function testRoute(url) {
  return new Promise(res => {
    const t0 = Date.now(); let ws, done = false, opened = false;
    const fin = r => { if (done) return; done = true; try { ws && ws.close(); } catch (e) {} res(Object.assign({ms: Date.now() - t0}, r)); };
    const str = x => { const b = new TextEncoder().encode(x); return [b.length >> 8, b.length & 255, ...b]; };
    try { ws = new WebSocket(url, ["mqtt"]); } catch (e) { return fin({ok: false, why: "could not open: " + e.message}); }
    ws.binaryType = "arraybuffer";
    const timer = setTimeout(() => fin({ok: false, why: opened ? "opened, but the relay never answered" : "no answer (blocked on this network?)"}), 10000);
    ws.onopen = () => {
      opened = true;
      const body = [0, 4, 77, 81, 84, 84, 4, 0xC2, 0, 30, ...str("spencer-test-" + Math.random().toString(16).slice(2, 8)), ...str(LK.user || ""), ...str(LK.pass || "")];
      let n = body.length; const len = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
      ws.send(new Uint8Array([0x10, ...len, ...body]));
    };
    ws.onmessage = ev => { clearTimeout(timer); const b = new Uint8Array(ev.data);
      const rc = b[0] === 0x20 ? b[3] : -1;
      fin(rc === 0 ? {ok: true, why: "works"} : {ok: false, why: rc > 0 ? `the relay refused the login (code ${rc})` : "an odd answer"}); };
    ws.onerror = () => {};
    ws.onclose = ev => { clearTimeout(timer); fin({ok: false, why: opened ? `closed by the other side (${ev.code}${ev.reason ? " " + ev.reason : ""})` : `could not connect (${ev.code})`}); };
  });
}
NET.testRoutes = async () => {
  const direct = LK.host.includes("://") ? LK.host : `wss://${LK.host}:8084/mqtt`;
  const bridge = LK.push && LK.push.url ? LK.push.url.replace(/^http/, "ws").replace(/\/$/, "") + "/mqtt" : "";
  const out = {direct: await testRoute(direct)};
  out.bridge = bridge ? await testRoute(bridge) : {ok: false, why: "no bridge address on this phone (the setup link has no notification part)"};
  return out;
};
NET.useBridge = () => { NET.forceBridge_ = true; stop(); start(); };

function stop() {
  if (NET.client) { try { presence(false); NET.client.end(true); } catch (e) {} }
  NET.client = null; NET.connected = false; setStatus("off", "Disconnected."); emit("close");
}
function presence(on, game) {
  if (!NET.me) return;
  if (game !== undefined) presence.g = game;
  NET.pub(`app/${NET.me}/presence`, {on: on ? 1 : 0, t: Date.now(), g: presence.g || "", d: DEVICE}, {retain: true});
  presT = Date.now();
}
presence.g = "";
NET.presence_ = presence;
setInterval(() => { if (NET.connected && Date.now() - presT > 60000 && !document.hidden) presence(true); }, 15000);
document.addEventListener("visibilitychange", () => { if (!NET.connected) return; if (document.hidden) { presence(false); sync.flush(); } else presence(true); });

function parse(m) { try { return JSON.parse(m.toString()); } catch (e) { return null; } }
NET._route = (t, m) => route(t, m);   // v0.5.4: lets the two-phone tests hand messages from one page to the other
function route(topic, msg) {
  const b = NET.base(); if (!topic.startsWith(b)) return;
  const s = topic.slice(b.length), parts = s.split("/");
  if (parts[0] === "app") {
    if (parts[1] === "pack") { const p = parse(msg); if (p) { NET.pack = p; SP.usePack(p); emit("pack", p); } }
    else if (parts[2] === "save") sync.onSave(parts[1], parse(msg));
    else if (parts[2] === "hogset") { const p = parse(msg); if (p) { NET.hogset[parts[1]] = p; emit("hogset", {who: parts[1], p}); } }
    else if (parts[2] === "presence") { const p = parse(msg) || {}; NET.presence[parts[1]] = Object.assign({rx: Date.now()}, p); emit("presence", {who: parts[1], p}); }
  } else if (parts[1] === "event") { const e = parse(msg); if (e) emit("hogEvent", {hog: parts[0], e}); }
  else if (parts[1] === "status") { const e = parse(msg); if (e) { NET.hogStatus[parts[0]] = e; emit("hogStatus", {hog: parts[0], e}); } }
  for (const h of subs) {
    const ok = h.match instanceof RegExp ? h.match.test(s) : h.match === s;
    if (ok) try { h.fn(msg, s, parts); } catch (e) { console.warn("[net] handler", s, e); }
  }
}

/* ---------------- cloud save: retained app/<me>/save = {v, t, d, S} ---------------- */
const sync = (() => {
  let synced = false, timer = 0, dirty = false, waitT = 0;
  const pubNow = () => {
    clearTimeout(timer); timer = 0;
    if (!NET.connected || !NET.me || !synced) { dirty = true; return; }
    const S = SP.S; NET.pub(`app/${NET.me}/save`, {v: 1, t: S.t || Date.now(), d: DEVICE, S}, {retain: true, qos: 1});
    dirty = false; NET.lastCloudSave = Date.now(); emit("saved");
  };
  // at most one cloud save a minute while playing (data quota), immediately when the app goes to the background
  SP.SAVE_HOOKS.push(() => { dirty = true; if (!timer) timer = setTimeout(pubNow, Math.max(3000, 60000 - (Date.now() - (NET.lastCloudSave || 0)))); });
  return {
    onConnect() {
      if (!NET.me) return;
      clearTimeout(waitT);
      if (synced) { if (dirty) pubNow(); return; }
      waitT = setTimeout(() => { if (!synced) { synced = true; try { localStorage.setItem("aboop-synced-" + NET.me, "1"); } catch (e) {} pubNow(); emit("cloud", "first"); emit("synced"); } }, 3500);   // no cloud save yet
    },
    onSave(who, data) {
      if (!data || !data.S) { if (who === NET.me && !synced) { synced = true; pubNow(); emit("synced"); } return; }
      if (who !== NET.me) { NET.partnerSave = data.S; NET.partnerSaveT = data.t; emit("partner", data.S); return; }
      const localT = SP.S.t || 0, fk = "aboop-synced-" + NET.me;
      if (!synced) {
        synced = true; clearTimeout(waitT);
        let first = false; try { first = !localStorage.getItem(fk); localStorage.setItem(fk, "1"); } catch (e) {}
        // a phone that never synced before always takes the cloud save (a fresh install must not wipe it);
        // afterwards the newest one wins
        if (first || data.t > localT + 1500) { SP.setS(data.S); emit("cloud", "loaded"); }
        else if (localT > data.t + 1500) pubNow();
        emit("synced"); return;
      }
      if (data.d !== DEVICE && data.t > localT + 1500) { SP.setS(data.S); emit("cloud", "loaded"); }   // same person, other device
    },
    flush() { if (dirty || timer) pubNow(); },
    get done() { return synced; },
  };
})();
NET.flushSave = () => sync.flush();

/* ---------------- setup link: #s=<base64url json> fills the relay settings once ---------------- */
function b64urlDecode(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
try {
  const m = /[#&]s=([A-Za-z0-9_\-]+)/.exec(location.hash);
  if (m) {
    const v = JSON.parse(b64urlDecode(m[1]));
    for (const k of ["host", "user", "pass", "pair", "push"]) if (v[k] !== undefined) LK[k] = v[k];
    if (v.dev) LK.dev = v.dev;
    saveLK(); NET.fromSetupLink = true;
    history.replaceState(null, "", location.pathname + location.search);   // keep the password out of the address bar
  }
} catch (e) { console.warn("[net] bad setup link"); }
if (!LK.dev && NET.myHog) { LK.dev = NET.myHog; saveLK(); }

/* ---------------- hedgehog events -> the pet reacts ---------------- */
let firstEvents = true; setTimeout(() => firstEvents = false, 6000);   // retained events on connect are old news
// v0.5.5: the relay keeps the last event (retained), so after a slow connect or a reconnect the 6 s window wasn't enough
// and an old hug popped up again (even one from a test long ago). Now an event counts only once (its counter n, kept per
// hedgehog on this phone) and only while fresh (its own clock t, when it has one: < 2 minutes old).
const EVN_KEY = "spencer-evn-v1"; let evN = {}; try { evN = JSON.parse(localStorage.getItem(EVN_KEY) || "{}") || {}; } catch (e) {}
function freshEvent(hog, e) {
  const n = +e.n || 0, seen = evN[hog];
  if (n) { evN[hog] = Math.max(seen || 0, n); try { localStorage.setItem(EVN_KEY, JSON.stringify(evN)); } catch (x) {} }
  if (n && seen !== undefined && n <= seen) return false;        // already shown (or older)
  if (n && seen === undefined && firstEvents) return false;      // first look at this hedgehog: the kept one is old news
  if (e.t && Math.abs(Date.now() / 1000 - e.t) > 120) return false;
  return true;
}
NET.on("hogEvent", ({hog, e}) => {
  if (!NET.me || !e || !e.k || !freshEvent(hog, e) || firstEvents) return;
  const who = hog === NET.partnerHog ? NET.partner : hog === NET.myHog ? NET.me : "";
  if (who === NET.partner) {
    const S = SP.S;
    if (e.k === "boop") { SP.toast(`${NET.name(who)} booped ${S.name}!`); S.love = SP.clamp(S.love + 8); SP.blush(2500); SP.SND && SP.SND.coin && SP.SND.coin(); }
    else if (e.k === "hug") { SP.toast(`${NET.name(who)} sent a hug.`); S.love = SP.clamp(S.love + 15); SP.blush(3000); }
    SP.render();
  }
});
NET.on("cloud", k => { if (k === "loaded") SP.toast("Progress loaded from the cloud."); });

/* auto-connect when configured (outside the Claude app; inside it WebSockets are blocked and it simply stays offline) */
if (NET.configured() && LK.auto !== false) setTimeout(() => start(), 400);
})();
