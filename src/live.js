/* ============================================================================================================
   live.js – Ride to Sofia, live for two.
   Rider: when a ride starts, the partner's hedgehog glows + taps ("alert ride"), the partner's phone gets a notification,
   and the ride is broadcast 5 times a second (app/<me>/live). Gusts from the partner (app/<partner>/gust) push the horse
   sideways for 3 s and make steering harder; every gust survived without a hit gives +3 apples. Max 3 gusts per ride.
   Watcher: sees the ride live and sends gusts by shaking their own hedgehog (or the phone, or the button).
   Each gust also makes the rider's hedgehog shiver ("vib shiver").
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const RIDE = window.SPENCER_RIDE, ARC = window.SPENCER_ARC;
if (!RIDE || !ARC) return;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const push = (...a) => window.SPENCER_PUSH && window.SPENCER_PUSH.notify(...a);

/* ---------------- rider side ---------------- */
let sendT = 0;
RIDE.onStart.push(() => {
  if (!NET.connected || !NET.me || RIDE.duel) return;   // v0.5.4: a race has its own invite and live channel (duel.js)
  NET.presence_(true, "rider");
  NET.pub(`app/${NET.me}/playing`, {g: "rider", t: Date.now()}, {retain: true});
  NET.cmd(NET.partnerHog, "alert ride");
  push(NET.partner, "ride", `${NET.name(NET.me)} is riding to Sofia`, "Tap to watch and send a gust (shake your hedgehog).");
});
const KIND = {f: "fence", h: "hay", m: "mud", t: "tumble", s: "shoe", a: "apple", c: "cactus", r: "rock", b: "barrel", p: "poster", k: "skull", i: "fire"};
RIDE.onFrame.push(s => {
  const now = performance.now(); if (now - sendT < 200 || !NET.connected || !NET.me || RIDE.duel) return; sendT = now;
  NET.pub(`app/${NET.me}/live`, {k: "ride", km: +s.km.toFixed(3), z: +s.z.toFixed(1), px: +s.px.toFixed(3), spd: +s.spd.toFixed(1), l: s.lives, a: s.apples,
    jy: +s.jy.toFixed(2), r: +s.roll.toFixed(2), p: +s.pitch.toFixed(2), w: s.wind, g: s.gusts, sv: s.survived, at: Date.now(), o: RIDE.dbg ? RIDE.dbg.near() : []});   // o (v0.9.3): what lies ahead, so the one watching sees the same fences and apples
});
RIDE.onEnd.push(s => {
  if (!NET.connected || !NET.me || RIDE.duel) return;
  s = s || {};
  NET.pub(`app/${NET.me}/live`, {k: "end", km: s.km || 0, a: s.apples || 0, l: s.lives || 0, g: s.gusts || 0, sv: s.survived || 0, at: Date.now()});
  NET.pub(`app/${NET.me}/playing`, {g: "", t: Date.now()}, {retain: true});
  NET.presence_(true, "");
});
NET.sub(/^app\/(kalina|frank)\/gust$/, (m, s, parts) => {
  if (parts[1] !== NET.partner) return;
  let g = null; try { g = JSON.parse(m.toString()); } catch (e) { return; }
  if (!g || Date.now() - (g.t || 0) > 6000) return;
  RIDE.gust(g.dir || 1, NET.name(NET.partner));
});

/* presence for every game (the Together menu shows "playing …") */
SP.gameStartHooks.push(id => { if (id !== "watch" && id !== "rider" && NET.connected) NET.presence_(true, id); });
SP.gameCloseHooks.push(id => { if (id !== "rider" && NET.connected) NET.presence_(true, ""); });

/* ---------------- watcher side ---------------- */
const W = {who: "", s: null, rx: 0, z: 0, px: 0, last: 0, sent: 0, ended: null, imu: "", shakeT: 0, motionOn: false, loop: 0};
NET.sub(/^app\/(kalina|frank)\/live$/, (m, s, parts) => {
  const who = parts[1]; if (who === NET.me) return;
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) { return; }
  if (!d) return;
  if (d.k === "ride") { if (!banner.shown && !W.who) showBanner(who); if (W.who === who) { W.s = d; W.rx = performance.now(); if (Math.abs(d.z - W.z) > 30) W.z = d.z; } }
  else if (d.k === "end") { hideBanner(); if (W.who === who) { W.ended = d; finish(); } }
});

function sendGust(how) {
  if (!W.who || !W.s || W.ended) return;
  const left = 3 - Math.max(W.sent, W.s.g || 0);
  if (left <= 0) return SP.toast("No gusts left in this ride.");
  if (W.s.w) return;                                       // one gust at a time
  const dir = Math.random() < 0.5 ? -1 : 1;
  NET.pub(`app/${NET.me}/gust`, {t: Date.now(), dir, n: W.sent + 1});
  NET.cmd(NET.partnerHog, "vib shiver");
  W.sent++; SP.G.score = W.sent; $("#g-score").textContent = W.sent;
  SP.toast(how === "hog" ? "You shook your hedgehog: gust sent!" : how === "phone" ? "You shook the phone: gust sent!" : "Gust sent!");
  for (let i = 0; i < 5; i++) SP.tone(200 + Math.random() * 100, 70, .3, "sawtooth", .02, i * .07);
}
/* shake detection 1: the watcher's own hedgehog (motion stream, accel magnitude in g) */
function onImu(m) {
  const parts = m.toString().split("|"); let peak = 0;
  for (let i = 2; i < parts.length; i++) { const v = parts[i].split(",").map(Number); if (v.length < 3) continue; const g = Math.hypot(v[0], v[1], v[2]) / 4096; peak = Math.max(peak, Math.abs(g - 1)); }
  if (peak > 1.1 && performance.now() - W.shakeT > 1500) { W.shakeT = performance.now(); sendGust("hog"); }
}
NET.sub(/^(hers|his)\/imu$/, (m, s, parts) => { if (W.who && parts[0] === NET.myHog) onImu(m); });
let imuPing = 0;
function hogStream(on) {
  clearInterval(imuPing);
  if (on && NET.myHog) { NET.subscribeExtra(`${NET.myHog}/imu`); const p = () => NET.cmd(NET.myHog, "game"); p(); imuPing = setInterval(p, 3000); }
}
/* shake detection 2: the phone */
function onMotion(e) {
  const a = e.acceleration || {}, g = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
  if (g > 17 && performance.now() - W.shakeT > 1500) { W.shakeT = performance.now(); sendGust("phone"); }
}
async function phoneShake(on) {
  if (on && !W.motionOn) {
    try { if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) {}
    window.addEventListener("devicemotion", onMotion); W.motionOn = true;
  } else if (!on && W.motionOn) { window.removeEventListener("devicemotion", onMotion); W.motionOn = false; }
}

function watch(who) {
  if (!NET.connected) return SP.toast("Not connected right now.");
  W.who = who; W.s = null; W.ended = null; W.sent = 0; W.z = 0; W.rx = performance.now();
  SP.closeSheet(); hideBanner(); SP.startGame("watch");
}
/** the list from the stream → the things on the road (kept by place, so nothing blinks) */
function seenObjs(list, was) { return list.map(([k, z, x, vx]) => { const o = was.find(q => q.c === k && Math.abs(q.z - z) < 1.5 && (vx || Math.abs(q.x - x) < .1)) || {c: k, k: KIND[k], z, x, edge: k === "c" || k === "r" || k === "b", sc: "pki".includes(k) ? 1 : 0}; o.x = x; o.vx = vx || 0; return o; }); }
function startWatch() {
  const box = $("#rd-3d"); hogStream(true); phoneShake(true); const H = window.SPENCER_RIDEHUD.hud(), on = () => SP.G.on && SP.G.id === "watch" && box.isConnected;
  const btn = document.createElement("button"); btn.id = "lv-gust"; btn.textContent = "Send a gust"; btn.style.cssText = "position:absolute;left:50%;bottom:22px;transform:translateX(-50%);background:var(--red);color:#fff;font-weight:600;padding:0 24px;z-index:3;white-space:nowrap"; btn.onclick = () => sendGust("button"); $("#g-body").appendChild(btn); NET.presence_(true, "watch"); H.txt("waiting for the ride…");
  // v0.9.3: the same road as the rider's (the land follows from the distance, so both see the same trees)
  window.SP3.load().then(() => { if (!on()) return; const ps = NET.partnerSave || {}, R = window.SPENCER_RIDEHUD.take(box) || window.SP_RIDE.World(box, {horse: window.SPENCER_STABLE.rideSpec(ps), km0: W.s ? W.s.km : ps.rideKm || 0, wear: ps.wear || {hat: "cowboy"}}); let last = performance.now(), t = 0, gait = 0, objs = []; W.off = () => { try { R.dispose(); } catch (e) {} W.off = null; };
    box.parentNode.classList.add("go"); const frame = now => { if (!on()) { W.off && W.off(); return; } const ms = now - last, dt = Math.max(0, Math.min(.05, ms / 1000)), s = W.s; last = now; t += dt; R.st.pace(ms); gait += (s && s.spd || 20) * .42 * dt; if (s) { W.z += s.spd * dt; if (W.z < s.z - 8 || W.z > s.z + 25) W.z = s.z; W.px += (s.px - W.px) * Math.min(1, dt * 8); W.jy = (W.jy || 0) + ((s.jy || 0) - (W.jy || 0)) * Math.min(1, dt * 11); if (W.jy < .03) W.jy = 0; if (s !== W.last) { W.last = s; objs = seenObjs(s.o || [], objs); } for (const o of objs) if (o.vx) o.x += o.vx * dt; }
      const stale = performance.now() - W.rx; if (stale > 30000 && !W.ended) { W.ended = {k: "lost"}; W.off && W.off(); return finish(); } const km = s ? s.km + (W.z - s.z) * .011 : ps.rideKm || 0;
      R.draw(dt, {z: W.z, px: W.px, jy: W.jy || 0, spd: s ? s.spd : 14, gait, steer: s ? clamp(s.r || 0, -.8, .8) : 0, pitch: s ? clamp(s.p || 0, -.6, .8) : 0, km, t, wind: s && s.w || 0, objs});
      if (s) { H.lives(Math.max(0, s.l || 0)); H.spd((s.spd || 0) * 1.6); H.apples(s.a || 0); H.way((km % ARC.TRIP) / ARC.TRIP, ARC.CITIES.map(c => c[0] / ARC.TRIP)); const left = 3 - Math.max(W.sent, s.g || 0); H.txt(stale > 4000 ? "connection hiccup…" : `${NET.name(W.who)}, live · ${Math.round(ARC.TRIP - km % ARC.TRIP)} km to Sofia`); const b = $("#lv-gust"); if (b) { b.disabled = left <= 0 || !!s.w; const q = left <= 0 ? "No gusts left" : `Send a gust (${left} left)`; if (b.textContent !== q) b.textContent = q; b.style.opacity = b.disabled ? .45 : 1; } }
      SP.G.loop = requestAnimationFrame(frame); }; SP.G.loop = requestAnimationFrame(frame); }).catch(() => H.txt("The road didn't load."));
}
function stopWatch() { W.off && W.off(); W.lastWho = W.who; hogStream(false); phoneShake(false); const b = $("#lv-gust"); if (b) b.remove(); W.who = ""; if (NET.connected) NET.presence_(true, ""); }
function finish() { if (SP.G.on && SP.G.id === "watch") SP.endGame(); }

SP.EXT.watch = {title: "Watching the ride", icon: "i-horse", html: window.SPENCER_RIDEHUD.HTML,
  intro: () => `${SP.esc(NET.name(W.who))} is riding to Sofia right now. Shake your hedgehog (or this phone) to send a gust: it pushes the horse sideways and makes ${SP.esc(NET.name(W.who))}'s hedgehog shiver. Three gusts per ride. Every gust survived gives ${SP.esc(NET.name(W.who))} 3 apples.`,
  preview: () => { const ps = NET.partnerSave || {}; window.SPENCER_RIDEHUD.preview(W.s ? W.s.km : ps.rideKm || 0, ps.wear || {hat: "cowboy"}, window.SPENCER_STABLE.rideSpec(ps)); }, start: startWatch, stop: stopWatch, reward: n => n,
  summary: () => {
    const e = W.ended || {};
    if (e.k === "lost") return "The ride went quiet (connection lost).";
    return `${SP.esc(NET.name(W.who || W.lastWho))} rode to ${Math.round(e.km % ARC.TRIP || 0)} km with ${e.a || 0} apples and survived ${e.sv || 0} of ${e.g || 0} gusts.`;
  }};

/* ---------------- "X is riding – watch" banner on the main screen ---------------- */
const banner = document.createElement("button"); banner.id = "lv-banner";
banner.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 70px);transform:translateX(-50%);z-index:40;background:var(--red);color:#fff;font-weight:600;padding:0 20px;box-shadow:0 6px 18px #0004;display:none";
document.body.appendChild(banner);
function showBanner(who) {
  if (SP.G.on) return;
  banner.textContent = `${NET.name(who)} is riding to Sofia · watch`; banner.style.display = "block"; banner.shown = true;
  banner.onclick = () => watch(who);
}
function hideBanner() { banner.style.display = "none"; banner.shown = false; }
NET.on("presence", ({who, p}) => { if (who === NET.partner && (!p || p.g !== "rider")) hideBanner(); });

window.SPENCER_LIVE = {watch, sendGust, W};
})();
