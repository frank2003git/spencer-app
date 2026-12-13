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
const curve = q => Math.sin(q / 260) * 1.0 + Math.sin(q / 97 + 2) * 0.45;    // same road as arcade.js
const push = (...a) => window.SPENCER_PUSH && window.SPENCER_PUSH.notify(...a);

/* ---------------- rider side ---------------- */
let sendT = 0;
RIDE.onStart.push(() => {
  if (!NET.connected || !NET.me) return;
  NET.presence_(true, "rider");
  NET.pub(`app/${NET.me}/playing`, {g: "rider", t: Date.now()}, {retain: true});
  NET.cmd(NET.partnerHog, "alert ride");
  push(NET.partner, "ride", `${NET.name(NET.me)} is riding to Sofia`, "Tap to watch and send a gust (shake your hedgehog).");
});
RIDE.onFrame.push(s => {
  const now = performance.now(); if (now - sendT < 200 || !NET.connected || !NET.me) return; sendT = now;
  NET.pub(`app/${NET.me}/live`, {k: "ride", km: +s.km.toFixed(3), z: +s.z.toFixed(1), px: +s.px.toFixed(3), spd: +s.spd.toFixed(1), l: s.lives, a: s.apples,
    jy: +s.jy.toFixed(2), r: +s.roll.toFixed(2), p: +s.pitch.toFixed(2), w: s.wind, g: s.gusts, sv: s.survived, at: Date.now()});
});
RIDE.onEnd.push(s => {
  if (!NET.connected || !NET.me) return;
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
function startWatch() {
  const cv = $("#cv"); let [c, w, h] = ARC.fit(cv);
  hogStream(true); phoneShake(true);
  const btn = document.createElement("button"); btn.id = "lv-gust"; btn.textContent = "Send a gust";
  btn.style.cssText = "position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:var(--red);color:#fff;font-weight:600;padding:0 22px;z-index:3";
  btn.onclick = () => sendGust("button"); $("#g-body").appendChild(btn);
  NET.presence_(true, "watch");
  const HZ = Math.round(h * 0.33), RW = w * 0.62, sc = Math.min(w / 360, h / 620);
  let last = performance.now(), t = 0, gait = 0;
  function frame(now) {
    if (!SP.G.on || SP.G.id !== "watch") return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const s = W.s;
    gait += (s && s.spd || 20) * 0.42 * dt;   // legs: the step phase grows with speed (t × speed made them flicker when the speed changed)
    if (s) { W.z += s.spd * dt; if (W.z < s.z - 8 || W.z > s.z + 25) W.z = s.z; W.px += (s.px - W.px) * Math.min(1, dt * 8); }
    const stale = performance.now() - W.rx;
    if (stale > 30000 && !W.ended) { W.ended = {k: "lost"}; return finish(); }
    // sky + hills
    const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, "#9fd0e8"); g.addColorStop(1, "#e8f1d8"); c.fillStyle = g; c.fillRect(0, 0, w, HZ + 2);
    const bend = W.z * 0.002, km = s ? s.km % ARC.TRIP : 0, far = km > 600;
    c.fillStyle = far ? "#8c9bb0" : "#9cbf7a"; c.beginPath(); c.moveTo(0, HZ);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, HZ - (far ? 38 : 18) - Math.sin((x + bend * 60) / 50) * (far ? 22 : 9) - Math.sin((x + bend * 60) / 23) * (far ? 10 : 4));
    c.lineTo(w, HZ); c.fill();
    // road
    let slope = 0, X = 0, prevD = 1; const z = W.z, px = W.px;
    for (let y = h; y > HZ + 1; y -= 2) {
      const p = (y - HZ) / (h - HZ), d = 1 / p, wz = z + d * 6;
      slope += curve(wz) * 0.012 * (d - prevD); X += slope * (d - prevD); prevD = d;
      const cx = w / 2 + (X - px) * RW * p, rw = RW * p, alt = Math.floor(wz / 14) % 2;
      c.fillStyle = alt ? "#7fa33a" : "#739733"; c.fillRect(0, y - 2, w, 2);
      c.fillStyle = alt ? "#a67f4a" : "#9a7444"; c.fillRect(cx - rw * 1.1, y - 2, rw * 2.2, 2);
      c.fillStyle = alt ? "#cfac72" : "#c6a36a"; c.fillRect(cx - rw, y - 2, rw * 2, 2);
    }
    for (let k = 0; k < 10; k++) { const zz = Math.ceil(z / 14) * 14 + k * 14, d = (zz - z) / 6; if (d < 1.2) continue; const p = 1 / d, side = (k % 2 ? 1 : -1) * (1.7 + (k * 37 % 10) / 8);
      ARC.sprite(c, k % 3 ? "tree" : "bush", w / 2 + (side - px) * RW * p, HZ + (h - HZ) * p, RW * p, t); }
    if (s) ARC.drawRider(c, w / 2, h - 14 * sc, sc * 1.05, clamp(s.r || 0, -0.8, 0.8), gait, clamp(s.p || 0, -0.6, 0.8), s.jy || 0);
    if (s && s.w) { c.strokeStyle = "#ffffffaa"; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = HZ + ((i * 53 + t * 90) % (h - HZ)), xx = ((i * 97 + t * 420 * s.w) % (w + 80) + w + 80) % (w + 80) - 40; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 38 * s.w, yy - 2); c.stroke(); } }
    // HUD
    const name = NET.name(W.who);
    ARC.hud(c, `● LIVE · ${name}`, 14, 26, "left", 15, "#ffd0c8");
    if (s) {
      ARC.hud(c, "♥".repeat(Math.max(0, s.l || 0)), w - 14, 26, "right", 18, "#ff9fb0");
      ARC.hud(c, `${s.a || 0} apples · ${Math.round((s.spd || 0) * 1.6)} km/h`, w / 2, 50, "center", 14);
      const bx = 14, bw = w - 28, by = 62; c.fillStyle = "#0004"; c.fillRect(bx, by, bw, 6); c.fillStyle = "#f2b632"; c.fillRect(bx, by, bw * km / ARC.TRIP, 6);
      for (const [k] of ARC.CITIES) { c.fillStyle = "#fffdf6"; c.fillRect(bx + bw * k / ARC.TRIP - 1, by - 2, 2, 10); }
      const left = 3 - Math.max(W.sent, s.g || 0);
      ARC.hud(c, `${Math.round(ARC.TRIP - km)} km to Sofia · gusts left: ${left}`, w / 2, by + 24, "center", 13);
      const b = $("#lv-gust"); if (b) { b.disabled = left <= 0 || !!s.w; b.style.opacity = b.disabled ? .45 : 1; }
    } else ARC.hud(c, "waiting for the ride…", w / 2, h / 2, "center", 16);
    if (stale > 4000 && s) ARC.hud(c, "connection hiccup…", w / 2, HZ + 30, "center", 14, "#ffd0c8");
    SP.G.loop = requestAnimationFrame(frame);
  }
  SP.G.loop = requestAnimationFrame(frame);
}
function stopWatch() { W.lastWho = W.who; hogStream(false); phoneShake(false); const b = $("#lv-gust"); if (b) b.remove(); W.who = ""; if (NET.connected) NET.presence_(true, ""); }
function finish() { if (SP.G.on && SP.G.id === "watch") SP.endGame(); }

SP.EXT.watch = {title: "Watching the ride", icon: "i-horse",
  intro: () => `${SP.esc(NET.name(W.who))} is riding to Sofia right now. Shake your hedgehog (or this phone) to send a gust: it pushes the horse sideways and makes ${SP.esc(NET.name(W.who))}'s hedgehog shiver. Three gusts per ride. Every gust survived gives ${SP.esc(NET.name(W.who))} 3 apples.`,
  start: startWatch, stop: stopWatch, reward: n => n,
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
