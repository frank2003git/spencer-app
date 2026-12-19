/* ============================================================================================================
   Spencer push worker (Cloudflare Workers, free plan). Sends Web Push notifications to the two phones.
   No libraries: VAPID (RFC 8292, ES256 JWT) and message encryption (RFC 8291, aes128gcm) with WebCrypto.

   Bindings (Cloudflare dashboard → the worker → Settings):
     KV namespace  SUBS          subscriptions, key "sub:<who>" (who = kalina | frank)
     Secret        APP_KEY       the apps send it in the x-key header (from the setup link)
     Secret        HOOK_KEY      EMQX webhook sends it in the x-hook header (optional: hedgehog boops → notifications)
     Secret        VAPID_JWK     private key as JWK JSON  (python hog_admin.py pushkeys)
     Secret        VAPID_PUBLIC  public key, base64url    (same command; also goes into the setup link)
     Variable      VAPID_SUB     "mailto:you@example.com"
     Variable      ORIGIN        "https://frank2003git.github.io"
   v0.5.4 firmware drop (private update location): the laptop uploads a signed firmware with HOOK_KEY (PUT /fw), gets a
   link with a random 64-hex name that expires after 24 h (KV TTL) and is deleted after the update (DELETE /fw/<id>).
   Voice clips never sit in a public place; the hedgehog checks the signature anyway.
   v0.6.9 relay bridge (GET /mqtt, WebSocket): some networks block the relay's WebSocket port 8084 while the hedgehog's 8883
   gets through (owner: "the app only connects on 5G, not on our mesh Wi-Fi"). The app then talks MQTT-over-WebSocket to this
   worker on the normal https port 443, and the worker passes the bytes unchanged to the relay's TLS port 8883 (MQTT over a
   WebSocket is the same byte stream as over TCP). The login still goes to the relay; nothing is stored here.
     Variable      MQTT_HOST     the relay host (the same as in the setup link), e.g. xxxx.ala.eu-central-1.emqxsl.com
     Variable      MQTT_TLS      optional, "off" only for a local test broker
   Routes: POST /subscribe · DELETE /subscribe · POST /notify · POST /emqx · GET /mqtt · GET /
   ============================================================================================================ */
import { connect } from "cloudflare:sockets";
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const concat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const PEOPLE = {kalina: {hog: "hers", other: "frank"}, frank: {hog: "his", other: "kalina"}};
const HOG_OWNER = {hers: "kalina", his: "frank"};

async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", key, {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

/* ---------- VAPID: ES256 JWT, cached per audience for 6 h ---------- */
let vapidKey = null; const jwtCache = {};
async function vapidAuth(env, endpoint) {
  const aud = new URL(endpoint).origin, now = Math.floor(Date.now() / 1000);
  const c = jwtCache[aud]; if (c && c.exp - now > 3600) return c.h;
  if (!vapidKey) vapidKey = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_JWK), {name: "ECDSA", namedCurve: "P-256"}, false, ["sign"]);
  const exp = now + 12 * 3600;
  const head = b64u(enc.encode(JSON.stringify({typ: "JWT", alg: "ES256"})));
  const body = b64u(enc.encode(JSON.stringify({aud, exp, sub: env.VAPID_SUB || "mailto:spencer@example.com"})));
  const sig = await crypto.subtle.sign({name: "ECDSA", hash: "SHA-256"}, vapidKey, enc.encode(`${head}.${body}`));   // raw r||s = JOSE
  const h = `vapid t=${head}.${body}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
  jwtCache[aud] = {h, exp}; return h;
}

/* ---------- RFC 8291 aes128gcm ---------- */
async function encrypt(sub, payload) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({name: "ECDH", namedCurve: "P-256"}, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, {name: "ECDH", namedCurve: "P-256"}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name: "ECDH", public: uaKey}, eph.privateKey, 256));
  const prkKey = await hmac(auth, shared);
  const ikm = (await hmac(prkKey, concat(enc.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])))).slice(0, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, {name: "AES-GCM"}, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv: nonce}, key, concat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);                       // record size 4096
  return concat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

async function sendOne(env, sub, msg, urgency = "high") {
  const body = await encrypt(sub, JSON.stringify(msg));
  return fetch(sub.endpoint, {method: "POST", body, headers: {
    "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "3600", Urgency: urgency,
    Authorization: await vapidAuth(env, sub.endpoint), Topic: (msg.tag || "spencer").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32)}});
}
async function subsOf(env, who) { try { return JSON.parse(await env.SUBS.get("sub:" + who) || "[]"); } catch (e) { return []; } }
async function notify(env, to, msg) {
  if (!PEOPLE[to]) return {sent: 0};
  const list = await subsOf(env, to); let sent = 0; const keep = [];
  for (const s of list) {
    try {
      const r = await sendOne(env, s, msg);
      if (r.status === 404 || r.status === 410) continue;           // that phone unsubscribed: forget it
      keep.push(s); if (r.ok) sent++;
    } catch (e) { keep.push(s); }
  }
  if (keep.length !== list.length) await env.SUBS.put("sub:" + to, JSON.stringify(keep));
  return {sent};
}

/* ---------- HTTP ---------- */
function cors(env, res) {
  const h = new Headers(res.headers);
  h.set("Access-Control-Allow-Origin", env.ORIGIN || "*"); h.set("Access-Control-Allow-Headers", "content-type,x-key");
  h.set("Access-Control-Allow-Methods", "POST,DELETE,GET,OPTIONS"); h.set("Access-Control-Max-Age", "86400");
  return new Response(res.body, {status: res.status, headers: h});
}
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {"content-type": "application/json"}});
const clip = (s, n) => String(s || "").slice(0, n);
// rate limit per (from,to,tag): 1 per 45 s, in memory (good enough for two people)
const lastSent = new Map();

/* ---------- relay bridge: WebSocket from the app ↔ TLS socket to the relay (8883) ---------- */
function bridge(req, env) {
  if ((req.headers.get("upgrade") || "").toLowerCase() !== "websocket") return new Response("WebSocket only", {status: 426});
  if (!env.MQTT_HOST) return new Response("MQTT_HOST not set", {status: 503});
  const [host, port] = String(env.MQTT_HOST).replace(/^\w+:\/\//, "").split(":");
  const pair = new WebSocketPair(), client = pair[0], ws = pair[1];
  ws.accept();
  let sock, writer, closed = false;
  const end = () => { if (closed) return; closed = true; try { ws.close(1000, "bye"); } catch (e) {} try { writer && writer.close(); } catch (e) {} try { sock && sock.close(); } catch (e) {} };
  try {
    sock = connect({hostname: host, port: +(port || 8883)}, {secureTransport: env.MQTT_TLS === "off" ? "off" : "on", allowHalfOpen: false});
    writer = sock.writable.getWriter();
  } catch (e) { ws.close(1011, "relay unreachable"); return new Response(null, {status: 101, webSocket: client}); }
  ws.addEventListener("message", ev => {
    const d = typeof ev.data === "string" ? enc.encode(ev.data) : new Uint8Array(ev.data);
    writer.write(d).catch(end);
  });
  ws.addEventListener("close", end); ws.addEventListener("error", end);
  (async () => {
    const r = sock.readable.getReader();
    try { for (;;) { const {value, done} = await r.read(); if (done) break; if (value && value.byteLength) ws.send(value); } }
    catch (e) {} finally { end(); }
  })();
  sock.closed.then(end, end);
  const proto = (req.headers.get("sec-websocket-protocol") || "").split(",").map(x => x.trim()).find(x => /^mqtt/i.test(x));
  return new Response(null, {status: 101, webSocket: client, headers: proto ? {"sec-websocket-protocol": proto} : {}});
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/mqtt") return bridge(req, env);
    if (req.method === "OPTIONS") return cors(env, new Response(null, {status: 204}));
    if (url.pathname === "/" && req.method === "GET") return cors(env, json({ok: true, name: "spencer-push"}));

    if (url.pathname === "/emqx" && req.method === "POST") {             // EMQX rule → webhook (hedgehog events)
      if (!env.HOOK_KEY || req.headers.get("x-hook") !== env.HOOK_KEY) return json({error: "no"}, 403);
      const b = await req.json().catch(() => ({}));
      const m = /^aboop\/[^/]+\/(hers|his)\/event$/.exec(b.topic || "");
      let p = b.payload; if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = {}; } }
      if (!m || !p || !p.k) return json({skip: true});
      const from = HOG_OWNER[m[1]], to = PEOPLE[from].other, names = env.NAMES ? JSON.parse(env.NAMES) : {};
      const nm = names[from] || "Your love";
      const text = {boop: [`${nm} booped you`, "Spencer's nose just got a boop from far away."], hug: [`${nm} sent a hug`, "Hold your hedgehog to hug back."]}[p.k];
      if (!text) return json({skip: true});
      const k = `${from}>${to}:${p.k}`; if (Date.now() - (lastSent.get(k) || 0) < 45000) return json({throttled: true}); lastSent.set(k, Date.now());
      return json(await notify(env, to, {title: text[0], body: text[1], tag: p.k, from}));
    }

    const fw = /^\/fw(?:\/([0-9a-f]{64}))?$/.exec(url.pathname);
    if (fw) {                                                             // v0.5.4 firmware drop (see the top)
      const id = fw[1], admin = env.HOOK_KEY && req.headers.get("x-hook") === env.HOOK_KEY;
      if (req.method === "GET" && id) {
        const bin = await env.SUBS.get("fw:" + id, {type: "arrayBuffer"});
        return bin ? new Response(bin, {headers: {"content-type": "application/octet-stream", "cache-control": "no-store"}}) : new Response("gone", {status: 404});
      }
      if (!admin) return json({error: "no"}, 403);
      if (req.method === "PUT" && !id) {
        const bin = await req.arrayBuffer();
        if (bin.byteLength < 1024 || bin.byteLength > 4 * 1024 * 1024) return json({error: "size"}, 400);
        const r = crypto.getRandomValues(new Uint8Array(32)), nid = [...r].map(b => b.toString(16).padStart(2, "0")).join("");
        await env.SUBS.put("fw:" + nid, bin, {expirationTtl: 86400});
        return json({url: `${url.origin}/fw/${nid}`, bytes: bin.byteLength, expires_h: 24});
      }
      if (req.method === "DELETE" && id) { await env.SUBS.delete("fw:" + id); return json({ok: true}); }
      return json({error: "bad"}, 400);
    }

    if (req.headers.get("x-key") !== env.APP_KEY) return cors(env, json({error: "key"}, 403));
    const b = await req.json().catch(() => ({}));
    if (url.pathname === "/subscribe" && req.method === "POST") {
      if (!PEOPLE[b.who] || !b.sub || !b.sub.endpoint || !b.sub.keys) return cors(env, json({error: "bad"}, 400));
      const list = (await subsOf(env, b.who)).filter(s => s.endpoint !== b.sub.endpoint);
      list.push({endpoint: b.sub.endpoint, keys: {p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth}, at: Date.now()});
      await env.SUBS.put("sub:" + b.who, JSON.stringify(list.slice(-4)));      // max 4 devices per person
      return cors(env, json({ok: true, devices: list.length}));
    }
    if (url.pathname === "/subscribe" && req.method === "DELETE") {
      if (!PEOPLE[b.who]) return cors(env, json({error: "bad"}, 400));
      await env.SUBS.delete("sub:" + b.who); return cors(env, json({ok: true}));
    }
    if (url.pathname === "/notify" && req.method === "POST") {
      if (!PEOPLE[b.to] || !PEOPLE[b.from] || b.to === b.from) return cors(env, json({error: "bad"}, 400));
      const k = `${b.from}>${b.to}:${b.tag}`; if (Date.now() - (lastSent.get(k) || 0) < 45000) return cors(env, json({throttled: true}));
      lastSent.set(k, Date.now());
      return cors(env, json(await notify(env, b.to, {title: clip(b.title, 80), body: clip(b.body, 160), tag: clip(b.tag, 24), from: b.from})));
    }
    return cors(env, json({error: "not found"}, 404));
  },
};
