/* ===================== Spencer arcade: motion games driven by the real hedgehog =====================
   Source of motion: the hedgehog's MPU-6050, streamed by firmware 0.1.1 over the relay (aboop/PAIR/<me>/imu),
   or touch / keys when no hedgehog is connected (always the case inside the Claude app: live connections are blocked there). */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), EXT = SP.EXT;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const THREE_URL = "lib/three-r128.min.js";   // our own copy (v0.8.6)

/* ---------- icons ---------- */
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-revolver" viewBox="0 0 24 24"><path d="M2.500 7.200C2.500 6.500 3 6 3.700 6H18.500C19 6 19.300 6.200 19.500 6.600L21.300 6.500V9.700L19.300 9.800C19 10.200 18.700 10.300 18.300 10.300H3.700C3 10.300 2.500 9.800 2.500 9.200z" fill="#8b939c"/><path d="M2.500 8.600H20V9.700C19 10.300 18.700 10.300 18.300 10.300H3.700C3 10.300 2.500 9.800 2.500 9.200z" fill="#6b737c"/><rect x="9" y="5" width="6.500" height="7" rx="1.800" fill="#6b737c"/><path d="M10 6.800h4.500M10 8.600h4.500M10 10.400h4.500" stroke="#4d545c" stroke-width=".8"/><path d="M9.500 11.500C9.300 14 11.500 15 13 13.500V11.500z" fill="none" stroke="#6b737c" stroke-width="1.300"/><path d="M4 10.300H9.500C9.500 13 8.800 16 9.300 19.300C9.400 20 8.900 20.500 8.300 20.500H5C4.300 20.500 3.900 20 4 19.400C4.300 16.500 4.700 13 4 10.300z" fill="#a5673a"/><path d="M4 10.300H6C6.300 13.500 5.800 17 5.800 20.500H5C4.300 20.500 3.900 20 4 19.400C4.300 16.500 4.700 13 4 10.300z" fill="#7d4a26"/><path d="M4 6.800h4" stroke="#c9d0d6" stroke-width=".9" stroke-linecap="round"/></symbol>
<symbol id="i-lamp" viewBox="0 0 24 24"><ellipse cx="12" cy="20.500" rx="8" ry="2" fill="#7fd0f5" opacity=".7"/><circle cx="12" cy="10" r="10" fill="#ffd36a" opacity=".32"/><path d="M9.700 11.500H14.300C15.200 14.500 15.300 17.500 14.900 20.200Q12 21.400 9.100 20.200C8.700 17.500 8.800 14.500 9.700 11.500z" fill="#f3ead5" stroke="#c9b78f" stroke-width=".6"/><path d="M3.200 11.600C3.500 5.800 7.300 2.500 12 2.500C16.700 2.500 20.500 5.800 20.800 11.600Q12 14 3.200 11.600z" fill="#d23a2c"/><path d="M20.800 11.600C20.500 7 18 4 15 2.900C17.300 5.300 18 8.700 17.400 12.400Q19.500 12.100 20.800 11.600z" fill="#9c2419" opacity=".45"/><path d="M3.200 11.600Q12 14 20.800 11.600Q12 15.600 3.200 11.600z" fill="#ffe9ad"/><g fill="#fffaf0"><ellipse cx="8" cy="7.600" rx="1.700" ry="1.400"/><ellipse cx="13" cy="5.200" rx="1.700" ry="1.200"/><ellipse cx="16" cy="9.200" rx="1.400" ry="1.200"/><ellipse cx="11.300" cy="10.200" rx="1.200" ry=".9"/></g></symbol>
<symbol id="i-horse" viewBox="0 0 24 24"><path d="M8.300 3.300C6.200 5.300 4.500 9 4.700 13C4.800 16 5 18.500 4.500 21.500H9L10 5z" fill="#4a2c16"/><path d="M9.500 1.800L12 4.300C14.800 4.900 16.800 6.900 18 9.800C19 12 20.700 13.600 20.900 15.300C21 16.700 19.800 17.500 18.500 17.300C16.500 17 15 15.500 12.900 14.700C13.500 17 13.800 19 13.600 21.500H7C6.300 16.500 6.200 9.500 8.900 5.300z" fill="#a0653a"/><path d="M7 21.500C6.300 16.500 6.200 9.500 8.900 5.300L10 4.500C8.700 10 9 16 9.800 21.500z" fill="#7a4825"/><path d="M12 4.300C10.800 5.800 10.700 7.300 11.200 9C12.300 8 12.800 6.300 12 4.300z" fill="#4a2c16"/><path d="M15.300 9.300C14.500 11 13.500 12.800 12.900 14.700" stroke="#5f3719" stroke-width="1.100" fill="none" stroke-linecap="round"/><circle cx="14.200" cy="8.200" r="1.050" fill="#1d1712"/><circle cx="13.900" cy="7.900" r=".35" fill="#fff"/><circle cx="19.300" cy="15" r=".6" fill="#4a2c16"/></symbol>
<symbol id="i-nut" viewBox="0 0 24 24"><path d="M3.500 13.500C2.500 9 5 4.500 8.700 4.700C12.300 5 13.500 9.500 11.700 13.500C10.300 16.700 8.500 18.700 6.700 18.300C5 17.900 4 15.800 3.500 13.500z" fill="#b5713a"/><path d="M11.700 13.500C10.300 16.700 8.500 18.700 6.700 18.300C9 16 10.800 11 10 5.300C12.700 6.300 13.400 9.800 11.700 13.500z" fill="#8a5024" opacity=".7"/><path d="M6.300 7.500C5.300 9.500 5.300 12.500 6 15M8.700 6.800C8 9.500 7.800 13 8.200 15.800" stroke="#e0a56a" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M13.700 11.200C14.500 7.800 18 6.500 20.300 8.700C22.500 11 21.800 15.300 19 17.800C17 19.500 14.500 19.800 13.700 18.500C13 17.200 14 16.200 15.300 15.500C17 14.500 17.300 13 16.300 12.500C15 12 13.400 12.800 13.700 11.200z" fill="#f0d9a4" stroke="#c9a766" stroke-width=".7"/><path d="M18 9.300C19.700 10 20 12.300 19 14.200" stroke="#fff6dc" stroke-width="1" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-bowl" viewBox="0 0 24 24"><path d="M17.500 2C19 2 20 3.200 19.800 4.800C19.600 6.300 19 7 19.200 8.300C19.500 10.500 21.800 12.500 21.500 16.500C21.300 19 20.300 20.800 19.300 21.800H15.700C14.700 20.800 13.700 19 13.500 16.500C13.200 12.500 15.500 10.500 15.800 8.300C16 7 15.400 6.300 15.200 4.800C15 3.200 16 2 17.500 2z" fill="#fffaf0" stroke="#c3b08a" stroke-width=".8"/><path d="M15.900 6.900Q17.500 7.600 19.100 6.900L19.300 8.900Q17.500 9.700 15.700 8.900z" fill="#d23a2c"/><circle cx="8.700" cy="14.500" r="7.300" fill="#5a3b9c"/><path d="M15.300 17.400A7.300 7.300 0 1 1 5.200 8.100C2 13 6 20 15.300 17.400z" fill="#3b2470" opacity=".75"/><g fill="#1f1140"><circle cx="8.800" cy="11.200" r="1"/><circle cx="11.700" cy="12" r="1"/><circle cx="9.600" cy="14" r="1.100"/></g><path d="M4.300 11.300C4.900 9.900 5.900 9 7.200 8.600" stroke="#a88ae0" stroke-width="1.100" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-golf" viewBox="0 0 24 24"><ellipse cx="12" cy="18.700" rx="9.700" ry="3.300" fill="#6fa13c"/><ellipse cx="12" cy="17.900" rx="9.700" ry="3.100" fill="#86bb4c"/><ellipse cx="13" cy="18" rx="2.300" ry=".85" fill="#2f4a18"/><path d="M12.500 18V2.500" stroke="#8a5a34" stroke-width="1.500" stroke-linecap="round"/><path d="M13.100 2.700C15.500 2.500 17.500 4.500 20.500 4.600C18.800 6 18.700 7 19.700 8.700C17.300 8.700 15.500 7.500 13.100 8.300z" fill="#d23a2c"/><path d="M13.100 6.500C15.500 5.900 17.300 7 19.200 7.300C19.200 7.700 19.400 8.200 19.700 8.700C17.300 8.700 15.500 7.500 13.100 8.300z" fill="#a32519" opacity=".6"/><circle cx="6.500" cy="16.800" r="1.700" fill="#fff" stroke="#c3bcab" stroke-width=".5"/></symbol>
<symbol id="i-show" viewBox="0 0 24 24"><path d="M12 2.6 14.4 8.6 20.8 9 15.9 13 17.5 19.3 12 15.8 6.5 19.3 8.1 13 3.2 9 9.6 8.6Z" fill="#f2b632"/><circle cx="5" cy="4.5" r="1.3" fill="#d23a2c"/><circle cx="19.5" cy="4" r="1.1" fill="#3a6fd8"/><circle cx="20" cy="20" r="1.2" fill="#5f9a2c"/></symbol>
<symbol id="i-fish" viewBox="0 0 24 24"><path d="M16.500 12C18.500 9 20.500 7.300 22 7.200C21.200 10 21.200 14 22 16.800C20.500 16.700 18.500 15 16.500 12z" fill="#2f77ad"/><path d="M8.500 7.300C10 4.800 13.500 4.500 15 5.800C14.500 7 13.800 8 13.500 9z" fill="#2f77ad"/><path d="M1.800 12.300C4.500 7.300 12.500 5.800 18 12C12.500 18.200 4.500 17.300 1.800 12.300z" fill="#4a9bd3"/><path d="M1.800 12.300C6 14.500 12.500 14.800 18 12C12.500 18.200 4.500 17.300 1.800 12.300z" fill="#bfe2f5" opacity=".75"/><path d="M8.700 8.700C9.900 10.700 9.900 13.700 8.700 15.600" stroke="#2f77ad" stroke-width="1.100" fill="none" stroke-linecap="round"/><path d="M11.500 10.300q1.200 .9 0 1.900M14 10.700q1 .7 0 1.500" stroke="#2f77ad" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="5.900" cy="11" r="1.300" fill="#fff"/><circle cx="5.700" cy="11" r=".75" fill="#1d1712"/></symbol>
<symbol id="i-polish" viewBox="0 0 24 24"><path d="M9.200 2.700C9.200 2 9.700 1.500 10.400 1.500H13.600C14.300 1.500 14.800 2 14.800 2.700L15.200 9.800H8.800z" fill="#5a4a58"/><path d="M13 1.500H13.600C14.300 1.500 14.800 2 14.800 2.700L15.200 9.800H13.200z" fill="#3a2e39"/><path d="M10.600 3.300V8.200" stroke="#a593a2" stroke-width=".9" stroke-linecap="round"/><rect x="8" y="9.300" width="8" height="1.900" rx=".8" fill="#f2c94c"/><path d="M8.300 11.200H15.700C18 12.300 18.700 14 18.700 16.300V19.500C18.700 21.300 17.500 22.300 15.800 22.300H8.200C6.500 22.300 5.300 21.300 5.300 19.500V16.300C5.300 14 6 12.300 8.300 11.200z" fill="#f27aa8"/><path d="M15.700 11.200C18 12.300 18.700 14 18.700 16.300V19.500C18.700 21.300 17.500 22.300 15.800 22.300H13.800C15.500 19.500 16 15 14.500 11.200z" fill="#c94a7e" opacity=".6"/><path d="M7.700 14.800C7.400 16.500 7.500 18 7.700 19.300" stroke="#ffd3e3" stroke-width="1.300" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-quill" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2" fill="#fbf6ea" stroke="#9a8fb5"/><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="#9a8fb5" stroke-width="1.4"/><path d="M7 16c2-3 3 1 5-1s2-2 4 0" fill="none" stroke="#ff4f8b" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="i-acorn2" viewBox="0 0 24 24"><path d="M2 20.500Q12 18.700 22 20.500V22H2z" fill="#6fa13c"/><path d="M7.300 10.700C7 15.500 9.500 18.700 12 20.200C14.500 18.700 17 15.500 16.700 10.700z" fill="#d9964a"/><path d="M14 10.700H16.700C17 15.500 14.500 18.700 12 20.200C13.700 17.500 14.300 14 14 10.700z" fill="#a86a2a" opacity=".6"/><path d="M5.800 10.500C5.500 6.800 8.500 5 12 5C15.500 5 18.500 6.800 18.200 10.500Q12 12.700 5.800 10.500z" fill="#7a4e2c"/><path d="M8 8.500l1.500 1.300M11 7.200l1.300 1.600M14.500 7.500l1.300 1.500M9.800 6.700l.8 .9" stroke="#a87a50" stroke-width=".9" stroke-linecap="round"/><path d="M12 5.200C12 3.800 12.400 2.800 13.400 2" stroke="#5f3b20" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M9.200 12.800C9.200 14.500 9.700 15.800 10.300 16.800" stroke="#f3c78e" stroke-width="1.100" fill="none" stroke-linecap="round"/><path d="M3.500 14.500q-1.300 1.500 0 3M20.500 14.500q1.300 1.500 0 3" stroke="#8fa86a" stroke-width="1.100" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-ball" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#5a3d24"/><circle cx="12" cy="12" r="9" fill="none" stroke="#9a7048" stroke-width="2.4" stroke-dasharray="1.6 2.2"/><circle cx="14.6" cy="14" r="3.4" fill="#e6c9a0"/><circle cx="16.8" cy="15.4" r="1.1" fill="#1d1712"/></symbol>
<symbol id="i-mirror" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10.5" ry="9.5" fill="none" stroke="#8fa3c8" stroke-width="1.6" stroke-dasharray="2.4 2"/><use href="#i-hog" x="3.5" y="3" width="17" height="17"/></symbol>
<symbol id="i-link" viewBox="0 0 24 24"><path d="M3.5 9.5a12 12 0 0 1 17 0M6.8 13a7.4 7.4 0 0 1 10.4 0" stroke="#5f7a2c" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="12" cy="17" r="2.4" fill="#d23a2c"/></symbol>`);

/* ---------- small vector maths ---------- */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const normq = q => { const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return q.map(v => v / n); };
const qrot = (q, v) => { const [w, x, y, z] = q; return [
  (1 - 2 * (y * y + z * z)) * v[0] + 2 * (x * y - w * z) * v[1] + 2 * (x * z + w * y) * v[2],
  2 * (x * y + w * z) * v[0] + (1 - 2 * (x * x + z * z)) * v[1] + 2 * (y * z - w * x) * v[2],
  2 * (x * z - w * y) * v[0] + 2 * (y * z + w * x) * v[1] + (1 - 2 * (x * x + y * y)) * v[2]]; };
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
// body frame: x = nose, y = left, z = up. roll > 0 = leaning right, pitch > 0 = nose up, yaw > 0 = turned left
function euler(r, p, y) {
  const cr = Math.cos(r), sr = Math.sin(r), cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(y), sy = Math.sin(y);
  return {F: [cy * cp, sy * cp, sp], L: [-cy * sp * sr - sy * cr, -sy * sp * sr + cy * cr, cp * sr], U: [-cy * sp * cr + sy * sr, -sy * sp * cr - cy * sr, cp * cr]};
}

/* ---------- link settings (only in this browser) ---------- */
const NET = window.NET, LK = NET.LK, saveLK = NET.saveLK;     // one relay connection for the whole app (net.js)
if (!LK.dev) LK.dev = NET.myHog || "hers";

/* ---------- the motion state every game reads ---------- */
const MO = {src: "touch", q: [1, 0, 0, 0], init: false, roll: 0, pitch: 0, yaw: 0, yaw0: 0, F: [1, 0, 0], L: [0, 1, 0], U: [0, 0, 1],
  aimX: 0, aimY: 0, lz: 0, nose: false, last: 0, pk: 0, h: {}, want: false, rawA: [], rawG: [], status: ""};
const emit = (e, d) => { const f = MO.h[e]; if (f) f(d); };
const live = () => MO.src === "hog" && performance.now() - MO.last < 1500;
/* v0.6.10 is the hedgehog really there? (owner: "the hedgehog isn't connected", with his instructions and sliders on screen).
   MO.src "hog" only says the app reached the relay; the hedgehog reports on:1 while awake, and the relay reports on:0 for him
   when he's off or asleep. Everything the player reads (how to play, sliders, "connected") goes by this. */
MO.here = () => live() || (MO.src === "hog" && !!(((NET.hogStatus || {})[LK.dev]) || {}).on);
let introHere = null;   // he wakes up or goes off while a start card is open: draw the card again
setInterval(() => { if (!document.querySelector("#g-body .over #g-go")) { introHere = null; return; } const h = MO.here(); if (introHere !== null && h !== introHere) SP.reIntro(); introHere = h; }, 700);
function setEuler(r, p, y) { const e = euler(r, p, y); MO.F = e.F; MO.L = e.L; MO.U = e.U; MO.roll = r; MO.pitch = p; MO.yaw = y; aimFromPose(); }
function aimFromPose() {
  const d = angDiff(MO.yaw, MO.yaw0);
  const k = MO.sensNow || 1; MO.aimX = Math.tanh(-d * k / 0.5) * 1.15; MO.aimY = Math.tanh(MO.pitch * k / 0.45) * 1.15;
}
function derive() {
  MO.pitch = Math.asin(clamp(MO.F[2], -1, 1));
  MO.roll = Math.atan2(MO.L[2], MO.U[2]);
  if (Math.abs(MO.F[2]) < 0.96) MO.yaw = Math.atan2(MO.F[1], MO.F[0]);
  aimFromPose();
}
const AS = 1 / 4096, GS = Math.PI / 180 / 16.4, DT = 0.01;
let still = 0, liftN = 0, liftT = 0;
function sample(a, gRaw) {
  MO.rawA.push(a); MO.rawG.push(gRaw); if (MO.rawA.length > 120) { MO.rawA.shift(); MO.rawG.shift(); }
  const g = [gRaw[0] - LK.bias[0], gRaw[1] - LK.bias[1], gRaw[2] - LK.bias[2]];
  const an = Math.hypot(a[0], a[1], a[2]), gn = Math.hypot(g[0], g[1], g[2]);
  if (!MO.init && an > 0.5) { const n = nrm(a), w = 1 + n[2]; MO.q = w < 1e-3 ? [0, 1, 0, 0] : normq([w, n[1], -n[0], 0]); MO.init = true; MO.needYaw = true; }
  if (gn < 0.05 && Math.abs(an - 1) < 0.05) { if (++still > 50) for (let i = 0; i < 3; i++) LK.bias[i] += 0.01 * g[i]; } else still = 0;   // gyro drift follow-up while he rests
  // Mahony filter: gyro for speed, gravity to stay level
  let [w, x, y, z] = MO.q, gx = g[0], gy = g[1], gz = g[2];
  if (an > 0.4 && an < 1.6) {
    const ax = a[0] / an, ay = a[1] / an, az = a[2] / an;
    const vx = 2 * (x * z - w * y), vy = 2 * (w * x + y * z), vz = w * w - x * x - y * y + z * z;
    const k = Math.abs(an - 1) < 0.12 ? 2.2 : 0.25;
    gx += k * (ay * vz - az * vy); gy += k * (az * vx - ax * vz); gz += k * (ax * vy - ay * vx);
  }
  const hh = DT / 2;
  MO.q = normq([w + (-x * gx - y * gy - z * gz) * hh, x + (w * gx + y * gz - z * gy) * hh, y + (w * gy - x * gz + z * gx) * hh, z + (w * gz + x * gy - y * gx) * hh]);
  const m = LK.mount || {f: [1, 0, 0], l: [0, 1, 0], u: [0, 0, 1]};
  MO.F = qrot(MO.q, m.f); MO.L = qrot(MO.q, m.l); MO.U = qrot(MO.q, m.u);
  derive();
  if (MO.needYaw) { MO.needYaw = false; MO.yaw0 = MO.yaw; }
  // a quick lift = the world-vertical part of the acceleration jumps above 1 g
  const aw = qrot(MO.q, a); MO.lz = MO.lz * 0.5 + (aw[2] - 1) * 0.5;
  if (MO.lz > 0.32) { if (++liftN === 3 && performance.now() - liftT > 650 && !MO.devEv) { liftT = performance.now(); emit("lift"); } } else liftN = 0;
}
/* v0.4 (firmware 0.4.0): gestures recognised on the hedgehog arrive inside the stream as "E:name[:a[:b]]@k" tokens,
   k = the sample they belong to. They are queued with the samples, so they fire exactly in step with the motion.
   jump -> "lift" + "jump", land, sw -> "swing" {dps, axis}, shake, tap, flip, np -> "nose" + "noseDown", nr -> "noseUp". */
function devEvent(name, a, b) {
  MO.devEv = true; MO.lastEv = {name, a, b, t: performance.now()};
  if (name === "np") { MO.nose = true; emit("nose"); emit("noseDown"); }
  else if (name === "nr") { MO.nose = false; emit("noseUp"); }
  else if (name === "jump") { emit("lift"); emit("jump", {g: a / 100}); }
  else if (name === "sw") emit("swing", {dps: a, axis: b});
  else emit(name, {v: a});
}
function feed(msg) {
  const parts = String(msg).split("|"); if (parts.length < 3) return;
  const nose = parts[1] === "1";
  if (!MO.devEv) { if (nose && !MO.nose) emit("nose"); MO.nose = nose; }   // old firmware: the batch header is all we know
  const smp = [], evs = [];
  for (let i = 2; i < parts.length; i++) {
    const p = parts[i];
    if (p.startsWith("E:")) { const m = /^E:([a-z]+)(?::(-?\d+))?(?::(-?\d+))?@(\d+)$/.exec(p); if (m) evs.push({name: m[1], a: m[2] === undefined ? null : +m[2], b: m[3] === undefined ? null : +m[3], k: +m[4]}); continue; }
    const v = p.split(",").map(Number); if (v.length < 6 || v.some(isNaN)) continue;
    smp.push([[v[0] * AS, v[1] * AS, v[2] * AS], [v[3] * GS, v[4] * GS, v[5] * GS]]);
  }
  for (let j = 0; j < smp.length; j++) { queue.push(smp[j]); for (const e of evs) if (e.k === j) queue.push(e); }
  for (const e of evs) if (e.k >= smp.length) queue.push(e);
  MO.last = performance.now(); MO.pk++;
  if (feed.now) drain(1e9);   // tests: process at once
}
// the relay allows ~10 messages/s, so samples come in batches of 12 (120 ms): play them back at their real 100 Hz pace
const queue = []; let playT = 0;
function drain(n) { while (n > 0 && queue.length) { const q = queue.shift(); if (q.name) devEvent(q.name, q.a, q.b); else { sample(q[0], q[1]); n--; } } }
(function play(t) {
  const due = playT ? Math.round((t - playT) / 10) : 1;
  if (due > 0) { drain(queue.length > 30 ? due + queue.length - 24 : due); playT = t; }   // a backlog (network hiccup) is caught up quickly
  requestAnimationFrame(play);
})(0);
/* ---------- v0.4 motion kit for the games ----------
   MO.oneEuro(minCutoff, beta): adaptive smoothing (Casiez et al. 2012): calm when slow, sharp when fast. f.f(x, tSeconds).
   MO.levels(game) -> {s, v}: this game's own sliders × Settings → In games.   MO.cue(name, arg): a cue at those levels.
   MO.profile = "ride" | "nuts" | "bowl" | … tells the hedgehog which reflexes to play itself (sent with every "game" ping). */
function OneEuro(minCutoff = 1.0, beta = 0.02, dCutoff = 1.0) {
  let xp = null, dxp = 0, tp = 0;
  const alpha = (cut, dt) => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
  return {f(x, t) {
    if (xp === null) { xp = x; tp = t; return x; }
    const dt = Math.max(1e-3, t - tp); tp = t;
    const dx = (x - xp) / dt, a = alpha(dCutoff, dt); dxp = a * dx + (1 - a) * dxp;
    const ad = alpha(minCutoff + beta * Math.abs(dxp), dt); xp = ad * x + (1 - ad) * xp;
    return xp;
  }, reset() { xp = null; dxp = 0; }};
}
MO.oneEuro = (m, b, d) => OneEuro(m, b, d);
MO.levels = game => {
  const g = Object.assign({s: 100, v: 100}, LK.gamefx || {}), own = Object.assign({s: 100, v: 100}, (LK.gamefxPer || {})[game] || {});
  return {s: Math.round(own.s * g.s / 100), v: Math.round(own.v * g.v / 100)};
};
MO.setLevels = (game, lv) => { LK.gamefxPer = LK.gamefxPer || {}; LK.gamefxPer[game] = Object.assign({s: 100, v: 100}, LK.gamefxPer[game] || {}, lv); saveLK(); ping(); };
/* v0.5: what the hedgehog can do itself. MO.fw("0.4.6") = its firmware is at least that; MO.hogSound() = it plays game sounds now,
   so the phone stays quiet for the same moment (two copies 0.2 s apart sounded like an echo) */
MO.fw = v => { const st = ((NET.hogStatus || {})[LK.dev]) || {}; return !!st.v && st.v.localeCompare(v, undefined, {numeric: true}) >= 0; };
MO.hogSound = () => { const st = ((NET.hogStatus || {})[LK.dev]) || {}; return live() && MO.fw("0.4.0") && MO.levels(MO.profile).s > 0 && !(st.o && st.o[0] === "0"); };
MO.cue = (name, arg = "") => { if (!live()) return false; const lv = MO.levels(MO.profile); return NET.cmd(LK.dev, `cue ${name} ${lv.s} ${lv.v}${arg ? " " + arg : ""}`); };
/* quick sliders inside a game: MO.fxPanel(game) returns HTML, MO.wireFx(game) hooks it up (call after inserting) */
/* v0.5.2 tilt sensitivity per game (owner: "a sensitivity slider in every game that uses the accelerometer"): 40–250 %,
   100 % = as tuned. Games multiply their tilt by MO.sens(game); pointer games read MO.sensNow (none since the Pirate blade went, v0.5.6). */
MO.sens = game => clamp(((LK.sensPer || {})[game] ?? 100) / 100, 0.4, 2.5);
MO.sensNow = 1;
MO.fxPanel = game => { const own = Object.assign({s: 100, v: 100}, (LK.gamefxPer || {})[game] || {}), sv = Math.round(MO.sens(game) * 100);
  return `<div class="gfx" style="display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:13px;margin:6px 0;color:#f6f1e4">
    <label style="flex:1 1 40%">Hedgehog sound<input type="range" id="gfx-${game}-s" min="0" max="100" step="10" value="${own.s}" style="width:100%;height:36px;accent-color:#c8201a"></label>
    <label style="flex:1 1 40%">Vibration<input type="range" id="gfx-${game}-v" min="0" max="100" step="10" value="${own.v}" style="width:100%;height:36px;accent-color:#c8201a"></label>
    <label style="flex:1 1 100%">Tilt sensitivity <b id="gfx-${game}-tv">${sv} %</b><input type="range" id="gfx-${game}-t" min="40" max="250" step="10" value="${sv}" style="width:100%;height:36px;accent-color:#c8201a"></label></div>`; };
MO.wireFx = game => {
  for (const k of ["s", "v"]) { const el = document.getElementById(`gfx-${game}-${k}`); if (el) el.onchange = () => { MO.setLevels(game, {[k]: +el.value}); MO.cue(k === "s" ? "ding" : "tick"); }; }
  const t = document.getElementById(`gfx-${game}-t`), tv = document.getElementById(`gfx-${game}-tv`);
  if (t) { t.oninput = () => { tv.textContent = t.value + " %"; }; t.onchange = () => { LK.sensPer = Object.assign({}, LK.sensPer, {[game]: +t.value}); saveLK(); }; }
};
MO.profile = ""; MO.reflex = undefined; MO.ping = () => ping();
/* v0.6.6 hedgehog assists (owner: "a dynamic hitbox and/or aimbot for the games when played on the hedgehog, to balance it
   out"). Only with the real hedgehog; tapping is easy enough already. Two things make the hedgehog harder than a finger:
   1. lag: what the app sees is ~0.12–0.3 s behind his hand (batches + relay + replay queue; same estimate as the ride).
      Anything she times against the screen (a power bar, a nail filling up, a moving bottle) is judged that much earlier.
   2. the press wobble: pressing his nose tips him a little, so whatever the tilt selects jumps at the very moment she
      presses. MO.track() keeps the last second of a value; steady() gives what it was just before the press began. */
MO.lag = () => live() ? Math.min(0.3, 0.12 + queue.length * 0.01) : 0;
MO.track = () => { const H = [];
  return {push(v, t) { H.push([t, v]); while (H.length && t - H[0][0] > 1.2) H.shift(); },
    steady(t, fb) { const s = H.filter(([u]) => u >= t - 0.5 && u <= t - 0.1).map(x => x[1]).sort((a, b) => a - b); return s.length >= 3 ? s[s.length >> 1] : fb; },
    at(t, fb) { for (let i = H.length - 1; i >= 0; i--) if (H[i][0] <= t) return H[i][1]; return fb; }}; };
window.SPENCER_DEBUG = {MO, feed, LK, euler, devEvent, EXT};
feed.now = false;

/* ---------- relay connection (works when the page is opened outside the Claude app) ---------- */
const loadScript = NET.loadScript;
/* motion stream from the hedgehog: ask it for "game" every 3 s while a motion game or the link sheet is open */
const imuTopic = () => `${LK.dev}/imu`;
function ping() {
  if (!NET.connected || !MO.want) return;
  const lv = MO.levels(MO.profile), p = MO.reflex !== undefined ? MO.reflex : MO.profile;   // MO.reflex: a game can switch the hedgehog's own reflexes off for a moment ("-")
  NET.cmd(LK.dev, p ? `game ${p} ${lv.s} ${lv.v}` : "game");   // firmware 0.4.0 plays its local reflexes at these levels
}
setInterval(ping, 3000);
let imuOn = "";
function want(on) {
  MO.want = on;
  const t = imuTopic();
  if (on && imuOn !== t) { if (imuOn) NET.unsubscribeExtra(imuOn); NET.subscribeExtra(t); imuOn = t; }
  if (on) ping();
}
NET.sub(/^(hers|his)\/imu$/, (m, s, parts) => { if (parts[0] === LK.dev) feed(m.toString()); });
NET.on("connect", () => { MO.src = "hog"; MO.init = false; ping(); refreshLink(); });
NET.on("close", () => { MO.src = "touch"; refreshLink(); });
NET.on("status", () => { if (linkOpen) linkSay(NET.statusMsg || ""); });
async function connect(say) {
  if (!NET.configured()) return say("Fill in the relay settings first.");
  LK.auto = true; saveLK();
  if (NET.client) NET.stop();
  const ok = await NET.start();
  if (!ok) return say(NET.statusMsg || blockedMsg);
  setTimeout(() => { if (!NET.connected) say(NET.status === "error" ? NET.statusMsg : blockedMsg); }, 10000);
}
const blockedMsg = "No connection. Inside the Claude app live connections are blocked, so the games use touch here. Open the copy from HedgeHub in the phone's own browser to play with the real hedgehog (and check the relay settings).";
function disconnect() { LK.auto = false; saveLK(); NET.stop(); MO.src = "touch"; setEuler(0, 0, 0); refreshLink(); }

/* ---------- 3D hedgehog that copies the real one ---------- */
let R3 = null;
async function three() {
  if (R3) return R3;
  await loadScript(THREE_URL);
  const T = window.THREE, renderer = new T.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 60);
  cam.position.set(4.8, 2.0, 5.0); cam.lookAt(0.1, 0.05, 0);
  scene.add(new T.HemisphereLight(0xfff4dc, 0x3b4a26, 1.0));
  const sun = new T.DirectionalLight(0xffffff, 0.7); sun.position.set(3, 6, 5); scene.add(sun);
  const moss = new T.Mesh(new T.CylinderGeometry(1.8, 1.95, 0.3, 48), new T.MeshLambertMaterial({color: 0x5f7a2c})); moss.position.y = -1.22; scene.add(moss);
  const hog = buildHog(T, false), ghost = buildHog(T, true); ghost.visible = false; scene.add(hog, ghost);
  R3 = {T, renderer, scene, cam, hog, ghost, moss};
  realHog(T).then(parts => {    // swap the drawn stand-in for the real one as soon as the model file is in
    for (const [grp, gh] of [[hog, false], [ghost, true]]) { while (grp.children.length) grp.remove(grp.children[0]); for (const m of realMeshes(T, parts, gh)) grp.add(m); }
    moss.position.y = -1.0; R3.real = true;
  }).catch(() => {});
  return R3;
}
/* v0.5: the real hedgehog, 1:1. hog3d.bin is made from the printed CAD (HedgeHub 09_App/tools/hog_model.py): shell v2.10 outside
   (beige skin + ears, brown quills + fur, black eyes + mouth), base v3, nose cap. Only the outside, decimated, int16 mm. */
const HOG_COL = [0xd8c6a6, 0x5b3b22, 0x161210, 0xd8c6a6,   // beige, brown, black, beige (base)
  0x8d8f91, 0x1f3b2d, 0xc9cdd2, 0xd4a83a, 0x2d4f8a];       // v0.5.4 the inside: grey chassis + deck, dark PCBs, silver USB-C, gold pogo pins, blue battery
let hogParts = null;
function realHog(T) {
  if (hogParts) return Promise.resolve(hogParts);
  return fetch("hog3d.bin").then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error("no model"))).then(buf => {
    const dv = new DataView(buf); if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== "HOG1") throw new Error("bad model");
    const n = dv.getUint16(4, true), sc = dv.getFloat32(6, true), parts = []; let o = 10;
    const C = [4, 0, 28], K = 1 / 33;   // CAD mm (x nose, y left, z up) -> scene (x nose, y up, z right), body centre at the origin
    for (let i = 0; i < n; i++) {
      const col = dv.getUint8(o), nv = dv.getUint32(o + 1, true), nt = dv.getUint32(o + 5, true); o += 9;
      const q = new Int16Array(buf.slice(o, o + nv * 6)); o += nv * 6;
      const big = nv >= 65536, idx = big ? new Uint32Array(buf.slice(o, o + nt * 12)) : new Uint16Array(buf.slice(o, o + nt * 6)); o += nt * (big ? 12 : 6);
      if (o % 2) o++;
      const pos = new Float32Array(nv * 3);
      for (let v = 0; v < nv; v++) { const x = q[v * 3] * sc, y = q[v * 3 + 1] * sc, z = q[v * 3 + 2] * sc; pos[v * 3] = (x - C[0]) * K; pos[v * 3 + 1] = (z - C[2]) * K; pos[v * 3 + 2] = -(y - C[1]) * K; }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
      parts.push({col, g});
    }
    return hogParts = parts;
  });
}
function realMeshes(T, parts, ghost) {
  return parts.map(({col, g}) => new T.Mesh(g, ghost ? new T.MeshBasicMaterial({color: 0xbcd4ff, transparent: true, opacity: 0.3, depthWrite: false})
    : new T.MeshStandardMaterial({color: HOG_COL[col] ?? 0x888888, roughness: col === 2 ? 0.35 : col >= 6 && col <= 7 ? 0.3 : 0.85, metalness: col === 6 || col === 7 ? 0.6 : 0,
        flatShading: col === 1, side: col <= 3 ? T.DoubleSide : T.FrontSide})));   // quills flat-shaded: crisp spikes; v0.5.4 shell double-sided: no see-through gaps
}
function buildHog(T, ghost) {   // stand-in until hog3d.bin is loaded (offline first start); shaped after the v2.6 shell: round body, quill coat up to a diagonal line over the head, ears on that line
  const g = new T.Group(), SX = 1.12, SY = 0.96, SZ = 1.0;
  const FACE = new T.Vector3(0.82, -0.57, 0).normalize();
  const coat = n => n.dot(FACE) < 0.22 && n.y > -0.55;            // n = surface normal
  const surf = n => new T.Vector3(n.x * SX, n.y * SY, n.z * SZ);   // point on the body for a direction
  const mat = (c, vc) => ghost ? new T.MeshBasicMaterial({color: 0xbcd4ff, transparent: true, opacity: 0.3, depthWrite: false}) : new T.MeshStandardMaterial({color: c, roughness: 0.8, vertexColors: !!vc});
  const bodyG = new T.SphereGeometry(1, 48, 32);
  if (!ghost) {
    const pos = bodyG.attributes.position, col = [], br = new T.Color(0x4a3220), be = new T.Color(0xeadbc2), v = new T.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const c = coat(v) ? br : be; col.push(c.r, c.g, c.b); }
    bodyG.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  }
  const body = new T.Mesh(bodyG, mat(0xffffff, true)); body.scale.set(SX, SY, SZ); g.add(body);
  const put = (r, c, sc, n, out = 0) => { const m = new T.Mesh(new T.SphereGeometry(r, 24, 16), mat(c)); m.scale.set(...sc); const d = n.clone().normalize(); m.position.copy(surf(d)).addScaledVector(d, out); g.add(m); return m; };
  // quills: flat-ish spikes lying back along the coat
  const cone = new T.ConeGeometry(0.075, 0.34, 4); cone.translate(0, 0.17, 0); cone.scale(1, 1, 0.45);
  const N = 1400, qm = new T.InstancedMesh(cone, mat(0x5a3a22), N), o = new T.Object3D(), up = new T.Vector3(0, 1, 0), back = new T.Vector3(-1, 0.15, 0);
  let k = 0;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, phi = Math.acos(1 - 2 * t), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const n = new T.Vector3(Math.cos(th) * Math.sin(phi), Math.cos(phi), Math.sin(th) * Math.sin(phi));
    if (!coat(n) || n.dot(FACE) > 0.16) continue;
    const nn = new T.Vector3(n.x / SX, n.y / SY, n.z / SZ).normalize();
    let tg = back.clone().addScaledVector(nn, -back.dot(nn)); if (tg.lengthSq() < 1e-3) tg.set(0, -1, 0); tg.normalize();
    const dir = tg.multiplyScalar(0.9).addScaledVector(nn, 0.45).normalize();
    o.position.copy(surf(n)).addScaledVector(nn, -0.04); o.quaternion.setFromUnitVectors(up, dir);
    const s = 0.85 + Math.random() * 0.35; o.scale.set(s, s, s); o.updateMatrix(); qm.setMatrixAt(k, o.matrix);
    if (!ghost) qm.setColorAt(k, new T.Color().setHSL(0.07, 0.5, 0.26 + Math.random() * 0.1));
    k++;
  }
  qm.count = k; if (qm.instanceColor) qm.instanceColor.needsUpdate = true; g.add(qm);
  if (!ghost) {
    for (const z of [-1, 1]) {
      const en = new T.Vector3(0.38, 0.84, z * 0.42), ear = put(0.21, 0xeadbc2, [1, 1.05, 0.45], en, 0.06), pink = put(0.13, 0xf3a7a7, [1, 1.05, 0.3], en, 0.06);
      for (const e of [ear, pink]) e.lookAt(e.position.clone().add(new T.Vector3(1, 0.3, z * 0.45)));   // ears face forward
      pink.translateZ(0.07);
      put(0.12, 0x151110, [1, 1.12, 0.7], new T.Vector3(0.8, 0.16, z * 0.5), -0.01).lookAt(new T.Vector3(4, 0.6, z * 2));   // eyes
      put(0.17, 0xf09aa6, [1, 0.8, 0.25], new T.Vector3(0.58, -0.16, z * 0.78), -0.03).lookAt(new T.Vector3(3, -0.9, z * 3)); // cheeks
    }
    put(0.14, 0x151110, [1, 0.92, 1], new T.Vector3(1, -0.3, 0), 0.06);                       // nose
    for (const [x, z] of [[0.55, 0.55], [0.55, -0.55], [-0.5, 0.6], [-0.5, -0.6]]) put(0.24, 0xeadbc2, [1.2, 0.6, 1], new T.Vector3(x, -0.85, z), -0.1);   // feet
  }
  return g;
}
function pose(obj, F, L, U, yaw0) {
  const c = Math.cos(-yaw0), s = Math.sin(-yaw0), rz = v => [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
  const V3 = v => new R3.T.Vector3(v[0], v[2], -v[1]);
  const f = V3(rz(F)), u = V3(rz(U)), r = V3(rz(L)).negate();
  obj.quaternion.setFromRotationMatrix(new R3.T.Matrix4().makeBasis(f, u, r));
}
function attach3D(box) {
  box.appendChild(R3.renderer.domElement);
  const w = box.clientWidth, h = box.clientHeight;
  R3.renderer.setSize(w, h, false); Object.assign(R3.renderer.domElement.style, {width: "100%", height: "100%", display: "block"});
  R3.cam.aspect = w / h; const k = Math.max(1, 1.3 / R3.cam.aspect);   // tall screens: step back so he fits the width
  R3.cam.position.set(4.8 * k, 2.0 * k, 5.0 * k); R3.cam.lookAt(0.1, 0.05, 0); R3.cam.updateProjectionMatrix();
}
const yawRef = () => MO.src === "hog" ? MO.yaw0 : 0;

/* ---------- touch and keys stand in for the hedgehog ---------- */
function touchSim(cv, mode) {
  let down = false, x0 = 0, y0 = 0, t0 = 0, lx = 0, ly = 0, travel = 0;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  cv.onpointerdown = e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    const [x, y, w, h] = pos(e); down = true; x0 = lx = x; y0 = ly = y; t0 = performance.now(); travel = 0;
    if (live()) { if (mode === "aim" || mode === "turn") MO.yaw0 = MO.yaw; return; }   // a tap re-centres the real hedgehog
    if (mode === "aim") { MO.aimX = clamp((x / w - 0.5) * 2.3, -1.2, 1.2); MO.aimY = clamp((0.56 - y / h) * 2.6, -1.2, 1.2); }
  };
  cv.onpointermove = e => {
    if (!down) return;
    const [x, y, w, h] = pos(e); travel += Math.hypot(x - lx, y - ly);
    if (!live()) {
      if (mode === "steer") setEuler(clamp((x - x0) / 70, -1, 1) * 0.7, 0, 0);
      else if (mode === "joy") setEuler(clamp((x - x0) / 60, -1, 1) * 0.6, clamp((y - y0) / 60, -1, 1) * 0.6, 0);
      else if (mode === "turn") setEuler(MO.roll + (x - lx) * 0.012, clamp(MO.pitch - (y - ly) * 0.012, -1.55, 1.55), 0);
      else if (mode === "aim") { MO.aimX = clamp((x / w - 0.5) * 2.3, -1.2, 1.2); MO.aimY = clamp((0.56 - y / h) * 2.6, -1.2, 1.2); }
    }
    lx = x; ly = y;
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!down) return; down = false;
    if (live()) return;
    const dt = performance.now() - t0;
    if (mode === "steer" || mode === "joy") setEuler(0, 0, 0);
    if (mode === "steer" && ((y0 - ly > 40 && dt < 400) || (travel < 12 && dt < 260))) emit("lift");
  };
}
function keySim(mode) {
  const held = {};
  const upd = () => {
    if (live()) return;
    const x = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), y = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0);
    if (mode === "steer") setEuler(x * 0.6, 0, 0);
    else if (mode === "joy") setEuler(x * 0.5, y * 0.5, 0);
    else if (mode === "turn") setEuler(MO.roll + x * 0.25, clamp(MO.pitch - y * 0.25, -1.55, 1.55), 0);
    else if (mode === "aim") { MO.aimX = x * 0.9; MO.aimY = -y * 0.8; }
  };
  SP.G.key = e => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    if (held[e.key]) return; held[e.key] = true;
    if (e.key === " " || (mode === "steer" && e.key === "ArrowUp")) emit("lift");
    upd();
  };
  SP.G.keyup = e => { held[e.key] = false; upd(); };
}
function fit(cv) { return SP.fitCanvas(cv); }
const how = (hog, touch) => MO.here() ? hog : touch;
function stopMotion() { MO.h = {}; MO.profile = ""; MO.reflex = undefined; want(false); if (!live()) setEuler(0, 0, 0); }
/* v0.5.4 art pass: one look for every game's words. chip = a small dark pill for the status line (time, score, hole …);
   hint = the how-to line at the bottom, wrapped onto up to three lines in a soft dark pill instead of running off the screen. */
function chip(c, txt, x, y, al = "left", size = 14) {
  if (!txt) return; c.font = `600 ${size}px Fredoka, Nunito, sans-serif`; const tw = c.measureText(txt).width, ph = size + 12, pw = tw + 22;
  const x0 = al === "left" ? x - 6 : al === "right" ? x - pw + 6 : x - pw / 2;
  c.fillStyle = "rgba(29,23,18,.55)"; c.beginPath(); c.roundRect(x0, y - size - 3, pw, ph, ph / 2); c.fill();
  c.fillStyle = "#fffdf6"; c.textAlign = "left"; c.fillText(txt, x0 + 11, y + 1);
}
/* a side-view Spencer for the canvas games (same shape as the nightlight preview): feet at 0,0, facing right, ~100 wide at k = 1 */
function hogSide(c, x, y, k, dir = 1) {
  c.save(); c.translate(x, y); c.scale(k * dir, k);
  c.fillStyle = "#00000033"; c.beginPath(); c.ellipse(4, 2, 56, 6, 0, 0, TAU); c.fill();
  c.fillStyle = "#2c1f16"; for (const fx of [-26, 18]) { c.beginPath(); c.ellipse(fx, -2, 9, 5, 0, 0, TAU); c.fill(); }
  c.beginPath(); for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.02 + i / 22 * 0.86), r = i % 2 ? 50 : 41; c.lineTo(-6 + Math.cos(a) * r * 1.12, -6 + Math.sin(a) * r); } c.lineTo(30, -6); c.closePath();
  const q = c.createLinearGradient(0, -56, 0, 0); q.addColorStop(0, "#6b4c34"); q.addColorStop(1, "#3e2b1e"); c.fillStyle = q; c.fill();
  c.strokeStyle = "#8a6a4a66"; c.lineWidth = 1.4; for (let i = 1; i < 22; i += 2) { const a = Math.PI * (1.02 + i / 22 * 0.86); c.beginPath(); c.moveTo(-6 + Math.cos(a) * 18, -6 + Math.sin(a) * 16); c.lineTo(-6 + Math.cos(a) * 44, -6 + Math.sin(a) * 40); c.stroke(); }
  c.fillStyle = "#c9ad86"; c.beginPath(); c.ellipse(-2, -9, 40, 9, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(14, -40); c.quadraticCurveTo(40, -46, 52, -26); c.quadraticCurveTo(60, -21, 68, -17); c.quadraticCurveTo(72, -12, 66, -9); c.quadraticCurveTo(44, -4, 22, -8); c.quadraticCurveTo(8, -22, 14, -40); c.closePath();
  const f = c.createLinearGradient(14, -44, 60, -6); f.addColorStop(0, "#d9bf98"); f.addColorStop(1, "#b89a72"); c.fillStyle = f; c.fill();
  c.fillStyle = "#c9ad86"; c.beginPath(); c.arc(22, -40, 6.5, 0, TAU); c.fill(); c.fillStyle = "#9a7a5a"; c.beginPath(); c.arc(22, -40, 3.2, 0, TAU); c.fill();
  c.fillStyle = "#ff8fa855"; c.beginPath(); c.ellipse(44, -18, 6, 4, 0, 0, TAU); c.fill();
  c.fillStyle = "#1d1712"; c.beginPath(); c.ellipse(40, -29, 3, 3.6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(68, -13, 4.2, 0, TAU); c.fill();
  c.fillStyle = "#ffffffaa"; c.beginPath(); c.arc(41, -30.5, 1, 0, TAU); c.fill(); c.beginPath(); c.arc(66.8, -14.5, 1.3, 0, TAU); c.fill();
  c.restore();
}
function hint(c, txt, w, y, size = 13) {
  if (!txt) return; c.font = `600 ${size}px Fredoka, Nunito, sans-serif`;
  const max = w - 44, lines = []; let cur = "";
  for (const word of txt.split(" ")) { const t = cur ? cur + " " + word : word; if (c.measureText(t).width > max && cur) { lines.push(cur); cur = word; } else cur = t; }
  if (cur) lines.push(cur); lines.splice(3);
  const lh = size + 5, bw = Math.min(w - 20, Math.max(...lines.map(l => c.measureText(l).width)) + 28), bh = lines.length * lh + 12, by = y + 8 - bh;
  c.fillStyle = "rgba(29,23,18,.6)"; c.beginPath(); c.roundRect(w / 2 - bw / 2, by, bw, bh, 14); c.fill();
  c.fillStyle = "#fffdf6"; c.textAlign = "center"; lines.forEach((l, i) => c.fillText(l, w / 2, by + 6 + size + i * lh));
}
const hud = (c, txt, x, y, al = "left", size = 16, col = "#fffdf6") => { c.font = `600 ${size}px Fredoka, Nunito, sans-serif`; c.textAlign = al; c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "#0007"; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); };

/* ---------- link sheet: connect + calibrate ---------- */
let linkOpen = false;
function refreshLink() { if (linkOpen && $("#lk-btns")) linkButtons(); }
function linkSay(t) { const m = $("#lk-msg"); if (m) m.textContent = t; MO.status = t; }
function linkButtons() {
  const b = $("#lk-btns");
  b.innerHTML = MO.src === "hog" ? `<button id="lk-cal">Calibrate</button><button id="lk-ctr">Face forward</button><button id="lk-off">Disconnect</button>` : `<button id="lk-on" style="background:var(--red);color:#fff">Connect</button>`;
  const on = id => $(id) || {};
  on("#lk-on").onclick = () => connect(linkSay);
  on("#lk-off").onclick = () => { disconnect(); linkSay("Disconnected. The games use touch now."); };
  on("#lk-ctr").onclick = () => { MO.yaw0 = MO.yaw; linkSay("Facing forward."); };
  on("#lk-cal").onclick = calibrate;
}
function calibrate() {
  const b = $("#lk-btns");
  if (!live()) return linkSay("No motion data yet. Press his nose to wake him and keep this open.");
  const avg = arr => arr.slice(-60).reduce((s, v) => [s[0] + v[0] / 60, s[1] + v[1] / 60, s[2] + v[2] / 60], [0, 0, 0]);
  linkSay("Step 1 of 2: put him on the table, standing normally, and don't touch him.");
  b.innerHTML = `<button id="lk-s1" style="background:var(--red);color:#fff">He's on the table</button>`;
  $("#lk-s1").onclick = () => setTimeout(() => {
    LK.bias = avg(MO.rawG); const up = nrm(avg(MO.rawA));
    linkSay("Step 2 of 2: tip his nose up (about halfway to straight up) and hold him still.");
    b.innerHTML = `<button id="lk-s2" style="background:var(--red);color:#fff">Nose is up</button>`;
    $("#lk-s2").onclick = () => setTimeout(() => {
      const a = nrm(avg(MO.rawA)); let f = [a[0] - up[0] * dot(a, up), a[1] - up[1] * dot(a, up), a[2] - up[2] * dot(a, up)];
      if (Math.hypot(...f) < 0.25) { linkSay("He didn't tip far enough. Try again."); return linkButtons(); }
      f = nrm(f); LK.mount = {f, l: cross(up, f), u: up}; saveLK(); MO.init = false;
      setTimeout(() => { MO.yaw0 = MO.yaw; }, 300);
      linkSay("Calibrated! Spencer on the screen now copies the real one."); SP.SND.level(); linkButtons();
    }, 500);
  }, 600);
}
function linkSheet() {
  // v0.5.3: "link" = just watching the motion (firmware 0.5.3 keeps the nose a normal boop button then). Before, the link view
  // put the hedgehog in game mode: nose presses were swallowed as game buttons, so right after waking it never blushed.
  linkOpen = true; if (!SP.G || !SP.G.on) MO.profile = "link"; want(true);
  SP.openSheet(SP.head("Hedgehog link", "Move the real hedgehog and the motion games follow him.") + `
  <div id="lk-3d" style="height:230px;border-radius:20px;background:linear-gradient(#cfe8d2,#eef2d6);position:relative;overflow:hidden"><small id="lk-live" style="position:absolute;left:12px;top:10px;color:#3a2e1c;z-index:1"></small></div>
  <p id="lk-msg" style="margin-top:10px">${SP.esc(MO.status || (MO.here() ? "Connected." : MO.src === "hog" ? "The app is online, but the hedgehog is off or asleep. Until he wakes up, the games use touch." : "Not connected: the games use touch. Drag the 3D Spencer to turn him."))}</p>
  <div class="row" id="lk-btns"></div>
  <h3>Relay settings</h3>
  <p style="font-size:14px">The same relay the hedgehogs use (EMQX). Saved only in this browser, never in the page. Easiest: scan the setup QR code once.</p>
  <label for="lk-host">Relay address</label><input id="lk-host" type="text" autocomplete="off" placeholder="xxxx.ala.eu-central-1.emqxsl.com" value="${SP.esc(LK.host)}">
  <label for="lk-user">User</label><input id="lk-user" type="text" autocomplete="off" value="${SP.esc(LK.user)}">
  <label for="lk-pass">Password</label><input id="lk-pass" type="password" autocomplete="off" value="${SP.esc(LK.pass)}">
  <label for="lk-pair">Pair code</label><input id="lk-pair" type="text" autocomplete="off" value="${SP.esc(LK.pair)}">
  <label>Which hedgehog</label><div class="row"><button data-dev="hers">${SP.esc(((window.SPENCER_PACK || {}).her || "Her") + "'s")}</button><button data-dev="his">${SP.esc(((window.SPENCER_PACK || {}).him || "His") + "'s")}</button></div>`);
  for (const k of ["host", "user", "pass", "pair"]) $("#lk-" + k).onchange = e => { LK[k] = e.target.value.trim(); if (k === "user" && NET.myHog) LK.dev = NET.myHog; saveLK(); devs(); };
  const devs = () => document.querySelectorAll("[data-dev]").forEach(b => { b.style.boxShadow = b.dataset.dev === LK.dev ? "inset 0 0 0 2px var(--red)" : ""; b.onclick = () => { LK.dev = b.dataset.dev; saveLK(); devs(); }; });
  devs(); linkButtons();
  const box = $("#lk-3d");
  // v0.5.4: stop watching when the sheet closes, also when the 3D view never loaded (offline): before, only the 3D loop did
  // this, so without three.js the pings ran on and the hedgehog stayed in game mode (nose = no blush)
  const bye = setInterval(() => { if (!box.isConnected || !SP.sheet.classList.contains("on")) { clearInterval(bye); linkOpen = false; if (MO.profile === "link") MO.profile = ""; want(false); } }, 400);
  three().then(() => {
    if (!box.isConnected) return;
    attach3D(box); R3.ghost.visible = false;
    touchSim(R3.renderer.domElement, "turn");
    const loop = () => {
      if (!box.isConnected || !SP.sheet.classList.contains("on")) return;   // the watcher above does the cleanup
      pose(R3.hog, MO.F, MO.L, MO.U, yawRef()); R3.renderer.render(R3.scene, R3.cam);
      const lv = $("#lk-live"); if (lv) lv.textContent = live() ? `live · ${Math.round(MO.roll * 57)}° lean · ${Math.round(MO.pitch * 57)}° nose` : MO.src === "hog" ? "waiting for data…" : "touch: drag to turn";
      requestAnimationFrame(loop);
    };
    loop();
  }).catch(() => { box.textContent = "The 3D view needs an internet connection."; });
}
EXT.link = {open: linkSheet};

/* ===================== 1. Ride to Sofia ===================== */
const CITIES = [[0, "Enschede"], [370, "Frankfurt"], [595, "Nuremberg"], [815, "Passau"], [1045, "Vienna"], [1290, "Budapest"], [1670, "Belgrade"], [1910, "Niš"], [2070, "Sofia"]];
const TRIP = 2070;
const passed = km => { const r = km % TRIP; let i = 0; for (let k = 1; k < CITIES.length; k++) if (CITIES[k][0] <= r) i = k; return Math.floor(km / TRIP) * (CITIES.length - 1) + i; };
function journey() { const km = (SP.S.rideKm || 0) % TRIP; let i = 0; while (i < CITIES.length - 1 && CITIES[i + 1][0] <= km) i++; return {km, next: CITIES[Math.min(i + 1, CITIES.length - 1)], prev: CITIES[i]}; }
function hat(c, x, y, s, id) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (id === "toadstool") { c.fillStyle = "#d23a2c"; c.beginPath(); c.ellipse(0, 0, 22, 14, 0, Math.PI, 0); c.fill(); c.fillStyle = "#fff"; for (const [a, b, r] of [[-9, -6, 3], [4, -9, 3.5], [12, -3, 2.5]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); } }
  else if (id === "beanie") { c.fillStyle = "#3f6fb5"; c.beginPath(); c.ellipse(0, 0, 20, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = "#f1ecdd"; c.beginPath(); c.arc(0, -17, 6, 0, TAU); c.fill(); }
  else if (id === "party") { c.fillStyle = "#f2b632"; c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -32); c.lineTo(12, 0); c.fill(); c.fillStyle = "#e0475f"; c.beginPath(); c.arc(0, -33, 5, 0, TAU); c.fill(); }
  else if (id === "crown") { c.fillStyle = "#f2c94c"; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-18, -18); c.lineTo(-7, -9); c.lineTo(0, -22); c.lineTo(7, -9); c.lineTo(18, -18); c.lineTo(16, 0); c.fill(); }
  else if (id === "cowboy") { c.fillStyle = "#7a5230"; c.beginPath(); c.ellipse(0, -2, 30, 7, 0, 0, TAU); c.fill(); c.fillStyle = "#8c6038"; c.beginPath(); c.moveTo(-15, -3); c.quadraticCurveTo(-17, -24, -6, -26); c.quadraticCurveTo(0, -20, 6, -26); c.quadraticCurveTo(17, -24, 15, -3); c.fill(); c.fillStyle = "#3b2a1c"; c.fillRect(-15, -9, 30, 5); c.strokeStyle = "#2a1c10"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, -2, 30, 7, 0, 0, TAU); c.stroke(); }
  else if (id === "beret") { c.fillStyle = "#6a34bf"; c.beginPath(); c.ellipse(0, -2, 22, 6, -0.12, 0, TAU); c.fill(); c.fillStyle = "#8e52e0"; c.beginPath(); c.ellipse(2, -7, 19, 8, -0.12, 0, TAU); c.fill(); c.fillStyle = "#5a2aa0"; c.beginPath(); c.arc(4, -15, 2.5, 0, TAU); c.fill(); }
  else if (id === "witch") { c.fillStyle = "#43237d"; c.beginPath(); c.ellipse(0, -2, 28, 6, 0, 0, TAU); c.fill(); c.fillStyle = "#5f35a8"; c.beginPath(); c.moveTo(-14, -3); c.quadraticCurveTo(-4, -24, 8, -44); c.quadraticCurveTo(4, -26, 15, -3); c.fill(); c.fillStyle = "#f2c94c"; c.fillRect(-13, -8, 27, 4); c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(1, -20, 2.2, 0, TAU); c.fill(); }
  else if (id === "phones") { c.strokeStyle = "#3a2f45"; c.lineWidth = 4; c.beginPath(); c.arc(0, 2, 22, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.fillStyle = "#9b5de5"; for (const sx of [-21, 21]) { c.beginPath(); c.ellipse(sx, 4, 6, 8, 0, 0, TAU); c.fill(); } }
  else if (id === "tiara") { c.fillStyle = "#e4e4f0"; c.beginPath(); c.moveTo(-15, 0); c.lineTo(-13, -9); c.lineTo(-6, -3); c.lineTo(0, -14); c.lineTo(6, -3); c.lineTo(13, -9); c.lineTo(15, 0); c.fill(); c.fillStyle = "#9b5de5"; c.beginPath(); c.arc(0, -6, 3, 0, TAU); c.fill(); }
  else if (id === "gradcap") { c.fillStyle = "#2b2418"; c.fillRect(-13, -8, 26, 9); c.fillStyle = "#3a3330"; c.beginPath(); c.moveTo(-26, -9); c.lineTo(0, -18); c.lineTo(26, -9); c.lineTo(0, 0); c.fill(); c.strokeStyle = "#f2c94c"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -9); c.lineTo(20, -5); c.lineTo(21, 9); c.stroke(); }
  else if (id === "flowers") { ["#f2b632", "#ff9fb0", "#fffaf0", "#ff9fb0", "#f2b632"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(-20 + i * 10, -2 - Math.sin(i / 4 * Math.PI) * 5, 5, 0, TAU); c.fill(); }); }
  c.restore();
}
function drawRider(c, x, y, s, lean, ph, look, jy) {
  // v0.5.2: a golden palomino with a cream mane, a turquoise western blanket and a dark saddle, so the brown hedgehog
  // on top reads as a rider (owner: "they look like one odd entity"); Spencer gets an outline, a cowboy hat and a bandana
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "#0003"; c.beginPath(); c.ellipse(0, 0, Math.max(26, 70 - jy * 24), Math.max(5, 12 - jy * 4), 0, 0, TAU); c.fill();
  const air = jy > 0.05, bob = air ? 0 : Math.abs(Math.sin(ph)) * -6;
  c.translate(0, -jy * 62 + bob); c.rotate(lean * 0.45 + (air ? 0 : Math.sin(ph) * 0.025));
  legs(c, ph, jy, true);                                                                            // front legs, far away under the belly
  c.fillStyle = "#c48a42"; c.beginPath(); c.ellipse(0, -150, 22, 30, 0, 0, TAU); c.fill();       // neck
  c.beginPath(); c.ellipse(0, -186, 17, 19, 0, 0, TAU); c.fill();                                  // head (from behind)
  c.beginPath(); c.moveTo(-14, -196); c.lineTo(-9, -216); c.lineTo(-3, -199); c.moveTo(14, -196); c.lineTo(9, -216); c.lineTo(3, -199); c.fill();
  c.strokeStyle = "#f1e0b8"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -202); c.lineTo(0, -128); c.stroke();   // cream mane
  legs(c, ph, jy, false);                                                                           // hind legs
  c.fillStyle = "#d9a352"; c.beginPath(); c.ellipse(0, -92, 64, 46, 0, 0, TAU); c.fill();         // rump
  c.fillStyle = "#c48a42"; c.beginPath(); c.ellipse(-36, -78, 24, 34, 0.18, 0, TAU); c.ellipse(36, -78, 24, 34, -0.18, 0, TAU); c.fill();   // haunches
  c.fillStyle = "#ebc382"; c.beginPath(); c.ellipse(-18, -108, 22, 12, -0.3, 0, TAU); c.fill();
  c.strokeStyle = "#f1e0b8"; c.lineWidth = 13; c.beginPath(); c.moveTo(0, -104); c.quadraticCurveTo(Math.sin(ph * 0.5) * 26, -66, Math.sin(ph * 0.5 + 1) * 16, -30); c.stroke();   // cream tail
  c.strokeStyle = "#e2cc9a"; c.lineWidth = 4; c.beginPath(); c.moveTo(-3, -100); c.quadraticCurveTo(Math.sin(ph * 0.5) * 22, -66, Math.sin(ph * 0.5 + 1) * 13, -34); c.stroke();
  // western saddle blanket (turquoise, a red / cream zigzag) and a dark leather saddle with a horn
  c.fillStyle = "#2f7d82"; c.beginPath(); c.roundRect(-50, -138, 100, 30, 9); c.fill();
  c.fillStyle = "#c63a2c"; c.fillRect(-50, -127, 100, 8);
  c.strokeStyle = "#f3e6cf"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(-50 + i * 10, -123 + (i % 2 ? -3 : 3)); c.stroke();
  c.fillStyle = "#4a2c1a"; c.beginPath(); c.ellipse(0, -134, 34, 13, 0, 0, TAU); c.fill();
  c.fillStyle = "#6b4027"; c.beginPath(); c.ellipse(0, -137, 26, 8, 0, 0, TAU); c.fill();
  c.strokeStyle = "#2a1a10"; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -126); c.lineTo(-32, -104); c.moveTo(30, -126); c.lineTo(32, -104); c.stroke();   // stirrup straps
  // Spencer from behind
  c.strokeStyle = "#3b2a1c"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-26, -138); c.lineTo(-10, -186); c.moveTo(26, -138); c.lineTo(10, -186); c.stroke();   // reins
  c.save(); c.translate(0, -128); c.scale(1.3, 1.3); c.translate(0, 128);   // Spencer a bit bigger than life
  c.fillStyle = "#0004"; c.beginPath(); c.ellipse(0, -130, 34, 8, 0, 0, TAU); c.fill();                                          // his shadow on the saddle
  c.fillStyle = "#e6c9a0"; c.strokeStyle = "#2a1c10"; c.lineWidth = 2; c.beginPath(); c.ellipse(-30, -136, 9, 7, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(30, -136, 9, 7, 0, 0, TAU); c.fill(); c.stroke();   // paws
  if (look > 0.08) { c.fillStyle = "#e6c9a0"; c.beginPath(); c.ellipse(0, -170 - look * 22, 9, 11 + look * 6, 0, 0, TAU); c.fill(); c.fillStyle = "#1d1712"; c.beginPath(); c.arc(0, -180 - look * 30, 4, 0, TAU); c.fill(); }
  c.beginPath();
  for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI, r = i % 2 ? 44 : 34; c.lineTo(Math.cos(a) * r, -134 + Math.sin(a) * r * 1.05); }
  c.closePath(); c.fillStyle = "#4e3320"; c.fill(); c.strokeStyle = "#1d140c"; c.lineWidth = 3; c.lineJoin = "round"; c.stroke();   // quills, outlined
  c.strokeStyle = "#8a6440"; c.lineWidth = 1.4; for (let i = 1; i < 18; i += 2) { const a = Math.PI + i / 18 * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 22, -134 + Math.sin(a) * 23); c.lineTo(Math.cos(a) * 40, -134 + Math.sin(a) * 42); c.stroke(); }
  c.fillStyle = "#7b5536"; c.beginPath(); c.ellipse(0, -140, 26, 22, 0, Math.PI, 0); c.fill();
  c.fillStyle = "#e6c9a0"; c.strokeStyle = "#2a1c10"; c.lineWidth = 1.6; c.beginPath(); c.arc(-20, -170, 7, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(20, -170, 7, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = "#f3a7a7"; c.beginPath(); c.arc(-20, -170, 3.5, 0, TAU); c.arc(20, -170, 3.5, 0, TAU); c.fill();
  const neck = SP.S.wear.neck;
  if (neck === "scarf" || neck === "bandana" || !neck) {   // the scarf, or in the ride a bandana knotted at the back (v0.5.4: purple one too)
    c.fillStyle = neck === "bandana" ? "#7b3fd0" : "#c63a2c"; c.fillRect(-26, -140, 52, 8);
    c.beginPath(); c.moveTo(-6, -134); c.lineTo(6, -134); c.lineTo(Math.sin(ph * 1.3) * 4, -118 + Math.sin(ph) * 3); c.fill();
    c.fillStyle = "#f3e6cf"; for (const xx of [-18, -6, 8, 20]) { c.beginPath(); c.arc(xx, -136, 1.4, 0, TAU); c.fill(); }
  }
  hat(c, 0, -170, 1, SP.S.wear.hat || "cowboy");
  c.restore();
  c.restore();
}
/* one jointed horse leg seen from behind: thigh → hock → cannon → fetlock → hoof. t = 0..1 lift (0 = planted) */
function leg(c, x, side, top, len, w, lift, tuck, col, hoof) {
  const hockY = top + len * (0.48 - lift * 0.16), footY = top + len * (1 - lift * 0.55 - tuck * 0.25);
  const hockX = x + side * (3 + lift * 4), footX = x + side * (1 - lift * 3);
  c.fillStyle = col; c.beginPath();
  c.moveTo(x - w * 0.62, top); c.quadraticCurveTo(x - w * 0.75, (top + hockY) / 2, hockX - w * 0.42, hockY);   // thigh/gaskin, outer edge
  c.quadraticCurveTo(footX - w * 0.30, (hockY + footY) / 2, footX - w * 0.28, footY - 4);                      // cannon
  c.lineTo(footX + w * 0.28, footY - 4);
  c.quadraticCurveTo(footX + w * 0.30, (hockY + footY) / 2, hockX + w * 0.40, hockY);
  c.quadraticCurveTo(x + w * 0.75, (top + hockY) / 2, x + w * 0.62, top); c.closePath(); c.fill();
  c.fillStyle = "#00000022"; c.beginPath(); c.ellipse(hockX, hockY, w * 0.42, w * 0.32, 0, 0, TAU); c.fill();        // hock joint
  c.fillStyle = hoof; c.beginPath();
  if (lift > 0.35) c.ellipse(footX, footY, w * 0.34, w * 0.24 + lift * 2, 0, 0, TAU);                          // tucked: sole shows
  else { c.moveTo(footX - w * 0.36, footY + 3); c.lineTo(footX - w * 0.30, footY - 6); c.lineTo(footX + w * 0.30, footY - 6); c.lineTo(footX + w * 0.36, footY + 3); c.closePath(); }
  c.fill();
  c.fillStyle = "#f6f1e455"; c.beginPath(); c.ellipse(footX, footY - 8, w * 0.3, 3, 0, 0, TAU); c.fill();           // a little white sock line
}
function legs(c, ph, jy, front) {
  const air = jy > 0.05;
  // rotary gallop: the two legs of a pair land a beat apart; lift follows a smooth bump, not a sine square
  const cyc = a => { const u = ((a / TAU) % 1 + 1) % 1; return u < 0.45 ? Math.pow(Math.sin(u / 0.45 * Math.PI), 1.3) : 0; };
  const offs = front ? [0.5, 0.75] : [0, 0.22];
  for (const [i, side] of [[0, -1], [1, 1]]) {
    const lift = air ? 0.85 : cyc(ph + offs[i] * TAU), tuck = air ? 0.6 : lift * 0.5;
    if (front) leg(c, side * 15, side, -66, 56, 13, lift, tuck, "#a8743a", "#2a2018");
    else leg(c, side * 34, side, -74, 74, 22, lift, tuck, "#b98042", "#2b2418");
  }
}
function sprite(c, k, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (k === "fence") { c.fillStyle = "#7a4e2c"; for (const px of [-1.05, -0.35, 0.35, 1.05]) c.fillRect(px - 0.05, -0.42, 0.1, 0.42); c.fillStyle = "#b07a45"; c.fillRect(-1.15, -0.37, 2.3, 0.08); c.fillRect(-1.15, -0.2, 2.3, 0.08); c.fillStyle = "#00000022"; c.fillRect(-1.15, -0.02, 2.3, 0.04); }
  else if (k === "hay") { c.fillStyle = "#e2b84f"; c.beginPath(); c.roundRect ? c.roundRect(-0.3, -0.38, 0.6, 0.38, 0.08) : c.rect(-0.3, -0.38, 0.6, 0.38); c.fill(); c.strokeStyle = "#b8902f"; c.lineWidth = 0.03; for (const yy of [-0.28, -0.16, -0.06]) { c.beginPath(); c.moveTo(-0.28, yy); c.lineTo(0.28, yy); c.stroke(); } }
  else if (k === "apple") { c.fillStyle = "#d23a2c"; c.beginPath(); c.arc(0, -0.22 + Math.sin(t * 5) * 0.03, 0.09, 0, TAU); c.fill(); c.fillStyle = "#5f7a2c"; c.fillRect(-0.01, -0.34, 0.02, 0.05); }
  else if (k === "shoe") { c.strokeStyle = "#f2c94c"; c.lineWidth = 0.05; c.beginPath(); c.arc(0, -0.26 + Math.sin(t * 4) * 0.03, 0.09, 0.15 * Math.PI, 0.85 * Math.PI, true); c.stroke(); }
  else if (k === "mud") { c.fillStyle = "#6b5a46"; c.beginPath(); c.ellipse(0, -0.02, 0.32, 0.07, 0, 0, TAU); c.fill(); c.fillStyle = "#8aa0b0"; c.beginPath(); c.ellipse(-0.06, -0.03, 0.12, 0.025, 0, 0, TAU); c.fill(); }
  else if (k === "tree") { c.fillStyle = "#6b4a2e"; c.fillRect(-0.06, -0.6, 0.12, 0.6); c.fillStyle = "#4f6b27"; c.beginPath(); c.arc(0, -0.85, 0.36, 0, TAU); c.arc(-0.22, -0.7, 0.24, 0, TAU); c.arc(0.22, -0.7, 0.24, 0, TAU); c.fill(); }
  else if (k === "shroom") { c.fillStyle = "#f6f1e4"; c.fillRect(-0.04, -0.2, 0.08, 0.2); c.fillStyle = "#d23a2c"; c.beginPath(); c.ellipse(0, -0.2, 0.16, 0.1, 0, Math.PI, 0); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-0.06, -0.25, 0.02, 0, TAU); c.arc(0.05, -0.27, 0.025, 0, TAU); c.fill(); }
  else if (k === "bush") { c.fillStyle = "#5c7d2e"; c.beginPath(); c.arc(-0.12, -0.12, 0.16, 0, TAU); c.arc(0.12, -0.14, 0.18, 0, TAU); c.arc(0, -0.24, 0.16, 0, TAU); c.fill(); }
  c.restore();
}
/* ===================== v0.5.2: the ride becomes a western (owner: "a western ride, decorations on the side, easter eggs") =====================
   An original frontier look (no game's names, logos or characters): golden-hour desert, red buttes, saguaros, telegraph poles,
   tumbleweeds, false-front towns at every city on the way to Sofia, a steam train on the horizon. At night (Sofia's clock):
   moon, stars, campfires. Easter eggs are counted in SP.S.eggs. */
const WEST = {
  day: {sky: ["#f2b46a", "#fbe2b0"], sun: "#fff1c4", far: "#c9785a", mid: "#b45a35", ground: ["#d8ad6c", "#cfa262"], road: ["#b8774a", "#ad6d42"], edge: ["#a0603a", "#985a36"], rut: "#8f5432"},
  night: {sky: ["#141b3a", "#3a3a66"], sun: "#f5efd2", far: "#3b3557", mid: "#2c2846", ground: ["#5b4c4a", "#544545"], road: ["#6e5148", "#664a42"], edge: ["#5a4038", "#553c35"], rut: "#4a352f"},
};
const westPal = () => { const W = window.SPENCER_CLOCK; const h = W && W.sofiaHour ? W.sofiaHour(new Date()) : 12; return h < 5.5 || h >= 20.5 ? "night" : "day"; };
const EGGS = {poster: "the WANTED poster", train: "the steam train", ufo: "the light over the butte", squatch: "something big in the hills", coyote: "the coyote's song", skull: "the cow skull's wink"};
function egg(k) {
  const S = SP.S; S.eggs = S.eggs || {};
  if (S.eggs[k]) return; S.eggs[k] = Date.now(); SP.save && SP.save();
  SP.toast(`🤠 Easter egg: ${EGGS[k]} (${Object.keys(S.eggs).length} of ${Object.keys(EGGS).length})`); SP.SND.coin();
}
function westSky(c, w, HZ, bend, t, km, pal, st) {
  const P = WEST[pal];
  const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, HZ + 2);
  if (pal === "night") { c.fillStyle = "#fff8dc"; for (let i = 0; i < 46; i++) { const x = (i * 97.3 + 13) % w, y = (i * 53.7) % (HZ * 0.85); c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i)); c.fillRect(x, y, 1.6, 1.6); } c.globalAlpha = 1; }
  // the sun / moon, low and big
  const sx = ((w * 0.74 - bend * 14) % (w + 80) + w + 80) % (w + 80) - 40;
  c.fillStyle = P.sun + "55"; c.beginPath(); c.arc(sx, HZ * 0.62, 46, 0, TAU); c.fill();
  c.fillStyle = P.sun; c.beginPath(); c.arc(sx, HZ * 0.62, 30, 0, TAU); c.fill();
  if (pal === "night") { c.fillStyle = P.sky[0]; c.beginPath(); c.arc(sx + 11, HZ * 0.62 - 6, 26, 0, TAU); c.fill(); }
  // far buttes and mesas (parallax), then a nearer ridge
  const butte = (off, base, hh, col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, HZ);
    for (let x = 0; x <= w; x += 6) { const q = (x + bend * k + off) / 90, m = Math.sin(q) + 0.6 * Math.sin(q * 2.3 + 1), flat = m > 0.55 ? 0.55 + (m - 0.55) * 0.15 : m; c.lineTo(x, HZ - base - Math.max(0, flat) * hh); }
    c.lineTo(w, HZ); c.fill(); };
  butte(0, 6, 46, P.far, 22); butte(140, 2, 26, P.mid, 46);
  // easter eggs on the horizon
  if (st.train) {   // a steam train crossing far away, with a puff trail
    const x = st.train.x; c.fillStyle = pal === "night" ? "#1a1626" : "#4a2f22"; const y = HZ - 4;
    c.fillRect(x, y - 9, 22, 9); c.fillRect(x + 14, y - 15, 5, 6); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x, y - 6); c.lineTo(x, y); c.fill();
    for (let i = 1; i <= 5; i++) c.fillRect(x + 22 + i * 3 + (i - 1) * 16, y - 8, 16, 8);
    c.fillStyle = "#ffffffaa"; for (let i = 0; i < 6; i++) { c.globalAlpha = 0.6 - i * 0.09; c.beginPath(); c.arc(x + 16 + i * 9, y - 18 - i * 4, 4 + i * 1.6, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (pal === "night") { c.fillStyle = "#ffe08a"; for (let i = 1; i <= 5; i++) c.fillRect(x + 25 + i * 3 + (i - 1) * 16, y - 6, 10, 3); }
  }
  if (st.squatch) { const x = st.squatch.x, y = HZ - 2 - 26 * 0.55; c.fillStyle = P.mid; c.beginPath(); c.ellipse(x, y - 9, 4, 7, 0.15, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 1, y - 18, 3, 0, TAU); c.fill(); c.fillRect(x - 3, y - 3, 2, 6); c.fillRect(x + 1, y - 3, 2, 6); }
  if (st.ufo) { const x = st.ufo.x, y = HZ - 64 + Math.sin(t * 3) * 3; c.fillStyle = "#b7f5d0" + "55"; c.beginPath(); c.moveTo(x - 4, y + 3); c.lineTo(x + 4, y + 3); c.lineTo(x + 18, HZ - 30); c.lineTo(x - 18, HZ - 30); c.fill();
    c.fillStyle = "#cfd8e6"; c.beginPath(); c.ellipse(x, y, 14, 4, 0, 0, TAU); c.fill(); c.fillStyle = "#9fe8ff"; c.beginPath(); c.ellipse(x, y - 3, 6, 4, 0, Math.PI, 0); c.fill(); }
  if (st.coyote) { const x = st.coyote.x, y = HZ - 30; c.fillStyle = pal === "night" ? "#0d0b18" : "#3c2416"; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 6, y - 7); c.lineTo(x + 3, y - 8); c.lineTo(x + 6, y - 15); c.lineTo(x + 8, y - 14); c.lineTo(x + 8, y - 8); c.lineTo(x + 9, y); c.fill(); }
}
// the road, row by row from the bottom up; returns the centre-line rows for placing things on it
function westRoad(c, w, h, HZ, RW, z, px, curve, pal) {
  const P = WEST[pal], rows = []; let slope = 0, X = 0, prevD = 1;
  for (let y = h; y > HZ + 1; y -= 2) {
    const p = (y - HZ) / (h - HZ), d = 1 / p, wz = z + d * 6;
    slope += curve(wz) * 0.012 * (d - prevD); X += slope * (d - prevD); prevD = d;
    const cx = w / 2 + (X - px) * RW * p, rw = RW * p, alt = Math.floor(wz / 14) % 2;
    c.fillStyle = P.ground[alt]; c.fillRect(0, y - 2, w, 2);
    c.fillStyle = P.edge[alt]; c.fillRect(cx - rw * 1.12, y - 2, rw * 2.24, 2);
    c.fillStyle = P.road[alt]; c.fillRect(cx - rw, y - 2, rw * 2, 2);
    c.fillStyle = P.rut; c.fillRect(cx - rw * 0.42 - rw * 0.04, y - 2, rw * 0.08, 2); c.fillRect(cx + rw * 0.42 - rw * 0.04, y - 2, rw * 0.08, 2);   // wagon-wheel ruts
    rows.push([d, X]);
  }
  return rows;
}
// western things by the road (units: the road's half width). Old keys (fence, hay, apple, shoe, mud …) are in sprite()
const TX = (c, str, x, y, size, weight) => { c.save(); c.scale(0.01, 0.01); c.font = `${weight} ${size * 100}px Georgia, "Times New Roman", serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(str, x * 100, y * 100); c.restore(); };
function westSprite(c, k, x, y, s, t, o) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const night = o && o.night;
  if (k === "cactus") {   // a saguaro: tall, can't be jumped
    c.fillStyle = night ? "#2f4a33" : "#4f8a4a"; c.strokeStyle = night ? "#1f3324" : "#2f5e31"; c.lineWidth = 0.02;
    const arm = (sx, h0, h1) => { c.beginPath(); c.roundRect(sx * 0.07, -h0, sx * 0.16, 0.06, 0.03); c.fill(); c.beginPath(); c.roundRect(sx * 0.19 - 0.035, -h1, 0.07, h1 - h0 + 0.05, 0.035); c.fill(); };
    c.beginPath(); c.roundRect(-0.06, -0.95, 0.12, 0.95, 0.06); c.fill(); arm(1, 0.45, 0.72); arm(-1, 0.32, 0.58);
    c.fillStyle = "#ffffff22"; c.fillRect(-0.02, -0.9, 0.012, 0.85);
    if (o && o.flower) { c.fillStyle = "#f5a3c0"; c.beginPath(); c.arc(0, -0.96, 0.035, 0, TAU); c.fill(); }
  }
  else if (k === "rock") { c.fillStyle = night ? "#4a3d3f" : "#a4674a"; c.beginPath(); c.moveTo(-0.24, 0); c.lineTo(-0.18, -0.16); c.lineTo(-0.02, -0.22); c.lineTo(0.16, -0.14); c.lineTo(0.24, 0); c.fill(); c.fillStyle = "#0002"; c.beginPath(); c.moveTo(0.02, -0.2); c.lineTo(0.16, -0.14); c.lineTo(0.24, 0); c.lineTo(0.04, 0); c.fill(); }
  else if (k === "skull") { c.fillStyle = "#f2e8d2"; c.beginPath(); c.ellipse(0, -0.07, 0.09, 0.07, 0, 0, TAU); c.fill(); c.strokeStyle = "#f2e8d2"; c.lineWidth = 0.035; c.lineCap = "round";
    c.beginPath(); c.moveTo(-0.08, -0.1); c.quadraticCurveTo(-0.2, -0.14, -0.2, -0.24); c.moveTo(0.08, -0.1); c.quadraticCurveTo(0.2, -0.14, 0.2, -0.24); c.stroke();
    c.fillStyle = "#2b1d14"; c.beginPath(); c.arc(-0.035, -0.08, 0.018, 0, TAU); c.fill(); if (!(o && o.wink && Math.floor(t * 2) % 3 === 0)) { c.beginPath(); c.arc(0.035, -0.08, 0.018, 0, TAU); c.fill(); } else c.fillRect(0.02, -0.082, 0.03, 0.006); }
  else if (k === "barrel") { c.fillStyle = "#8a5a33"; c.beginPath(); c.roundRect(-0.13, -0.36, 0.26, 0.36, 0.05); c.fill(); c.fillStyle = "#3b2a1c"; c.fillRect(-0.135, -0.3, 0.27, 0.025); c.fillRect(-0.135, -0.08, 0.27, 0.025); }
  else if (k === "pole") {   // telegraph pole (the wires are drawn between neighbours by the caller)
    c.fillStyle = night ? "#2b2028" : "#6b4a33"; c.fillRect(-0.025, -1.45, 0.05, 1.45); c.fillRect(-0.18, -1.36, 0.36, 0.035); c.fillStyle = "#cfe2e8"; c.fillRect(-0.16, -1.39, 0.03, 0.03); c.fillRect(0.13, -1.39, 0.03, 0.03); }
  else if (k === "tumble") { const r = 0.16, a = t * 6 * (o && o.vx ? Math.sign(o.vx) : 1); c.translate(0, -r - Math.abs(Math.sin(t * 7)) * 0.08); c.rotate(a); c.strokeStyle = "#a07b45"; c.lineWidth = 0.022;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(0, 0, r, r * (0.3 + (i % 3) * 0.25), i * 0.7, 0, TAU); c.stroke(); } }
  else if (k === "wheel") { c.strokeStyle = "#6b4a33"; c.lineWidth = 0.03; c.beginPath(); c.arc(0, -0.2, 0.2, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, -0.2); c.lineTo(Math.cos(i) * 0.2, -0.2 + Math.sin(i) * 0.2); c.stroke(); } }
  else if (k === "pump") {   // a farm windpump
    c.strokeStyle = night ? "#2b2028" : "#5e4a3a"; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-0.2, 0); c.lineTo(0, -1.3); c.lineTo(0.2, 0); c.moveTo(-0.12, -0.5); c.lineTo(0.12, -0.5); c.stroke();
    c.save(); c.translate(0, -1.35); c.rotate(t * 2.5); c.fillStyle = night ? "#3a3040" : "#d8d2c4"; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillRect(0.03, -0.015, 0.26, 0.03); } c.restore();
    c.fillStyle = night ? "#3a3040" : "#c9452f"; c.beginPath(); c.moveTo(0.02, -1.35); c.lineTo(0.42, -1.42); c.lineTo(0.42, -1.28); c.fill(); }
  else if (k === "town") {   // a false-front building: o.v picks the sign, o.col the paint
    c.scale(1.7, 1.7); const H = [0.95, 1.1, 0.85, 1.0][o.v % 4], W2 = 0.42;   // towns are bigger than the desert things
    c.fillStyle = night ? "#3a2c30" : o.col; c.fillRect(-W2, -H, W2 * 2, H);
    c.fillStyle = "#0002"; c.fillRect(-W2, -H * 0.42, W2 * 2, 0.05);
    c.fillStyle = night ? "#ffd27a" : "#3b2a20"; c.fillRect(-W2 * 0.7, -H * 0.36, W2 * 0.45, H * 0.3); c.fillRect(W2 * 0.25, -H * 0.36, W2 * 0.45, H * 0.3);   // windows, lit at night
    c.fillStyle = night ? "#20171a" : "#5a3d28"; c.fillRect(-W2 * 0.18, -H * 0.36, W2 * 0.36, H * 0.36);                                                  // door
    c.fillStyle = "#f1e2c2"; c.fillRect(-W2 * 0.85, -H * 0.86, W2 * 1.7, H * 0.2);
    c.fillStyle = "#3b2a20"; TX(c, ["SALOON", "GENERAL STORE", "SHERIFF", "HOTEL", "BLACKSMITH", "BANK", "BARBER"][o.v % 7], 0, -H * 0.76, H * 0.13, 600);
    c.fillStyle = night ? "#2a1f22" : "#6b4a33"; c.fillRect(-W2 - 0.05, -H * 0.4, W2 * 2 + 0.1, 0.035);   // porch roof
  }
  else if (k === "sign") {   // the town sign: "WELCOME TO …"
    c.scale(1.4, 1.4);
    c.fillStyle = "#6b4a33"; c.fillRect(-0.32, -0.75, 0.04, 0.75); c.fillRect(0.28, -0.75, 0.04, 0.75);
    c.fillStyle = "#e8d3a8"; c.fillRect(-0.42, -0.92, 0.84, 0.3); c.strokeStyle = "#6b4a33"; c.lineWidth = 0.02; c.strokeRect(-0.42, -0.92, 0.84, 0.3);
    c.fillStyle = "#3b2a20"; TX(c, "WELCOME TO", 0, -0.86, 0.07, 600);
    TX(c, (o.label || "").toUpperCase(), 0, -0.75, 0.11, 700); TX(c, o.sub || "", 0, -0.66, 0.055, 500);
  }
  else if (k === "poster") {   // easter egg: Spencer is wanted
    c.scale(1.5, 1.5);
    c.fillStyle = "#6b4a33"; c.fillRect(-0.025, -0.8, 0.05, 0.8);
    c.fillStyle = "#efe0b9"; c.fillRect(-0.2, -0.95, 0.4, 0.5); c.fillStyle = "#3b2a20";
    TX(c, "WANTED", 0, -0.9, 0.08, 700); TX(c, (SP.S.name || "SPENCER").toUpperCase(), 0, -0.56, 0.045, 600); TX(c, "for stealing hearts · 1000 acorns", 0, -0.5, 0.03, 500);
    c.fillStyle = "#5a3d24"; c.beginPath(); c.arc(0, -0.71, 0.08, Math.PI, 0); c.fill(); c.fillStyle = "#e6c9a0"; c.beginPath(); c.ellipse(0.07, -0.69, 0.05, 0.035, 0, 0, TAU); c.fill(); c.fillStyle = "#1d1712"; c.beginPath(); c.arc(0.11, -0.69, 0.01, 0, TAU); c.fill();
  }
  else if (k === "fire") {   // a campfire by the road at night
    c.fillStyle = "#5a3d28"; c.fillRect(-0.12, -0.03, 0.24, 0.03); for (let i = 0; i < 3; i++) { c.fillStyle = ["#ff7a2a", "#ffb03a", "#ffe28a"][i]; c.beginPath(); const f = 0.16 - i * 0.04 + Math.sin(t * 12 + i) * 0.02; c.moveTo(-0.09 + i * 0.03, -0.03); c.quadraticCurveTo(0, -0.03 - f * 2.2, 0.09 - i * 0.03, -0.03); c.fill(); }
    c.fillStyle = "#ffb03a22"; c.beginPath(); c.arc(0, -0.08, 0.4, 0, TAU); c.fill();
  }
  c.restore();
}
/* live hooks (live.js): broadcast the ride, receive gusts from the partner */
const RIDE = window.SPENCER_RIDE = {on: false, s: null, wind: null, gusts: 0, survived: 0, onStart: [], onFrame: [], onEnd: [],
  gust(dir, from) {
    if (!RIDE.on || RIDE.gusts >= 3 || RIDE.wind) return false;
    RIDE.gusts++; RIDE.wind = {at: performance.now(), dur: 3.2, dir: dir < 0 ? -1 : 1, force: 0.95, hit: false};
    SP.toast(`${from || "Someone"} sends a gust! Hold on…`);
    for (let i = 0; i < 6; i++) SP.tone(160 + Math.random() * 120, 60, .35, "sawtooth", .025, i * .08);
    return true;
  }};
function rider() {
  MO.profile = "ride";                                             // v0.4: the hedgehog thumps its own jumps + landings
  const cv = $("#cv"); let [c, w, h] = fit(cv); touchSim(cv, "steer"); keySim("steer"); want(true);
  // v0.4 steering: the tilt goes through an adaptive filter (calm when held still, quick when she really leans),
  // a small dead zone, and a strength that only grows gently with speed (it used to double at a gallop = jittery)
  const steerF = MO.oneEuro(1.4, 0.9), DEAD = 0.035, pred = {t: performance.now(), r: 0, rate: 0};
  const fx = {gallopAt: 0, tempo: 0, off: 0, coin: 0, nosed: false};
  const fxGallop = now => { const tp = Math.round(clamp(spd / 28 * 100, 60, 240) / 10) * 10;
    if (tp !== fx.tempo || now - fx.gallopAt > 2500) { fx.tempo = tp; fx.gallopAt = now; MO.cue("gallop", String(tp)); } };
  const HZ = Math.round(h * 0.33), RW = w * 0.62, sc = Math.min(w / 360, h / 620);
  let z = 0, px = 0, spd = 18, gait = 0, vj = 0, jy = 0, lives = 3, apples = 0, inv = 0, t = 0, km = 0, bend = 0, nextO = 70, nextS = 0, last = performance.now(), flash = 0;
  const objs = [];
  const DU = RIDE.duel, rnd = DU ? DU.rnd : Math.random;   // v0.5.4 race for two: the same obstacles for both (seeded)
  const pal = westPal(), night = pal === "night", st = {}, TOWN = ["#c9a26b", "#b5654a", "#8a9a6a", "#d8b98a", "#9c6b4a", "#7f8fa6"];
  let nextE = 30, nextP = 6, hint = 0;
  const curve = q => Math.sin(q / 260) * 1.0 + Math.sin(q / 97 + 2) * 0.45;
  // v0.5: with firmware 0.4.6 the hedgehog thumps nose jumps (and their landing) itself, at once; lifts it always did.
  // Then the phone stays quiet for the jump: the hedgehog's sound is the one in time.
  const hogJumps = () => MO.fw("0.4.6");
  const jump = byNose => { if (jy === 0 && SP.G.on) { vj = 9.2; if (!MO.hogSound()) SP.tone(320, 640, .14, "triangle", .12); fx.nosed = byNose && !hogJumps(); if (fx.nosed) MO.cue("jump"); } };
  MO.h.lift = () => jump(false); MO.h.nose = () => jump(true);    // a real lift: the hedgehog already played "jump" itself
  setTimeout(() => MO.cue("neigh"), 400);
  const bits = [];                                                                                   // splinters, straw, dust
  RIDE.dbg = {objs, st, get z() { return z; }, get px() { return px; }, set px(v) { px = v; }, jump: () => MO.h.lift(), get jy() { return jy; }, get lives() { return lives; }};
  const burst = (x, y, col, n, up = 1) => { for (let i = 0; i < n; i++) bits.push({x, y, vx: (Math.random() - 0.5) * 260, vy: -(80 + Math.random() * 220) * up, life: 0.7 + Math.random() * 0.4, col, r: 2 + Math.random() * 3}); };
  const hurt = () => { if (inv > 0) return; lives--; inv = 1.6; flash = .35; SP.SND.no(); MO.cue(lives <= 0 ? "lose" : "oops"); if (RIDE.wind) RIDE.wind.hit = true; if (lives <= 0) { if (DU && !DU.done) { DU.done = true; DU.out(z, t); } setTimeout(() => SP.endGame(), 250); } };
  RIDE.on = true; RIDE.gusts = 0; RIDE.survived = 0; RIDE.wind = null; RIDE.onStart.forEach(f => { try { f(); } catch (e) {} });
  function spawn() {
    const r = rnd(), lane = [-0.55, 0, 0.55][Math.floor(rnd() * 3)], at = (DU ? nextO : z) + 300;   // a race: on the exact same spot for both
    const T = DU ? at / 60 : t;   // a race goes by distance, not by each phone's clock
    if (r < 0.18 && T > 4) objs.push({z: at, k: "fence", x: 0});
    else if (r < 0.40) objs.push({z: at, k: "hay", x: lane});
    else if (r < 0.50) objs.push({z: at, k: "mud", x: lane});
    else if (r < 0.58 && T > 6) { const sd = rnd() < .5 ? -1 : 1; objs.push({z: at + 40, k: "tumble", x: sd * 1.5, vx: -sd * (0.3 + rnd() * 0.25)}); }   // rolls across the trail
    else if (r < 0.62) objs.push({z: at, k: "shoe", x: lane});
    else for (let i = 0; i < 4; i++) objs.push({z: at + i * 9, k: "apple", x: lane});
  }
  function frame(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const target = (20 + Math.min(18, t * 0.25)) * (1 + clamp(-MO.pitch, -0.45, 0.6) * 0.55);   // nose down = gallop, nose up = whoa
    spd += (target - spd) * Math.min(1, dt * 1.5);
    if (Math.abs(px) > 1) { spd *= 1 - dt * 1.6; if (now - fx.off > 700) { fx.off = now; MO.cue("offtrack"); } }
    gait += spd * 0.42 * dt;   // v0.5: the legs' step phase grows with speed (t × speed jumped whenever the speed changed: flickering legs)
    z += spd * dt; km += spd * dt * 0.011; SP.S.rideKm = (SP.S.rideKm || 0) + spd * dt * 0.011;
    const W = RIDE.wind, wAge = W ? (now - W.at) / 1000 : 0;
    // v0.5: look ahead. What we see of the tilt is ~0.1–0.25 s old (batches + relay + replay queue), so steer with where the
    // tilt is heading: tilt + its rate × that age (the age of the samples still queued is known exactly), capped, then smoothed
    const rawRoll = MO.roll, rdt = Math.max(1e-3, (now - pred.t) / 1000); pred.t = now;
    pred.rate += ((rawRoll - pred.r) / rdt - pred.rate) * Math.min(1, rdt / 0.15); pred.r = rawRoll;
    const lead = live() ? Math.min(0.3, 0.12 + queue.length * 0.01) : 0;   // measured: 240 → 130 ms behind the hand
    let roll = steerF.f(rawRoll + clamp(pred.rate * lead, -0.25, 0.25), now / 1000); roll = Math.sign(roll) * Math.max(0, Math.abs(roll) - DEAD);
    RIDE.steer = roll;
    px += roll * 2.6 * MO.sens("ride") * dt * (0.55 + 0.45 * spd / 28) * (W ? 0.6 : 1) - curve(z) * spd * dt * 0.011;   // a gust: weaker steering…
    if (W) {
      if (wAge < W.dur) px += W.dir * W.force * Math.sin(Math.min(1, wAge / 0.6) * Math.PI / 2) * dt * (spd / 28);   // …and a side wind
      else { if (!W.hit && lives > 0) { apples += 3; RIDE.survived++; SP.toast("Gust survived! +3 apples"); SP.SND.coin(); } RIDE.wind = null; }
    }
    px = clamp(px, -1.7, 1.7);
    bend += curve(z) * spd * dt * 0.004;
    if (jy > 0 || vj > 0) { jy += vj * dt; vj -= 22 * dt; if (jy <= 0) { jy = 0; vj = 0; burst(w / 2, h - 16 * sc, "#c6a36a", 10, 0.4); if (fx.nosed) MO.cue("land"); } }
    fxGallop(now);
    inv = Math.max(0, inv - dt); flash = Math.max(0, flash - dt);
    if (z > nextO) { spawn(); nextO = DU ? nextO + Math.max(26, 60 - nextO / 60) + rnd() * 30 : z + Math.max(26, 60 - t * 0.5) + Math.random() * 30; }   // a race: by distance, so both get the same road
    const jj = journey(), toCity = jj.next[0] - jj.km;
    while (z + 300 > nextS) {
      const side = Math.random() < 0.5 ? -1 : 1, r = Math.random();
      if (toCity > 0 && toCity < 2.4) objs.push({z: nextS, k: "town", x: side * (2.0 + Math.random() * 0.4), v: Math.floor(Math.random() * 7), col: TOWN[Math.floor(Math.random() * TOWN.length)], sc: 1, night});
      else if (night && r < 0.05) objs.push({z: nextS, k: "fire", x: side * (1.7 + Math.random()), sc: 1});
      else if (r < 0.012) objs.push({z: nextS, k: "poster", x: side * 1.62, sc: 1, egg: "poster"});
      else if (r < 0.06) objs.push({z: nextS, k: "skull", x: side * (1.6 + Math.random()), sc: 1, wink: Math.random() < 0.08, egg: "skull"});
      else if (r < 0.1) objs.push({z: nextS, k: Math.random() < 0.5 ? "pump" : "wheel", x: side * (2 + Math.random() * 1.5), sc: 1, night});
      else objs.push({z: nextS, k: r < 0.62 ? "cactus" : "rock", x: side * (1.6 + Math.random() * 2.4), sc: 1, night, flower: Math.random() < 0.15});
      nextS += 12;
    }
    if (toCity > 0 && toCity < 2.6 && st.signFor !== jj.next[1]) { st.signFor = jj.next[1]; objs.push({z: z + 290, k: "sign", x: -1.5, sc: 1, label: jj.next[1], sub: `pop. ${12 + jj.next[0] % 89} · and one hedgehog`}); }
    while (z + 300 > nextP) { objs.push({z: nextP, k: "pole", x: 2.05, sc: 1, night}); nextP += 24; }
    // v0.5.2 (owner: "drifting along the side and never meeting obstacles shouldn't be an option"): the trail's edges are lined
    // with cacti, rocks and barrels. Rocks can be jumped, cacti and barrels are too tall.
    while (z + 300 > nextE) { const side = Math.random() < 0.5 ? -1 : 1, r = Math.random();
      objs.push({z: nextE, k: r < 0.5 ? "cactus" : r < 0.82 ? "rock" : "barrel", x: side * (1.2 + Math.random() * 0.32), edge: true, night, flower: Math.random() < 0.12}); nextE += 11 + Math.random() * 14; }
    for (const o of objs) if (o.k === "tumble") o.x += o.vx * dt;
    // easter eggs on the horizon
    if (!st.train && Math.random() < dt / 45) { st.train = {x: -170}; SP.tone(520, 520, .5, "triangle", .05); SP.tone(660, 660, .5, "triangle", .05, .05); }
    if (st.train) { st.train.x += 26 * dt; if (st.train.x > 20) egg("train"); if (st.train.x > w + 30) st.train = null; }
    for (const [k, odds, dur, onlyNight] of [["squatch", 1 / 500, 5, false], ["ufo", 1 / 160, 6, true], ["coyote", 1 / 110, 5, false]]) {
      if (!st[k] && (!onlyNight || night) && Math.random() < dt * odds) { st[k] = {x: w * (0.15 + Math.random() * 0.7), until: t + dur}; egg(k); if (k === "coyote") { SP.tone(500, 900, .7, "sine", .04); SP.tone(900, 600, .9, "sine", .04, .7); } }
      if (st[k] && t > st[k].until) st[k] = null;
    }
    const j = journey(), after = passed(SP.S.rideKm);
    // v0.4: max(0): the very first metre of a new player was counted as reaching Sofia (+200 acorns)
    if (after > passed(Math.max(0, SP.S.rideKm - spd * dt * 0.011))) { const i = after % (CITIES.length - 1), sofia = i === 0; SP.toast(sofia ? "Spencer rode all the way to Sofia! +200 acorns" : `Spencer rode into ${CITIES[i][1]}! Howdy! +20 acorns`); SP.S.acorns += sofia ? 200 : 20; SP.SND.level(); MO.cue(sofia ? "win" : "city"); if (sofia) SP.moment && SP.moment("sofia"); if (SP.S.rideKm >= 100) SP.moment && SP.moment("ride100"); }
    // sky, buttes and the trail (v0.5.2: western)
    westSky(c, w, HZ, bend, t, j.km, pal, st);
    const rows = westRoad(c, w, h, HZ, RW, z, px, curve, pal);
    const XatD = d => { let lo = 0, hi = rows.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (rows[m][0] < d) lo = m + 1; else hi = m; } return rows[lo] ? rows[lo][1] : 0; };
    // things on and along the road, far to near
    objs.sort((a, b) => b.z - a.z);
    const HORSE_D = 1.06;                                     // the depth where the horse's hooves are
    const WK = {cactus: 1, rock: 1, skull: 1, barrel: 1, pole: 1, tumble: 1, wheel: 1, pump: 1, town: 1, sign: 1, poster: 1, fire: 1};
    let lastPole = null;
    const drawObj = o => {
      const d = (o.z - z) / 6, p = 1 / d, sx = w / 2 + (XatD(Math.max(1, d)) + o.x - px) * RW * p, sy = HZ + (h - HZ) * p;
      if (o.k === "pole") { const top = [sx, sy - 1.375 * RW * p, RW * p]; if (lastPole) { c.strokeStyle = night ? "#00000088" : "#3b2a2088"; c.lineWidth = 1; for (const off of [-0.145, 0.145]) { c.beginPath(); c.moveTo(lastPole[0] + off * lastPole[2], lastPole[1]); c.quadraticCurveTo((lastPole[0] + sx) / 2, Math.max(lastPole[1], top[1]) + 6, sx + off * top[2], top[1]); c.stroke(); } } lastPole = top; }
      if (sx < -RW * 1.5 || sx > w + RW * 1.5) return;
      if (o.k === "ghost") { c.save(); c.globalAlpha = 0.5; drawRider(c, sx, sy, sc * 1.05 * HORSE_D * p, 0, t * 6, 0, o.jy); c.restore(); return; }
      if (WK[o.k]) westSprite(c, o.k, sx, sy, RW * p, t, o); else sprite(c, o.k, sx, sy, RW * p, t);
      if (o.egg && d < 3 && (o.k !== "skull" || o.wink)) egg(o.egg);
    };
    if (DU) {   // the other rider as a see-through ghost on the same road
      for (let i = objs.length - 1; i >= 0; i--) if (objs[i].k === "ghost") objs.splice(i, 1);
      const g = DU.ghost; if (g && !g.gone) { objs.push({z: g.z, x: g.px, k: "ghost", sc: 1, jy: g.jy || 0}); objs.sort((a, b) => b.z - a.z); }
    }
    for (const o of objs) { const d = (o.z - z) / 6; if (d >= HORSE_D && d <= 52 && !o.gone) drawObj(o); }
    // collisions where the horse is (its hooves are at HORSE_D)
    for (const o of objs) if (!o.sc && !o.done && (o.z - z) / 6 <= HORSE_D) {
      o.done = true; const near = Math.abs(o.x - px) < 0.42, air = jy > 1.05;
      if (o.k === "fence" && !air) { hurt(); o.gone = true; burst(w / 2, h - 60 * sc, "#b07a45", 18); }
      else if (o.k === "hay" && near && !air) { hurt(); o.gone = true; burst(w / 2, h - 50 * sc, "#e2b84f", 22); }
      else if ((o.k === "fence" || (o.k === "hay" && near)) && air) { o.cleared = true; SP.tone(600, 900, .08, "triangle", .05); }
      else if (o.k === "apple" && near) { apples++; o.gone = true; SP.tone(880, 1320, .08, "square", .06); if (now - fx.coin > 160) { fx.coin = now; MO.cue("coin"); } }
      else if (o.k === "shoe" && near) { apples += 5; o.gone = true; SP.SND.coin(); MO.cue("ding"); }
      else if (o.k === "mud" && near && !air) { spd *= 0.55; SP.tone(200, 90, .2, "sawtooth", .05); MO.cue("splash"); }
      else if (o.k === "tumble" && near && !air) { hurt(); o.gone = true; burst(w / 2, h - 50 * sc, "#a07b45", 18); }
      else if (o.k === "tumble" && near && air) { o.cleared = true; SP.tone(600, 900, .08, "triangle", .05); }
      else if (o.edge && Math.abs(o.x - px) < 0.27) {
        const tall = o.k !== "rock";
        if (tall || !air) { hurt(); o.gone = true; burst(w / 2 + (o.x - px) * 40, h - 70 * sc, o.k === "cactus" ? "#4f8a4a" : o.k === "barrel" ? "#8a5a33" : "#a4674a", 20);
          if (!hint++) SP.toast(o.k === "cactus" ? "Ouch, a cactus! Stay on the trail." : "Bonk! Keep to the trail."); }
        else { o.cleared = true; SP.tone(600, 900, .08, "triangle", .05); }
      }
    }
    for (let i = objs.length - 1; i >= 0; i--) if (objs[i].z - z < 3 || objs[i].gone) objs.splice(i, 1);
    if (!(inv > 0 && Math.floor(t * 12) % 2)) drawRider(c, w / 2, h - 14 * sc, sc * 1.05, clamp(RIDE.steer * 1.2, -0.8, 0.8), gait, clamp(MO.pitch, -0.6, 0.8), jy);
    for (const o of objs) { const d = (o.z - z) / 6; if (d < HORSE_D && d > 0.7 && !o.gone && !o.sc) drawObj(o); }   // what the horse just passed, now in front of the camera
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = Math.min(1, b.life * 2); c.fillStyle = b.col; c.fillRect(b.x, b.y, b.r, b.r * 0.6); }
    c.globalAlpha = 1;
    if (flash) { c.fillStyle = `rgba(210,58,44,${flash})`; c.fillRect(0, 0, w, h); }
    if (RIDE.wind) { c.strokeStyle = "#ffffffaa"; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = HZ + ((i * 53 + t * 90) % (h - HZ)), xx = ((i * 97 + t * 420 * RIDE.wind.dir) % (w + 80) + w + 80) % (w + 80) - 40; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 38 * RIDE.wind.dir, yy - 2); c.stroke(); } }
    RIDE.s = {km: SP.S.rideKm || 0, z, px, spd, lives, apples, jy, roll: MO.roll, pitch: MO.pitch, t, wind: RIDE.wind ? RIDE.wind.dir : 0, gusts: RIDE.gusts, survived: RIDE.survived};
    if (DU) { DU.frame(z, px, jy, lives, t); if (!DU.done && z >= DU.finishZ) { DU.done = true; DU.finished(t, z); SP.tone(660, 990, .3, "triangle", .1); MO.cue("win"); setTimeout(() => SP.G.on && SP.endGame(), 1600); } }
    for (const f of RIDE.onFrame) try { f(RIDE.s); } catch (e) {}
    // HUD + the long road to Sofia
    hud(c, "♥".repeat(lives), 14, 26, "left", 18, "#ff9fb0");
    hud(c, `${apples} apples`, w - 14, 26, "right");
    hud(c, `${Math.round(spd * 1.6)} km/h`, w / 2, 26, "center", 14);
    const bx = 14, bw = w - 28, by = 40;
    if (DU) {   // race bar: me (gold) and the other rider (white) on the way to the flag
      c.fillStyle = "#0004"; c.fillRect(bx, by, bw, 6); c.fillStyle = "#f2b632"; c.fillRect(bx, by, bw * clamp(z / DU.finishZ, 0, 1), 6);
      const g = DU.ghost; if (g) { c.fillStyle = "#fffdf6"; c.beginPath(); c.arc(bx + bw * clamp(g.z / DU.finishZ, 0, 1), by + 3, 5, 0, TAU); c.fill(); }
      c.fillStyle = "#c8201a"; c.fillRect(bx + bw - 2, by - 6, 3, 18);
      const dz = g ? (g.z - z) * 0.011 : 0;
      hud(c, g ? (g.fin ? `${DU.name} is at the finish!` : g.gone ? `${DU.name} is out` : Math.abs(dz) < 0.05 ? `neck and neck with ${DU.name}` : `${DU.name} ${Math.abs(dz).toFixed(1)} km ${dz > 0 ? "ahead" : "behind"}`) : `waiting for ${DU.name}…`, w / 2, by + 24, "center", 13);
    } else {
    c.fillStyle = "#0004"; c.fillRect(bx, by, bw, 6); c.fillStyle = "#f2b632"; c.fillRect(bx, by, bw * j.km / TRIP, 6);
    for (const [k] of CITIES) { c.fillStyle = "#fffdf6"; c.fillRect(bx + bw * k / TRIP - 1, by - 2, 2, 10); }
    hud(c, `${Math.round(TRIP - j.km)} km to Sofia · next: ${j.next[1]}`, w / 2, by + 24, "center", 13);
    }
    SP.G.score = apples + Math.floor(km); $("#g-score").textContent = SP.G.score;
    SP.G.loop = requestAnimationFrame(frame);
  }
  SP.G.loop = requestAnimationFrame(frame);
}
window.SPENCER_ARC = {drawRider, sprite, hud, CITIES, TRIP, journey, MO, fit, live, want, ping, westSky, westRoad, westSprite, westPal};
EXT.rider = {title: "Ride to Sofia", icon: "i-horse", fx: () => MO.here() ? MO.fxPanel("ride") : "", wireFx: () => MO.wireFx("ride"),
  intro: () => `Spencer rides the frontier trail from Enschede to Sofia, a little further every game. ${how("Tilt the hedgehog left or right to steer, lift him up quickly (or press his nose) to jump, nose down to gallop faster.", "Drag left or right to steer, flick up or tap to jump. With the real hedgehog: tilt to steer, lift to jump.")} Jump the fences, dodge hay bales and tumbleweeds, keep off the cactus-lined edges and grab the apples. Keep your eyes open: the desert has a few secrets ${SP.S.eggs ? `(${Object.keys(SP.S.eggs).length} of 6 found)` : ""}.`,
  start: rider, stop: () => { MO.cue("stop"); stopMotion(); if (RIDE.on) { RIDE.on = false; RIDE.wind = null; RIDE.onEnd.forEach(f => { try { f(RIDE.s); } catch (e) {} }); } }, reward: s => s, summary: () => `${Math.round(TRIP - journey().km)} km left to Sofia.`, sub: () => `${Math.round(TRIP - journey().km)} km to Sofia`};

/* ===================== 3. Hoglet roll (tilt maze) ===================== */
const MAZES = [   // 9 x 13: # hedge, S start, b blueberry, o hole, M the mushroom (open once every berry is eaten)
  ["#########", "#S......#", "#.###.#.#", "#b#...#b#", "#.#.###.#", "#...#...#", "###.#.###", "#b..o..b#", "#.#####.#", "#.......#", "#.##.##.#", "#b..M..b#", "#########"],
  ["#########", "#S..o..b#", "#.#...#.#", "#.#.#.#.#", "#b..#..o#", "###.#.#.#", "#o..b...#", "#.#####.#", "#.#b..o.#", "#.#.###.#", "#...o..b#", "#b#...#M#", "#########"],
  ["#########", "#S.o.o..#", "#..o.o..#", "#b.....b#", "#.o.#.o.#", "#...#...#", "#o.b#b.o#", "#...#...#", "#.o.#.o.#", "#b.....b#", "#..o.o..#", "#...M...#", "#########"],
  ["#########", "#S#b....#", "#.#.###.#", "#.#.#b#.#", "#...#.#.#", "###.#.#.#", "#b..#...#", "#.###o#.#", "#.#b....#", "#.#####.#", "#...o..b#", "#b###.#M#", "#########"],
  ["#########", "#S..o..b#", "#.o...o.#", "#...o...#", "#bo...ob#", "#...o...#", "#.o.b.o.#", "#...o...#", "#bo...ob#", "#...o...#", "#.o...o.#", "#b..M..b#", "#########"],
  ["#########", "#S......#", "#######.#", "#b....#.#", "#.###.#.#", "#.#M#.#.#", "#.#.#.#.#", "#.#...#b#", "#.#####.#", "#b..o...#", "#.#####.#", "#b.....b#", "#########"],
];
const GARDEN = ["The first garden", "Holes!", "The orchard", "Winding paths", "The minefield", "The spiral"];
function roll() {
  const cv = $("#cv"); let c, w, h; touchSim(cv, "joy"); keySim("joy"); want(true);
  let lv = 0, grid, ts, ox, oy, bx, by, vx = 0, vy = 0, spin = 0, berries = 0, total = 0, t = 0, lt = 0, fall = 0, score = 0, last = performance.now();
  let layer = null, banner = null, parts = [], squash = 0, won = 0, falls = 0;
  const R = 0.33, dk = () => { const th = document.documentElement.dataset.theme; return th ? th === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
  function size() { [c, w, h] = fit(cv); ts = Math.min(w / 9.3, (h - 84) / 13); ox = (w - ts * 9) / 2; oy = Math.max(44, (h - ts * 13) / 2 + 10); paint(); }
  function paint() {   // everything that doesn't move, drawn once per garden
    const d = Math.min(2, devicePixelRatio || 1); layer = document.createElement("canvas"); layer.width = w * d; layer.height = h * d;
    const g = layer.getContext("2d"); g.scale(d, d); let seed = 11 + lv * 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const D = dk(), hedgeA = D ? "#28451f" : "#3f6a22", hedgeB = D ? "#36592a" : "#4f7d2b", hedgeC = D ? "#4a7536" : "#69a03a";
    g.fillStyle = D ? "#1c2f1a" : "#355c1e"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = [hedgeA, hedgeB, hedgeC][rnd() * 3 | 0]; g.beginPath(); g.arc(rnd() * w, rnd() * h, 8 + rnd() * 16, 0, TAU); g.fill(); }
    // lawn
    for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) { const X = ox + x * ts, Y = oy + y * ts;
      g.fillStyle = D ? ((x + y) % 2 ? "#5f8840" : "#58803b") : ((x + y) % 2 ? "#a3cf62" : "#9ac85a"); g.fillRect(X, Y, ts + .6, ts + .6); }
    for (let i = 0; i < 380; i++) { const x = ox + rnd() * ts * 9, y = oy + rnd() * ts * 13; g.strokeStyle = D ? "#ffffff12" : "#ffffff45"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 3, y - 3 - rnd() * 3); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = ox + rnd() * ts * 9, y = oy + rnd() * ts * 13; g.fillStyle = D ? "#ffffff25" : ["#fff6d6", "#ffd1e0", "#fff1a0"][rnd() * 3 | 0];
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.5, 0, TAU); g.fill(); } }
    // holes: a dark well with a rim
    grid.forEach((r, y) => r.forEach((ch, x) => { if (ch !== "o") return; const X = ox + (x + .5) * ts, Y = oy + (y + .5) * ts;
      g.fillStyle = D ? "#2a2018" : "#7a5a3a"; g.beginPath(); g.ellipse(X, Y + ts * .02, ts * .41, ts * .35, 0, 0, TAU); g.fill();
      const gr = g.createRadialGradient(X, Y - ts * .08, ts * .05, X, Y, ts * .36); gr.addColorStop(0, "#000"); gr.addColorStop(1, "#2b1d12"); g.fillStyle = gr; g.beginPath(); g.ellipse(X, Y, ts * .35, ts * .29, 0, 0, TAU); g.fill(); }));
    // hedge shadows, then the hedges as round bushes with a light top
    grid.forEach((r, y) => r.forEach((ch, x) => { if (ch !== "#") return; g.fillStyle = "#0000002a"; g.fillRect(ox + x * ts + ts * .12, oy + y * ts + ts * .2, ts, ts); }));
    grid.forEach((r, y) => r.forEach((ch, x) => { if (ch !== "#") return; const X = ox + x * ts, Y = oy + y * ts;
      g.fillStyle = hedgeA; g.fillRect(X - .3, Y - .3, ts + .6, ts + .6);
      for (const [px, py, pr] of [[.28, .32, .34], [.72, .3, .32], [.3, .72, .32], [.72, .7, .34], [.5, .5, .3]]) { g.fillStyle = hedgeB; g.beginPath(); g.arc(X + px * ts, Y + py * ts, pr * ts, 0, TAU); g.fill(); }
      for (const [px, py, pr] of [[.3, .26, .16], [.7, .24, .14], [.52, .46, .12]]) { g.fillStyle = hedgeC; g.beginPath(); g.arc(X + px * ts, Y + py * ts, pr * ts, 0, TAU); g.fill(); } }));
    // a soft frame around the board
    g.strokeStyle = D ? "#0006" : "#2f4d1a"; g.lineWidth = 3; g.strokeRect(ox - 1.5, oy - 1.5, ts * 9 + 3, ts * 13 + 3);
  }
  function load() {
    grid = MAZES[lv].map(r => r.split("")); total = 0; grid.forEach((r, y) => r.forEach((ch, x) => { if (ch === "S") { bx = x + .5; by = y + .5; } if (ch === "b") total++; }));
    berries = 0; vx = vy = 0; lt = 0; falls = 0; size(); banner = {txt: `Garden ${lv + 1}`, sub: GARDEN[lv], t: 2.2};
  }
  const start = () => { grid.forEach((r, y) => r.forEach((ch, x) => { if (ch === "S") { bx = x + .5; by = y + .5; } })); vx = vy = 0; };
  const wall = (x, y) => (grid[Math.floor(y)] || [])[Math.floor(x)] === "#" || !grid[Math.floor(y)];
  function move(dx, dy) {
    const nx = bx + dx; if (!wall(nx + Math.sign(dx) * R, by - R * .8) && !wall(nx + Math.sign(dx) * R, by + R * .8)) bx = nx; else { if (Math.abs(vx) > 1.5) { SP.tone(180, 150, .03, "square", .03); squash = Math.min(1, Math.abs(vx) / 7); } vx *= -0.35; }
    const ny = by + dy; if (!wall(bx - R * .8, ny + Math.sign(dy) * R) && !wall(bx + R * .8, ny + Math.sign(dy) * R)) by = ny; else { if (Math.abs(vy) > 1.5) { SP.tone(180, 150, .03, "square", .03); squash = Math.min(1, Math.abs(vy) / 7); } vy *= -0.35; }
  }
  function pop(x, y, col, n = 10) { for (let k = 0; k < n; k++) { const a = Math.random() * TAU, v = 1 + Math.random() * 2.5; parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .7, col}); } }
  function chipAt(txt, x, y, al) { c.font = "600 13px Fredoka, Nunito, sans-serif"; const tw = c.measureText(txt).width + 22, X = al === "right" ? x - tw : al === "center" ? x - tw / 2 : x;
    c.fillStyle = "#1b2418cc"; c.beginPath(); c.roundRect ? c.roundRect(X, y - 14, tw, 28, 14) : c.rect(X, y - 14, tw, 28); c.fill(); c.fillStyle = "#f6f1e4"; c.textAlign = "center"; c.fillText(txt, X + tw / 2, y + 4.5); }
  load();
  const onR = () => { if (SP.G.on && SP.G.id === "roll") size(); }; window.addEventListener("resize", onR); roll.off = () => window.removeEventListener("resize", onR);
  function frame(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.04, (now - last) / 1000); last = now; t += dt;
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if (won > 0) { won -= dt; if (won <= 0) { lv++; if (lv >= MAZES.length) { SP.S.rollDone = 1; SP.G.score = score; return SP.endGame(); } load(); } }
    else if (fall > 0) { fall -= dt; if (fall <= 0) { start(); lt += 4; } }
    else {
      lt += dt;
      const ks = MO.sens("roll"), dz = v => live() ? Math.sign(v) * Math.max(0, Math.abs(v) - 0.04) : v;   // v0.6.6: a hand at rest doesn't drift him
      vx += 15 * Math.sin(clamp(dz(MO.roll) * ks, -1.2, 1.2)) * dt; vy += 15 * Math.sin(clamp(dz(MO.pitch) * ks, -1.2, 1.2)) * dt;
      vx *= 1 - 1.1 * dt; vy *= 1 - 1.1 * dt; const sp = Math.hypot(vx, vy); if (sp > 7) { vx *= 7 / sp; vy *= 7 / sp; }
      move(vx * dt, 0); move(0, vy * dt); spin += sp * dt / R;
      if (sp > 4.5 && Math.random() < .3) parts.push({x: bx - vx * .03, y: by - vy * .03 + .2, vx: -vx * .05, vy: -.3, life: .35, col: "#e8f5c8", dust: 1});
      const cell = grid[Math.floor(by)][Math.floor(bx)], cx = Math.floor(bx) + .5, cy = Math.floor(by) + .5, d = Math.hypot(bx - cx, by - cy);
      const L6 = live();   // v0.6.6 with the hedgehog (it reacts later than a finger): holes catch a little later, berries a little sooner
      if (cell === "o" && d < (L6 ? 0.24 : 0.32)) { fall = 0.7; falls++; bx = cx; by = cy; SP.tone(500, 120, .5, "sine", .15); MO.cue && MO.cue("oops"); }
      if (cell === "b" && d < (L6 ? 0.62 : 0.5)) { grid[Math.floor(by)][Math.floor(bx)] = "."; berries++; score += 10; SP.tone(700, 1100, .08, "triangle", .1); pop(cx, cy, "#5b6fd6"); if (berries === total) { SP.SND.coin(); banner = {txt: "The mushroom is open!", t: 1.6}; } }
      if (cell === "M" && berries === total) { const bonus = Math.max(0, Math.round(50 - lt)); score += bonus; SP.SND.level(); won = 1.6; vx = vy = 0; bx = cx; by = cy; pop(cx, cy - .2, "#f2c94c", 24); banner = {txt: lv + 1 < MAZES.length ? "Garden done!" : "Every garden done!", sub: `+${10 * total + bonus} points · ${Math.round(lt)} s${falls ? ` · ${falls} fall${falls > 1 ? "s" : ""}` : ""}`, t: 1.6}; }
    }
    // draw: the garden, then what moves
    c.drawImage(layer, 0, 0, w, h);
    const tilt = clamp(MO.roll, -.6, .6), tiltY = clamp(MO.pitch, -.6, .6);
    const lg = c.createLinearGradient(ox + ts * 4.5 - tilt * ts * 8, oy + ts * 6.5 - tiltY * ts * 8, ox + ts * 4.5 + tilt * ts * 8, oy + ts * 6.5 + tiltY * ts * 8);
    lg.addColorStop(0, "#ffffff18"); lg.addColorStop(1, "#00000018"); c.fillStyle = lg; c.fillRect(ox, oy, ts * 9, ts * 13);   // the board catches the light as it tilts
    const open = berries === total;
    grid.forEach((r, y) => r.forEach((ch, x) => {
      const X = ox + (x + .5) * ts, Y = oy + (y + .5) * ts;
      if (ch === "b") { const bob = Math.sin(t * 3 + x + y) * ts * .03;
        c.fillStyle = "#0002"; c.beginPath(); c.ellipse(X, Y + ts * .2, ts * .2, ts * .07, 0, 0, TAU); c.fill();
        for (const [dx, dy] of [[-.1, .04], [.1, .02], [0, -.1]]) { c.fillStyle = "#4558c2"; c.beginPath(); c.arc(X + dx * ts, Y + dy * ts + bob, ts * .13, 0, TAU); c.fill(); c.fillStyle = "#ffffff80"; c.beginPath(); c.arc(X + dx * ts - ts * .04, Y + dy * ts + bob - ts * .04, ts * .035, 0, TAU); c.fill(); }
        c.fillStyle = "#5f8f33"; c.beginPath(); c.ellipse(X + ts * .06, Y - ts * .24 + bob, ts * .1, ts * .05, -.6, 0, TAU); c.fill(); }
      if (ch === "M") {
        if (open) { const pr = .5 + .5 * Math.sin(t * 4); c.strokeStyle = `rgba(242,201,76,${.35 + .4 * pr})`; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, ts * (.42 + .06 * pr), 0, TAU); c.stroke(); }
        c.fillStyle = "#0003"; c.beginPath(); c.ellipse(X, Y + ts * .32, ts * .3, ts * .08, 0, 0, TAU); c.fill();
        c.fillStyle = "#f6f1e4"; c.beginPath(); c.roundRect ? c.roundRect(X - ts * .09, Y - ts * .02, ts * .18, ts * .34, ts * .05) : c.rect(X - ts * .09, Y - ts * .02, ts * .18, ts * .34); c.fill();
        c.fillStyle = open ? "#d23a2c" : "#9a7e78"; c.beginPath(); c.ellipse(X, Y, ts * .38, ts * .27, 0, Math.PI, 0); c.closePath(); c.fill();
        c.fillStyle = open ? "#fff" : "#d8cfcc"; for (const [dx, dy, rr2] of [[-.18, -.08, .05], [0, -.18, .045], [.17, -.07, .04]]) { c.beginPath(); c.arc(X + dx * ts, Y + dy * ts, rr2 * ts, 0, TAU); c.fill(); }
        if (!open) { c.fillStyle = "#1b2418"; c.font = `${ts * .3}px sans-serif`; c.textAlign = "center"; c.fillText("🔒", X, Y + ts * .45); }
      }
    }));
    // Spencer, curled into a ball
    const s = fall > 0 ? fall / 0.7 : 1, X = ox + bx * ts, Y = oy + by * ts, r = R * ts * s, sq = 1 - squash * .18;
    squash = Math.max(0, squash - dt * 4);
    c.fillStyle = "#0004"; c.beginPath(); c.ellipse(X - tilt * ts * .12, Y + r * .55 - tiltY * ts * .08, r * 1.05, r * .55, 0, 0, TAU); c.fill();
    c.save(); c.translate(X, Y); if (fall > 0) c.rotate(t * 12); c.scale(1 / sq, sq);
    c.save(); c.rotate(spin);
    c.fillStyle = "#4a3220"; c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, rr2 = i % 2 ? r * 1.22 : r * .98; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath(); c.fill();
    c.fillStyle = "#6b4a2e"; c.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU + .15, rr2 = i % 2 ? r * 1.02 : r * .8; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath(); c.fill();
    c.fillStyle = "#ead2ab"; c.beginPath(); c.arc(r * .32, r * .1, r * .42, 0, TAU); c.fill();
    c.fillStyle = "#1d1712"; c.beginPath(); c.arc(r * .64, r * .2, r * .12, 0, TAU); c.fill(); c.beginPath(); c.arc(r * .32, -r * .08, r * .07, 0, TAU); c.fill();
    c.restore();
    const hl = c.createRadialGradient(-r * .35, -r * .45, 0, -r * .35, -r * .45, r * 1.1); hl.addColorStop(0, "#ffffff40"); hl.addColorStop(1, "#ffffff00"); c.fillStyle = hl; c.beginPath(); c.arc(0, 0, r * 1.15, 0, TAU); c.fill();
    c.restore();
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.dust) p.vy += 4 * dt; c.globalAlpha = clamp(p.life * 1.8, 0, 1) * (p.dust ? .6 : 1); c.fillStyle = p.col; c.beginPath(); c.arc(ox + p.x * ts, oy + p.y * ts, p.dust ? ts * .07 : ts * .06, 0, TAU); c.fill(); }
    parts = parts.filter(p => p.life > 0); c.globalAlpha = 1;
    // status line and banners
    chipAt(`garden ${lv + 1} of ${MAZES.length}`, ox, 22, "left"); chipAt(`🫐 ${berries}/${total}`, w / 2, 22, "center"); chipAt(`${Math.round(lt)} s`, ox + ts * 9, 22, "right");
    if (banner) { const a = clamp(banner.t * 3, 0, 1), y = oy + ts * 6.5; c.globalAlpha = a;
      c.fillStyle = "#1b2418e6"; const bw = Math.min(w - 40, 290), bh = banner.sub ? 74 : 52; c.beginPath(); c.roundRect ? c.roundRect(w / 2 - bw / 2, y - bh / 2, bw, bh, 18) : c.rect(w / 2 - bw / 2, y - bh / 2, bw, bh); c.fill();
      c.fillStyle = "#f6f1e4"; c.textAlign = "center"; c.font = "600 22px Fredoka, Nunito, sans-serif"; c.fillText(banner.txt, w / 2, y + (banner.sub ? -6 : 8));
      if (banner.sub) { c.font = "500 14px Fredoka, Nunito, sans-serif"; c.fillStyle = "#d8d2c2"; c.fillText(banner.sub, w / 2, y + 20); } c.globalAlpha = 1; }
    if (t < 5 && lv === 0 && !banner) hint(c, how("Tilt the hedgehog to roll Spencer. Berries first, then the mushroom.", "Drag to tilt the garden. Berries first, then the mushroom."), w, oy + ts * 12.6);
    SP.G.score = score; $("#g-score").textContent = score;
    SP.G.loop = requestAnimationFrame(frame);
  }
  EXT.roll.peek = () => ({lv, berries, total, bx, by, score, grid: grid.map(r => r.join(""))});
  EXT.roll.ctl = {warp: (x, y) => { bx = x; by = y; vx = vy = 0; }, level: n => { lv = n; load(); }};
  SP.G.loop = requestAnimationFrame(frame);
}
EXT.roll = {title: "Hoglet roll", icon: "i-ball", fx: () => MO.here() ? MO.fxPanel("roll") : "", wireFx: () => MO.wireFx("roll"),
  intro: () => `Spencer curls into a ball. ${how("Tilt the real hedgehog and the garden tilts with him.", "Drag to tilt the garden (the real hedgehog tilts it for real).")} Eat every blueberry and the mushroom opens: roll onto it. Six gardens, mind the holes!`,
  start: roll, stop: () => { if (roll.off) roll.off(); stopMotion(); }, reward: s => Math.round(s / 4)};

/* ===================== 4. Mirror me (v0.5.6 makeover: Simon says, with poses) =====================
   Owner: "improve the visuals and the mechanics of mirror me". Spencer shows a sequence of poses, each with its own colour
   and note; you repeat it from memory. With the real hedgehog: strike each pose and hold it a moment. Without him: tap the
   pose cards. Every round adds a pose; three mistakes and it's over. A small live 3D mirror shows what your hedgehog does. */
const POSES = [   // id, name, roll, pitch, note (Hz), colour, side|front view, angle of the drawing
  ["up", "Nose up", 0, 0.75, 392, "#4f86d6", "side", -38], ["down", "Nose down", 0, -0.75, 330, "#e0a21b", "side", 38],
  ["left", "Lean left", -0.7, 0, 262, "#4f8f2d", "front", -32], ["right", "Lean right", 0.7, 0, 523, "#d23a2c", "front", 32],
  ["tail", "On his tail", 0, 1.45, 659, "#9a5bd6", "side", -82], ["flip", "Upside down", Math.PI, 0, 196, "#2f9d9a", "side", 180]];
{ // v0.9.0 Spencer for Mirror me: from the side he's the one from the home screen, from the front the same coat (both in art.js)
  const side = `<g transform="translate(-1 32) scale(.62)">${SP.miniHog({}, "open", true).replace(/<ellipse cx="4" cy="2.500"[^>]*>/, "")}</g>`, front = `<g transform="translate(0 -8)">${window.SP_ART.hogFront()}</g>`;
  document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `<symbol id="i-hogside" viewBox="-60 -50 120 100" overflow="visible">${side}</symbol><symbol id="i-hogfront" viewBox="-60 -50 120 100" overflow="visible">${front}</symbol>`);
}
const mrCss = document.createElement("style");
mrCss.textContent = `.mr{position:absolute;inset:0 10px;display:flex;flex-direction:column;gap:10px}
.mr-stage{position:relative;flex:1;min-height:0;border-radius:22px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#fff7de,#e6efcf 55%,#cfe3b8);box-shadow:inset 0 -30px 60px #6f8b3333}
:root[data-theme=dark] .mr-stage{background:radial-gradient(circle at 50% 35%,#3a4a2e,#25331f 60%,#1b2617)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .mr-stage{background:radial-gradient(circle at 50% 35%,#3a4a2e,#25331f 60%,#1b2617)}}
.mr-hog{position:absolute;left:50%;top:52%;width:min(62%,250px);aspect-ratio:1.2;transform:translate(-50%,-50%)}
.mr-hog svg{position:absolute;inset:0;width:100%;height:100%;transition:transform .38s cubic-bezier(.3,1.4,.5,1),opacity .2s;overflow:visible}
.mr-ground{position:absolute;left:50%;top:78%;width:86%;height:11%;transform:translateX(-50%);border-radius:50%;background:#6f8b3355}
.mr-say{position:absolute;top:14px;left:12px;right:12px;text-align:center;font:600 22px/1.2 Fredoka,sans-serif;color:var(--ink);text-shadow:0 1px 0 #fff8}
.mr-say small{display:block;font:500 14px Fredoka,sans-serif;color:var(--soft);margin-top:4px}
.mr-hearts{position:absolute;top:14px;left:14px;font-size:18px;letter-spacing:2px;color:#e0475f}.mr-round{position:absolute;top:14px;right:14px;font:600 14px Fredoka,sans-serif;background:#1b2418cc;color:#f6f1e4;padding:4px 10px;border-radius:12px}
.mr-me{position:absolute;right:10px;bottom:10px;width:118px;height:118px;border-radius:50%;overflow:hidden;background:#fffdf6aa;box-shadow:0 2px 10px #0003;display:none}
.mr-me.on{display:block}.mr-me span{position:absolute;bottom:6px;left:0;right:0;text-align:center;font:600 11px Fredoka,sans-serif;color:#2b2418}
.mr-seq{display:flex;gap:6px;justify-content:center;min-height:16px}.mr-seq i{width:14px;height:14px;border-radius:50%;background:var(--line);transition:transform .15s,background .15s}.mr-seq i.ok{transform:scale(1.15)}
.mr-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-bottom:6px}
.mr-card{position:relative;min-height:84px;border-radius:18px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:600 13px Fredoka,sans-serif;color:#fff;background:var(--c);opacity:.72;box-shadow:0 4px 0 color-mix(in srgb,var(--c) 60%,#000);transition:transform .12s,opacity .12s,box-shadow .12s,filter .12s;touch-action:manipulation}
.mr-card svg{width:46px;height:38px;overflow:visible}.mr-card.lit{opacity:1;transform:translateY(-3px) scale(1.06);filter:brightness(1.12);box-shadow:0 7px 0 color-mix(in srgb,var(--c) 60%,#000),0 0 22px var(--c)}
.mr-card:disabled{opacity:.3;filter:grayscale(.7)}.mr-card.hold::after{content:"";position:absolute;left:10%;right:10%;bottom:6px;height:4px;border-radius:3px;background:#fff;transform-origin:left;transform:scaleX(var(--k,0))}
.mr-shake{animation:mrShake .4s}@keyframes mrShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`;
document.head.appendChild(mrCss);
const poseUse = id => `<use href="#${id}" x="-60" y="-50" width="120" height="100"/>`;
const poseIcon = P => `<svg viewBox="-60 -50 120 100"><g transform="${P[0] === "flip" ? "scale(1,-1)" : `rotate(${P[7]})`}">${poseUse(P[6] === "front" ? "i-hogfront" : "i-hogside")}</g></svg>`;
function mirror() {
  want(true); keySim("turn");
  const stage = $("#mr-stage"), say = $("#mr-say"), side = $("#mr-side"), front = $("#mr-front"), cards = $("#mr-cards"), seqEl = $("#mr-seq"), me = $("#mr-me");
  const on = () => SP.G.on && stage.isConnected;   // v0.9.0: a timer of this game used to run on into the next one
  let seq = [], phase = "intro", step = 0, hearts = 3, round = 0, showT = 0, idle = 0, held = "", holdT = 0, armed = true, t = 0, last = performance.now(), r3 = false, meSized = false;
  const avail = () => POSES.filter((P, i) => i < (round < 3 ? 4 : round < 5 ? 5 : 6));
  cards.innerHTML = POSES.map((P, i) => `<button class="mr-card" data-p="${i}" style="--c:${P[5]}">${poseIcon(P)}${P[1]}</button>`).join("");
  const cardEls = [...cards.children];
  const enableCards = () => cardEls.forEach((b, i) => { b.disabled = i >= avail().length; });
  const showPose = (i, lit = true) => {   // the big Spencer strikes a pose; its card lights up and sings its note
    const P = i < 0 ? null : POSES[i];
    side.style.opacity = !P || P[6] === "side" ? 1 : 0; front.style.opacity = P && P[6] === "front" ? 1 : 0;
    const tr = P ? (P[0] === "flip" ? "scaleY(-1)" : `rotate(${P[7]}deg)`) : "none";
    (P && P[6] === "front" ? front : side).style.transform = tr; if (!P || P[6] === "front") side.style.transform = "none"; if (!P || P[6] === "side") front.style.transform = "none";
    cardEls.forEach((b, k) => b.classList.toggle("lit", lit && k === i));
    if (P && lit) { SP.tone(P[4], P[4], .32, "triangle", .14); SP.tone(P[4] * 2, P[4] * 2, .2, "sine", .04); }
  };
  const dots = () => { seqEl.innerHTML = seq.map((_, k) => `<i class="${phase === "play" && k < step ? "ok" : ""}" style="${phase === "play" && k < step ? `background:${POSES[seq[k]][5]}` : ""}"></i>`).join(""); };
  const head = (a, b) => { say.innerHTML = `${a}${b ? `<small>${b}</small>` : ""}`; };
  const stats = () => { $("#mr-hearts").textContent = "♥".repeat(hearts) + "♡".repeat(3 - hearts); $("#mr-round").textContent = `round ${round + 1}`; };
  function nextRound() {
    const av = avail(); let p; do p = Math.floor(Math.random() * av.length); while (seq.length && p === seq[seq.length - 1]);
    seq.push(p); enableCards(); show();
  }
  function show() { phase = "show"; step = 0; showT = -0.6; dots(); stats(); head("Watch Spencer…", `${seq.length} pose${seq.length > 1 ? "s" : ""}`); showPose(-1, false); }
  function play() { phase = "play"; step = 0; idle = 0; armed = true; dots(); showPose(-1, false);
    head("Your turn!", MO.here() ? "Strike each pose with the hedgehog and hold it, or tap the cards" : "Tap the poses in the same order"); }
  function input(i) {
    if (phase !== "play") return;
    idle = 0; showPose(i);
    if (i === seq[step]) {
      step++; dots(); setTimeout(() => { if (phase === "play") cardEls[i].classList.remove("lit"); }, 260);
      if (step === seq.length) { round++; SP.G.score = round; $("#g-score").textContent = round; phase = "won"; SP.SND.coin(); SP.blush(); MO.cue && MO.cue("coin");
        head(["Perfect!", "Brilliant!", "Spot on!", "Yes!"][round % 4], `${seq.length} in a row`); setTimeout(() => { if (on()) nextRound(); }, 1100); }
    } else {
      hearts--; stats(); SP.SND.no(); MO.cue && MO.cue("oops"); stage.classList.remove("mr-shake"); void stage.offsetWidth; stage.classList.add("mr-shake");
      phase = "oops"; head("Oops!", hearts ? `That was ${POSES[i][1].toLowerCase()}. Watch again.` : "Out of hearts");
      setTimeout(() => { if (!on()) return; if (hearts <= 0) return SP.endGame(); show(); }, 1300);
    }
  }
  cardEls.forEach((b, i) => b.onclick = () => input(i));
  // the real hedgehog: which pose is he holding?
  const ang = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
  const posed = () => { for (let i = 0; i < avail().length; i++) { const P = POSES[i], e = euler(P[2], P[3], MO.yaw); if (ang(e.F, MO.F) < 0.5 && ang(e.U, MO.U) < 0.55) return i; } return -1; };
  three().then(() => { if (!on()) return; r3 = true; const box = $("#mm"); attach3D(box); R3.ghost.visible = false; touchSim(R3.renderer.domElement, "turn"); }).catch(() => {});
  function frame(now) {
    if (!on()) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (phase === "show") {
      showT += dt; const per = Math.max(.55, .95 - round * .03), k = Math.floor(showT / per);
      if (showT >= 0 && k < seq.length) { const into = showT - k * per; if (into < dt + .001 || (step !== k + 1)) { step = k + 1; showPose(seq[k]); } else if (into > per * .78) showPose(seq[k], false); }
      if (k >= seq.length) play();
    }
    if (phase === "play") {
      idle += dt; if (idle > 12) show();   // forgot? Spencer shows it once more
      if (live()) {
        const i = posed();
        if (i !== held) { held = i; holdT = 0; if (i < 0) armed = true; }
        else if (i >= 0) { holdT += dt; cardEls.forEach((b, k) => { b.classList.toggle("hold", k === i && armed); if (k === i) b.style.setProperty("--k", Math.min(1, holdT / .45)); });
          if (armed && holdT >= .45) { armed = false; input(i); } }
        if (held < 0 || !armed) cardEls.forEach(b => b.classList.remove("hold"));
      }
    }
    const L = live(); me.classList.toggle("on", L && r3);
    if (L && r3 && !meSized) { meSized = true; attach3D($("#mm")); }   // it was measured while hidden
    if (L && r3) { pose(R3.hog, MO.F, MO.L, MO.U, yawRef()); R3.renderer.render(R3.scene, R3.cam); const i = posed(); $("#mr-me-t").textContent = i >= 0 ? POSES[i][1] : "you"; }
    SP.G.loop = requestAnimationFrame(frame);
  }
  stats(); head("Mirror me", "Remember Spencer's poses"); showPose(-1, false); enableCards();
  setTimeout(() => { if (on()) nextRound(); }, 900);
  EXT.mirror.peek = () => ({phase, seq: seq.slice(), step, hearts, round});
  SP.G.loop = requestAnimationFrame(frame);
}
EXT.mirror = {title: "Mirror me", icon: "i-mirror",
  html: `<div class="mr"><div class="mr-stage" id="mr-stage"><div class="mr-hog"><div class="mr-ground"></div><svg id="mr-side" viewBox="-60 -50 120 100">${poseUse("i-hogside")}</svg><svg id="mr-front" viewBox="-60 -50 120 100" style="opacity:0">${poseUse("i-hogfront")}</svg></div>
    <div class="mr-say" id="mr-say"></div><div class="mr-hearts" id="mr-hearts"></div><div class="mr-round" id="mr-round"></div><div class="mr-me" id="mr-me"><div id="mm" style="position:absolute;inset:0"></div><span id="mr-me-t">you</span></div></div>
    <div class="mr-seq" id="mr-seq"></div><div class="mr-cards" id="mr-cards"></div></div>`,
  intro: () => `Spencer strikes a few poses, each with its own colour and note. Copy them in the same order ${how("with the real hedgehog: strike each pose and hold it a moment (tapping the cards works too)", "by tapping the pose cards (or with the real hedgehog, when it's connected)")}. Every round adds one. Three mistakes and it's over.`,
  start: mirror, stop: () => { stopMotion(); if (R3) R3.ghost.visible = false; }, reward: s => s * 4};

/* ===================== 5. Nut sorter (v0.5) =====================
   Almonds, cashews and pistachios lie mixed on the tray. Tilt the hedgehog to move the paw, hold the nose to grab
   (the cheeks glow in the nut's colour), let go over the right bowl. Touch: press and drag; keys: arrows + hold space.
   The hedgehog: hover tick over a nut, grab (cheeks = nut colour), drop, coin on a right bowl, oops on a wrong one. */
const NUTS = {
  almond: {name: "almonds", col: "#a8682f", hex: "a0602a"},
  cashew: {name: "cashews", col: "#efd6a2", hex: "f0c878"},
  pista: {name: "pistachios", col: "#c9b48a", hex: "58c030"},
};
function drawNut(c, kind, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.shadowColor = "#0004"; c.shadowBlur = 4; c.shadowOffsetY = 2;
  if (kind === "almond") {
    c.fillStyle = "#a8682f"; c.beginPath(); c.moveTo(0, -1.15); c.bezierCurveTo(0.75, -0.6, 0.7, 0.8, 0, 1); c.bezierCurveTo(-0.7, 0.8, -0.75, -0.6, 0, -1.15); c.fill();
    c.shadowColor = "transparent"; c.strokeStyle = "#7d4a1f"; c.lineWidth = 0.07;
    for (const k of [-0.25, 0, 0.25]) { c.beginPath(); c.moveTo(k * 0.8, -0.7); c.quadraticCurveTo(k * 1.4, 0.1, k * 0.8, 0.75); c.stroke(); }
  } else if (kind === "cashew") {
    // a fat kidney: a thick curved stroke with round ends, plus a soft highlight
    c.strokeStyle = "#efd6a2"; c.lineCap = "round"; c.lineWidth = 0.62; c.beginPath(); c.arc(0, -0.25, 0.62, Math.PI * 0.95, Math.PI * 2.05, true); c.stroke();
    c.shadowColor = "transparent"; c.strokeStyle = "#fbebc9"; c.lineWidth = 0.16; c.beginPath(); c.arc(0, -0.25, 0.75, Math.PI * 0.3, Math.PI * 0.7); c.stroke();
  } else {
    c.fillStyle = "#d8c49a"; c.beginPath(); c.ellipse(0, 0, 0.72, 1, 0, 0, TAU); c.fill();
    c.shadowColor = "transparent"; c.fillStyle = "#7fa83a"; c.beginPath(); c.ellipse(0.05, -0.05, 0.26, 0.72, 0.1, 0, TAU); c.fill();
    c.fillStyle = "#5d8a26"; c.beginPath(); c.ellipse(0.08, -0.1, 0.12, 0.45, 0.1, 0, TAU); c.fill();
  }
  c.restore();
}
function nuts() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "nuts";
  const KINDS = Object.keys(NUTS), TIME = 60, r = Math.min(w, h) * 0.045;
  const bowls = KINDS.map((k, i) => ({k, x: w * (0.2 + i * 0.3), y: h * 0.2, rx: w * 0.13, n: 0}));
  let pile = [], held = null, px = w / 2, py = h * 0.62, t = 0, score = 0, streak = 0, last = performance.now(), hoverId = -1, lastHover = 0;
  let grabbing = false, fx = [], roll0 = MO.roll, pitch0 = MO.pitch, id = 0;
  const fxX = MO.oneEuro(1.2, 0.6), fxY = MO.oneEuro(1.2, 0.6);
  const quiet = () => MO.hogSound();      // the hedgehog makes the sound: the phone stays quiet (no echo)
  const add = () => {     // a free spot on the tray (a few tries), so nuts don't pile on top of each other
    const k = KINDS[Math.floor(Math.random() * 3)]; let x, y;
    for (let i = 0; i < 12; i++) { x = w * (0.14 + Math.random() * 0.72); y = h * (0.5 + Math.random() * 0.36); if (pile.every(n => Math.hypot(n.x - x, n.y - y) > r * 2.6)) break; }
    pile.push({id: id++, k, x, y, rot: Math.random() * TAU, pop: 1});
  };
  for (let i = 0; i < 9; i++) add();
  const near = () => { let best = null, bd = r * 1.5; for (const n of pile) { const d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; best = n; } } return best; };
  /* v0.6.6 hedgehog help, kept small on purpose (owner: it could also grab the wrong nut quicker, or drop it in the wrong
     bowl). So it never guesses: the grab takes the nut the paw was resting on just before the press (the press wobble can
     slide the paw onto a neighbour), and only the RIGHT bowl gets a slightly bigger, slightly sticky drop zone. A wrong
     bowl keeps its normal size, so a mistake is still a mistake. */
  let lastHv = null, lastHvT = -9, overRightT = -9;
  const rightBowl = () => held && bowls.find(b => b.k === held.k);
  const inBowl = (b, k = 1) => Math.abs(px - b.x) < b.rx * k && Math.abs(py - b.y) < h * 0.11 * k;
  function grab() {
    if (held || !SP.G.on) return; grabbing = true;
    let n = near();
    if (live() && lastHv && t - lastHvT < 0.35 && pile.includes(lastHv) && Math.hypot(lastHv.x - px, lastHv.y - py) < r * 2.4) n = lastHv;
    if (!n) { MO.cue("tick"); return; }
    held = n; pile = pile.filter(q => q !== n);
    MO.cue("grab", NUTS[n.k].hex); if (!quiet()) SP.tone(520, 760, .06, "triangle", .12);
  }
  function drop() {
    grabbing = false; if (!held) return;
    const n = held, rb = rightBowl(); held = null;
    const b = live() && rb && (inBowl(rb, 1.3) || t - overRightT < 0.3) ? rb : bowls.find(b => inBowl(b));
    if (!b) { n.x = px; n.y = py; n.pop = 1; pile.push(n); MO.cue("drop"); if (!quiet()) SP.tone(300, 220, .06, "sine", .1); return; }
    if (b.k === n.k) {
      streak++; const pts = 10 + Math.min(10, (streak - 1) * 2); score += pts; b.n++;
      fx.push({x: b.x, y: b.y - h * 0.06, txt: "+" + pts, t: 0, good: true});
      MO.cue("drop"); setTimeout(() => MO.cue("coin"), 120); if (!quiet()) SP.SND.coin();
      if (streak % 5 === 0) { SP.blush(); MO.cue("sparkle"); }
    } else {
      streak = 0; score = Math.max(0, score - 5);
      fx.push({x: b.x, y: b.y - h * 0.06, txt: `that's ${NUTS[n.k].name}!`, t: 0, good: false});
      MO.cue("hold", "off"); MO.cue("oops"); if (!quiet()) SP.SND.no();   // cheeks back to normal, then the "oops"
      n.x = b.x; n.y = h * 0.5; n.pop = 1; pile.push(n);     // it bounces back onto the tray
      return;
    }
    add();
  }
  MO.h.noseDown = grab; MO.h.noseUp = drop;
  EXT.nuts.ctl = {paw: (x, y) => { px = x; py = y; }, grab, drop, r, h, t: () => t};
  EXT.nuts.peek = () => ({pile: pile.map(n => ({k: n.k, x: n.x, y: n.y})), bowls: bowls.map(b => ({k: b.k, x: b.x, y: b.y, n: b.n})), score, streak, held: !!held});   // for tests
  // touch: press = paw there + grab, drag = move, let go = drop. Keys: arrows move, space held = grab
  let touchOn = false;
  const at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (live()) { roll0 = MO.roll; pitch0 = MO.pitch; SP.toast("Centred: hold her like this to aim at the middle."); return; } touchOn = true; [px, py] = at(e); grab(); };
  cv.onpointermove = e => { if (touchOn) [px, py] = at(e); };
  cv.onpointerup = cv.onpointercancel = () => { if (!touchOn) return; touchOn = false; drop(); };
  const keys = {};
  SP.G.key = e => { if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault(); if (keys[e.key]) return; keys[e.key] = true; if (e.key === " ") grab(); };
  SP.G.keyup = e => { keys[e.key] = false; if (e.key === " ") drop(); };
  function frame(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (live()) {     // tilt = where the paw is (not how fast it moves): ±0.5 rad covers the screen
      const ks = MO.sens("nuts"), ax = clamp((MO.roll - roll0) * ks / 0.5, -1, 1), ay = clamp((MO.pitch - pitch0) * ks / 0.45, -1, 1);
      px = w / 2 + fxX.f(ax, now / 1000) * w * 0.46; py = h * 0.55 + fxY.f(ay, now / 1000) * h * 0.42;
      const rb = rightBowl(); if (rb && inBowl(rb, 1.3)) { px += (rb.x - px) * 0.25; py += (rb.y - py) * 0.25; overRightT = t; }   // a gentle pull into the right bowl only
    } else if (!touchOn) {
      px = clamp(px + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * w * 0.8 * dt, 10, w - 10);
      py = clamp(py + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * h * 0.8 * dt, 10, h - 10);
    }
    const hv = held ? null : near(); if (hv) { lastHv = hv; lastHvT = t; }
    if (hv && hv.id !== hoverId && now - lastHover > 250) { MO.cue("hover"); lastHover = now; }
    hoverId = hv ? hv.id : -1;
    // draw: wooden table, tray, bowls
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#c99a62"); g.addColorStop(1, "#a8774a"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#0000000f"; for (let i = 0; i < 9; i++) c.fillRect(0, h * i / 9, w, 2);
    c.fillStyle = "#e9dcc2"; c.beginPath(); c.roundRect(w * 0.06, h * 0.42, w * 0.88, h * 0.5, 18); c.fill();
    c.strokeStyle = "#c9b896"; c.lineWidth = 3; c.stroke();
    for (const b of bowls) {
      const over = held && (inBowl(b) || (live() && b === rightBowl() && inBowl(b, 1.3)));
      const by = b.y + h * 0.03, bg = c.createLinearGradient(0, by, 0, by + h * 0.07);
      bg.addColorStop(0, over ? "#a56c38" : "#93602f"); bg.addColorStop(1, "#5e3a1a");
      c.fillStyle = bg; c.beginPath(); c.ellipse(b.x, by, b.rx, h * 0.07, 0, 0, Math.PI); c.fill();
      c.fillStyle = "#6e4522"; c.beginPath(); c.ellipse(b.x, by, b.rx, h * 0.028, 0, 0, TAU); c.fill();
      c.strokeStyle = "#c08a52"; c.lineWidth = 3; c.stroke();
      for (let i = 0; i < Math.min(b.n, 9); i++) drawNut(c, b.k, b.x + (i % 5 - 2) * b.rx * 0.32, b.y + h * 0.025 - Math.floor(i / 5) * r * 0.5, r * 0.55, i * 1.7);
      if (over) { c.strokeStyle = "#ffe38a"; c.lineWidth = 3; c.beginPath(); c.ellipse(b.x, b.y + h * 0.03, b.rx + 4, h * 0.035, 0, 0, TAU); c.stroke(); }
      drawNut(c, b.k, b.x, b.y - h * 0.045, r * 0.7, 0.3);
      hud(c, NUTS[b.k].name, b.x, b.y + h * 0.13, "center", 13);
    }
    for (const n of pile) { if (n.pop > 0) n.pop = Math.max(0, n.pop - dt * 3); const s = r * (1 + n.pop * 0.3 + (n === hv ? 0.15 : 0)); drawNut(c, n.k, n.x, n.y, s, n.rot); }
    if (hv) { c.strokeStyle = "#fff8"; c.lineWidth = 2; c.beginPath(); c.arc(hv.x, hv.y, r * 1.45, 0, TAU); c.stroke(); }
    // the paw: Spencer's little paw, fingers closed while holding
    if (held) drawNut(c, held.k, px, py + r * 0.6, r, held.rot);
    c.save(); c.translate(px, py); c.fillStyle = "#6b4a32"; c.beginPath(); c.ellipse(0, -r * 0.2, r * 0.75, r * 0.6, 0, 0, TAU); c.fill();
    c.fillStyle = "#e6c9a0"; const cl = held || grabbing ? 0.35 : 0.6;
    for (const k of [-1, 0, 1]) { c.beginPath(); c.ellipse(k * r * cl, r * 0.35, r * 0.2, r * 0.28, 0, 0, TAU); c.fill(); }
    c.restore();
    fx = fx.filter(f => (f.t += dt) < 1.1);
    for (const f of fx) { c.globalAlpha = 1 - f.t / 1.1; hud(c, f.txt, f.x, f.y - f.t * 30, "center", f.good ? 20 : 14); c.globalAlpha = 1; }
    chip(c, `${Math.max(0, Math.ceil(TIME - t))} s${streak > 1 ? ` · streak ${streak}` : ""}`, w / 2, h * 0.37, "center");
    if (t < 5) hint(c, how("Tilt to move the paw. Hold the nose to grab, let go over the right bowl. Tap the screen to re-centre.", "Press on a nut, drag it to its bowl, let go."), w, h * 0.97);
    SP.G.score = score; $("#g-score").textContent = score;
    if (t >= TIME) { MO.cue("stop"); return SP.endGame(); }
    SP.G.loop = requestAnimationFrame(frame);
  }
  SP.G.loop = requestAnimationFrame(frame);
}
EXT.nuts = {title: "Nut sorter", icon: "i-nut", fx: () => MO.here() ? MO.fxPanel("nuts") : "", wireFx: () => MO.wireFx("nuts"),
  intro: () => `Almonds, cashews and pistachios got all mixed up! ${how("Tilt the hedgehog to move Spencer's paw, hold his nose to grab a nut (his cheeks glow in its colour) and let go over the right bowl.", "Press on a nut, drag it to the right bowl and let go.")} 60 seconds: a streak of right ones scores more.`,
  start: nuts, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => Math.round(s / 5)};

/* ===================== 6. Bowling + 7. Mini golf (v0.5: shared swing) =====================
   The hedgehog swings like a ball or a putter. Firmware 0.4.0+ sends "sw:<°/s>:<axis>" when a swing lets go (it drops to half
   its peak) and plays the whoosh / click itself at once; the app turns the speed into power. Touch: a quick swipe. */
const swingPower = dps => clamp((dps - 200) / 1100, 0.08, 1);       // her swings: ~230 (gentle) … ~1700 °/s (wild)
function swipeIn(cv, onSwipe, onMove) {      // touch stand-in: press, drag, let go; a quick flick = a throw / putt
  let pts = [];
  const at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top, performance.now()]; };
  cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts = [at(e)]; if (onMove) onMove(pts[0], pts[0], true); };
  cv.onpointermove = e => { if (!pts.length) return; const p = at(e); pts.push(p); if (pts.length > 8) pts.shift(); if (onMove) onMove(pts[0], p, false); };
  cv.onpointerup = cv.onpointercancel = e => { if (!pts.length) return; const p = at(e), q = pts[0]; pts = []; onSwipe(q, p); };
}

/* v0.5.4 (owner: the swing was too sensitive for bowling + golf and a hard swing moved the set-up): with the hedgehog these
   two only shoot on a nose press. A power bar goes up and down; press when it's where you want it. Swings do nothing. */
const meterP = t => { const f = (t / 1.5) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };      // 0 → 1 → 0 every 1.5 s
function drawMeter(c, x, y, hh, p, label) {
  c.fillStyle = "#0007"; c.beginPath(); c.roundRect(x - 13, y - 6, 26, hh + 12, 13); c.fill();
  const g = c.createLinearGradient(0, y + hh, 0, y); g.addColorStop(0, "#6fbf4a"); g.addColorStop(0.6, "#f2c94c"); g.addColorStop(1, "#e0452c");
  c.fillStyle = g; c.beginPath(); c.roundRect(x - 7, y + hh * (1 - p), 14, hh * p, 7); c.fill();
  c.fillStyle = "#fff"; c.fillRect(x - 11, y + hh * (1 - p) - 1.5, 22, 3);
  if (label) hud(c, label, x, y + hh + 24, "center", 12);
}

function bowling() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "";   // v0.5.4: no swing reflex on the hedgehog
  const FRAMES = 5, LANE = 18, BR = 0.2, PR = 0.12;
  const PINS = [[0, 15.5], [-0.29, 15.95], [0.29, 15.95], [-0.58, 16.4], [0, 16.4], [0.58, 16.4], [-0.87, 16.85], [-0.29, 16.85], [0.29, 16.85], [0.87, 16.85]];
  let pins, ball = null, frame = 0, roll = 0, first = 0, score = 0, rolls = [], msg = "", msgT = 0, aimX = 0, aimA = 0, last = performance.now(), roll0 = MO.roll, wait = 0;
  let phase = "pos", meterT0 = 0;   // with the hedgehog: pos (tilt = step) → nose → angle (tilt = turn) → nose → power (bar) → nose = throw
  // v0.5.4 duel: frames take turns; while it's the other one's turn their lane is shown live (BD.remote) and nothing here throws
  const BD = window.SPENCER_DUEL && window.SPENCER_DUEL.bowl, watching = () => BD && !BD.myTurn; let snapT = 0;
  const fxA = MO.oneEuro(1.2, 0.6), quiet = () => MO.hogSound(), posH = MO.track(), angH = MO.track();
  const rack = () => { pins = PINS.map(([x, z]) => ({x, z, vx: 0, vz: 0, down: false, x0: x, z0: z, fall: 0})); };
  rack();
  const standing = () => pins.filter(p => !p.down).length;
  function throwBall(power, angle) {
    if (ball || wait > 0 || !SP.G.on || watching()) return;
    const v = 7 + power * 9;
    ball = {x: aimX, z: 0.6, vx: Math.sin(angle) * v, vz: Math.cos(angle) * v, gut: false, hit: false, t: 0, hog: live()};
    if (!quiet()) SP.tone(160, 120, .5, "triangle", .1);
  }
  MO.h.noseDown = () => {
    if (ball || wait > 0 || watching()) return;
    const tn = performance.now() / 1000;   // v0.6.6: lock what the tilt said just before the press, not the press wobble
    if (phase === "pos") { aimX = posH.steady(tn, aimX); phase = "angle"; roll0 = MO.roll; if (!quiet()) SP.tone(660, 660, .05, "sine", .06); }
    else if (phase === "angle") { aimA = angH.steady(tn, aimA); phase = "power"; meterT0 = performance.now(); if (!quiet()) SP.tone(880, 880, .05, "sine", .06); }
    else { throwBall(Math.max(0.08, meterP(Math.max(0, (performance.now() - meterT0) / 1000 - MO.lag()))), aimA); phase = "pos"; roll0 = MO.roll; }   // the bar where it was when she pressed
  };
  swipeIn(cv, (a, b) => {
    const dy = a[1] - b[1], dt = Math.max(30, b[2] - a[2]);
    if (live()) { roll0 = MO.roll; return; }
    if (dy < 30) return;
    throwBall(clamp(dy / dt / 2.2, 0.08, 1), clamp(Math.atan2(b[0] - a[0], dy) * 0.35, -0.12, 0.12));
  }, (a, p, down) => { if (!live() && down) aimX = clamp((p[0] / w - 0.5) * 2.2, -0.85, 0.85); });
  SP.G.key = e => { if (e.key === "ArrowLeft") aimX = clamp(aimX - 0.1, -0.85, 0.85); if (e.key === "ArrowRight") aimX = clamp(aimX + 0.1, -0.85, 0.85); if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); throwBall(0.6, 0); } };
  // perspective: z (0 = foul line … 18 = pins) -> screen
  const K = 0.085, P = (x, z) => { const s = 1 / (1 + z * K), s1 = 1 / (1 + (LANE + 1.5) * K), y = h * 0.14 + (h * 0.86 - h * 0.14) * (s - s1) / (1 - s1); return [w / 2 + x * w * 0.4 * s, y, s]; };
  function endRoll() {
    const down = pins.filter(p => p.down).length - (roll === 1 ? first : 0);
    let pts = down, txt = down ? `${down} pin${down > 1 ? "s" : ""}` : (ball && ball.gut ? "gutter ball" : "missed");
    if (roll === 0 && down === 10) { pts += 10; txt = "STRIKE!"; MO.cue("strike"); SP.blush(); SP.moment && SP.moment("strike"); if (!quiet()) SP.SND.level(); }
    else if (roll === 1 && first + down === 10) { pts += 5; txt = "spare!"; MO.cue("hole"); if (!quiet()) SP.SND.coin(); }
    else if (!down) MO.cue("oops");
    score += pts; rolls.push(txt); msg = txt; msgT = 1.6; ball = null;
    if (roll === 0 && down < 10) { first = down; roll = 1; pins.forEach(p => { if (p.down) p.gone = true; }); }
    else { roll = 0; first = 0; frame++;
      if (BD) BD.turnDone(frame, score, rolls, frame >= FRAMES);   // the duel decides when the game ends (after both have bowled)
      if (frame >= FRAMES) { wait = 99; if (!BD) setTimeout(() => SP.G.on && SP.endGame(), 1400); return; } wait = 1.2; setTimeout(rack, 900); }
    wait = Math.max(wait, 0.9);
  }
  function step(dt) {
    if (ball) {
      ball.t += dt; ball.x += ball.vx * dt; ball.z += ball.vz * dt;
      // v0.6.6 soft bumpers with the hedgehog: a ball drifting out over the last strip before the gutter is eased back a bit
      // (it can still go in the gutter; it just has to really mean it)
      if (ball.hog && !ball.gut && !ball.hit && ball.z < 14 && Math.abs(ball.x) > 0.68 && Math.sign(ball.vx) === Math.sign(ball.x)) ball.vx -= Math.sign(ball.x) * 1.7 * dt;
      if (!ball.gut && Math.abs(ball.x) > 1) { ball.gut = true; ball.x = Math.sign(ball.x) * 1.08; ball.vx = 0; if (!quiet()) SP.tone(200, 140, .3, "sawtooth", .05); }
      if (!ball.gut) for (const p of pins) {
        if (p.gone) continue;
        const dx = p.x - ball.x, dz = p.z - ball.z, d = Math.hypot(dx, dz);
        if (d < BR + PR && d > 0) {
          const nx = dx / d, nz = dz / d, rel = (ball.vx - p.vx) * nx + (ball.vz - p.vz) * nz;
          if (rel > 0) { const m = 2 * rel / (1 + 0.25); p.vx += nx * m; p.vz += nz * m; ball.vx -= nx * m * 0.25; ball.vz -= nz * m * 0.25; }
          if (!ball.hit) { ball.hit = true; MO.cue("pins"); if (!quiet()) SP.SND.eat(); }
        }
      }
      if (ball.z > LANE + 1.5 || ball.t > 6) { ball.done = (ball.done || 0) + dt; }
    }
    for (const p of pins) {                         // pins knock each other, slide, and fall once they move
      if (p.gone) continue;
      p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - 2.5 * dt; p.vz *= 1 - 2.5 * dt;
      if (!p.down && (Math.hypot(p.vx, p.vz) > 0.6 || Math.hypot(p.x - p.x0, p.z - p.z0) > 0.12)) p.down = true;
      if (p.down) p.fall = Math.min(1, p.fall + dt * 4);
      for (const q of pins) {
        if (q === p || q.gone) continue;
        const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (d < PR * 2 && d > 0) { const nx = dx / d, nz = dz / d, rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (rel > 0) { p.vx -= nx * rel; p.vz -= nz * rel; q.vx += nx * rel; q.vz += nz * rel; } }
      }
      if (Math.abs(p.x) > 1.1) p.gone = p.down = true;
    }
    if (ball && ball.done > 0.9) endRoll();
  }
  function draw() {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2b2140"); g.addColorStop(1, "#4a3a6a"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const [a1, y1] = P(-1.12, 0), [a2] = P(1.12, 0), [b1, y2] = P(-1.12, LANE + 1.5), [b2] = P(1.12, LANE + 1.5);
    c.fillStyle = "#2a2a2a"; c.beginPath(); c.moveTo(a1 - 14, y1); c.lineTo(a2 + 14, y1); c.lineTo(b2 + 4, y2); c.lineTo(b1 - 4, y2); c.fill();
    const [l1] = P(-1, 0), [l2] = P(1, 0), [m1] = P(-1, LANE + 1.5), [m2] = P(1, LANE + 1.5);
    const lg = c.createLinearGradient(0, y2, 0, y1); lg.addColorStop(0, "#c99a5f"); lg.addColorStop(1, "#e7c08a"); c.fillStyle = lg;
    c.beginPath(); c.moveTo(l1, y1); c.lineTo(l2, y1); c.lineTo(m2, y2); c.lineTo(m1, y2); c.fill();
    c.strokeStyle = "#0000001a"; c.lineWidth = 1; for (let i = -4; i <= 4; i++) { const [x0, yy0] = P(i * 0.22, 0), [x1, yy1] = P(i * 0.22, LANE + 1.5); c.beginPath(); c.moveTo(x0, yy0); c.lineTo(x1, yy1); c.stroke(); }
    for (let i = -2; i <= 2; i++) { const [x, y, s] = P(i * 0.3, 4.5); c.fillStyle = "#8a4b1e"; c.beginPath(); c.moveTo(x, y - 7 * s); c.lineTo(x + 5 * s, y + 4 * s); c.lineTo(x - 5 * s, y + 4 * s); c.fill(); }   // aiming arrows
    const [fx0, fy] = P(-1, 0.6), [fx1] = P(1, 0.6); c.strokeStyle = "#b03020"; c.lineWidth = 2; c.beginPath(); c.moveTo(fx0, fy); c.lineTo(fx1, fy); c.stroke();
    // pins (far first), the ball in between by depth
    const R = watching() && BD.remote, showPins = R ? R.pins.map(([x, z, fall, sg]) => ({x, z, fall, vx: sg})) : pins.filter(p => !p.gone);
    const objs = showPins.map(p => ({z: p.z, d: () => {
      const [x, y, s] = P(p.x, p.z), ph = 64 * s, pw = 15 * s;
      c.save(); c.translate(x, y); c.rotate(p.fall * 1.35 * (p.vx >= 0 ? 1 : -1)); c.globalAlpha = 1 - p.fall * 0.35;
      c.fillStyle = "#fffdf6"; c.beginPath(); c.moveTo(0, -ph); c.bezierCurveTo(pw * 0.9, -ph, pw * 0.5, -ph * 0.62, pw * 0.42, -ph * 0.55); c.bezierCurveTo(pw * 1.2, -ph * 0.35, pw * 1.1, 0, 0, 0); c.bezierCurveTo(-pw * 1.1, 0, -pw * 1.2, -ph * 0.35, -pw * 0.42, -ph * 0.55); c.bezierCurveTo(-pw * 0.5, -ph * 0.62, -pw * 0.9, -ph, 0, -ph); c.fill();
      c.fillStyle = "#c8201a"; c.fillRect(-pw * 0.45, -ph * 0.72, pw * 0.9, ph * 0.06); c.fillRect(-pw * 0.42, -ph * 0.64, pw * 0.84, ph * 0.04); c.restore(); }}));
    const rb = R ? R.ball : null, bz = R ? (rb ? rb[1] : 0.6) : ball ? ball.z : 0.6, bx = R ? (rb ? rb[0] : 0) : ball ? ball.x : aimX;
    objs.push({z: bz, d: () => { const [x, y, s] = P(bx, bz), r = 30 * s; c.fillStyle = "#0004"; c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.fill();
      const bg = c.createRadialGradient(x - r * 0.35, y - r * 1.35, r * 0.1, x, y - r, r); bg.addColorStop(0, "#7a66b8"); bg.addColorStop(1, "#2c1f55"); c.fillStyle = bg; c.beginPath(); c.arc(x, y - r, r, 0, TAU); c.fill();
      c.fillStyle = "#140c2a"; for (const [ox, oy] of [[-0.25, -1.35], [0.12, -1.42], [-0.05, -1.05]]) { c.beginPath(); c.arc(x + ox * r, y + oy * r, r * 0.1, 0, TAU); c.fill(); } }});
    objs.sort((a, b) => b.z - a.z).forEach(o => o.d());
    if (!ball && wait <= 0 && !watching()) {     // where it will go
      const [x0, y0] = P(aimX, 1.2), [x1, y1] = P(aimX + Math.sin(aimA) * 8, 1.2 + Math.cos(aimA) * 8);
      c.setLineDash([6, 8]); c.strokeStyle = "#fff8"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    }
    chip(c, BD ? `frame ${Math.min(frame + 1, FRAMES)}/${FRAMES} · you ${score} · ${BD.name} ${BD.oppScore}` : `frame ${Math.min(frame + 1, FRAMES)}/${FRAMES} · ball ${roll + 1}`, 14, 28);
    if (R && R.msg) hud(c, R.msg, w / 2, h * 0.42, "center", R.msg === "STRIKE!" ? 40 : 28);
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, h * 0.42, "center", msg === "STRIKE!" ? 40 : 28); c.globalAlpha = 1; }
    if (watching()) hint(c, BD.doneMe && BD.doneThem ? "" : `${BD.name} is bowling…`, w, h * 0.965);
    else if (live() && !ball && wait <= 0) {
      hint(c, phase === "pos" ? "1 · tilt to step left / right, nose = here" : phase === "angle" ? "2 · tilt to angle the throw, nose = this way" : "3 · nose when the bar is right!", w, h * 0.965);
      if (phase === "power") drawMeter(c, w - 30, h * 0.35, h * 0.3, meterP((performance.now() - meterT0) / 1000), "power");
    } else if (frame === 0 && roll === 0 && !ball) hint(c, how("", "Touch where to stand, then flick up to bowl."), w, h * 0.965);
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; msgT -= dt; if (wait > 0 && wait < 50) wait -= dt;
    if (live() && !ball && wait <= 0) {
      const a = fxA.f(clamp((MO.roll - roll0) * MO.sens("bowl") / 0.45, -1, 1), now / 1000);
      if (phase === "pos") aimX = clamp(a * 0.85, -0.85, 0.85); else if (phase === "angle") aimA = clamp(a * 0.12, -0.12, 0.12);   // power: nothing moves any more
      posH.push(aimX, now / 1000); angH.push(aimA, now / 1000);
    }
    for (let i = 0; i < 4; i++) step(dt / 4);
    if (BD && BD.myTurn && now - snapT > 90) { snapT = now;   // my lane, live for the other phone
      BD.snap({pins: pins.filter(p => !p.gone).map(p => [+p.x.toFixed(3), +p.z.toFixed(3), +p.fall.toFixed(2), p.vx >= 0 ? 1 : -1]), ball: ball ? [+ball.x.toFixed(3), +ball.z.toFixed(2)] : null, msg: msgT > 0 ? msg : ""}); }
    draw(); SP.G.score = score; $("#g-score").textContent = score;
    SP.G.loop = requestAnimationFrame(loop);
  }
  if (BD) BD.attach({rack, get frame() { return frame; }, get score() { return score; }});
  EXT.bowl.peek = () => ({frame, roll, score, standing: standing(), ball: !!ball, wait, rolls});   // for tests
  EXT.bowl.throwFor = (p, a, x) => { aimX = x; throwBall(p, a); };
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.bowl = {title: "Hedgehog bowling", icon: "i-bowl", fx: () => MO.here() ? MO.fxPanel("bowl") : "", wireFx: () => MO.wireFx("bowl"),
  intro: () => `Five frames, two balls each. ${how("With the hedgehog it's three nose presses: tilt to step left or right and press, tilt to angle the throw and press, then press again when the power bar is where you want it.", "Touch where Spencer stands, then flick up: the faster the flick, the harder the throw.")} A strike scores +10 extra, a spare +5.`,
  start: bowling, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => Math.round(s / 4)};

const GOLF = [     // 10 × 16 grid; walls [x, y, w, h]; sand / water areas; tee, cup, par
  {par: 2, tee: [5, 14], cup: [5, 3], walls: [], sand: [], water: []},
  {par: 3, tee: [2, 14], cup: [8, 3], walls: [[0, 7, 6.5, 1]], sand: [[6.5, 10, 3.5, 2]], water: []},
  {par: 3, tee: [5, 14.5], cup: [5, 2], walls: [[3, 8, 4, 0.8]], sand: [], water: [[0, 4.5, 3, 2.5], [7, 4.5, 3, 2.5]]},
  {par: 4, tee: [1.5, 14.5], cup: [8.5, 1.5], walls: [[0, 11, 7.5, 0.8], [2.5, 6, 7.5, 0.8]], sand: [[0, 2, 3, 2]], water: []},
  {par: 3, tee: [5, 14.5], cup: [5, 5], walls: [[2, 3, 6, 0.6], [2, 3, 0.6, 5], [7.4, 3, 0.6, 5]], sand: [], water: [[3.5, 9.5, 3, 2]]},
];
function golf() {
  const cv = $("#cv"); let c, w, h, s, ox, oy; want(true); MO.profile = "";   // v0.5.4: no swing reflex on the hedgehog
  const BR = 0.16, CUP = 0.3, MAXV = 13, NAMES = ["The lawn", "Dog-leg", "Twin ponds", "Zig-zag", "The fort"];
  let hole = 0, L, bx, by, vx = 0, vy = 0, safe, strokes = 0, total = 0, score = 0, aim = -Math.PI / 2, last = performance.now(), sunk = 0, drag = null, dragAt = null, cards = [];
  let power = false, meterT0 = 0, hogPutt = false;   // with the hedgehog: tilt turns the arrow → nose → power bar → nose = putt
  const aimH = MO.track();
  let layer = null, banner = null, parts = [], rings = [], trail = [], t = 0, inSand = false, drop = 0, card = 0;
  const quiet = () => MO.hogSound(), dk = () => { const th = document.documentElement.dataset.theme; return th ? th === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
  const X = x => ox + x * s, Y = y => oy + y * s;
  function size() { [c, w, h] = fit(cv); s = Math.min(w / 10.8, (h - 70) / 16.6); ox = (w - s * 10) / 2; oy = Math.max(48, (h - s * 16) / 2 + 8); if (L) paint(); }
  /* v0.6 makeover: the course is drawn once per hole: a garden around it, a wooden rail, a striped carpet with a soft
     shadow under the rail, a tee mat, raked sand, ponds with a stone rim and lily pads, wooden walls, and a cup with a fringe. */
  function paint() {
    const d = Math.min(2, devicePixelRatio || 1); layer = document.createElement("canvas"); layer.width = w * d; layer.height = h * d;
    const g = layer.getContext("2d"); g.scale(d, d); let seed = 7 + hole * 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const D = dk(), rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
    g.fillStyle = D ? "#1c2f1a" : "#355c1e"; g.fillRect(0, 0, w, h);
    const bush = D ? ["#28451f", "#36592a", "#4a7536"] : ["#3f6a22", "#4f7d2b", "#69a03a"];
    for (let i = 0; i < 240; i++) { g.fillStyle = bush[rnd() * 3 | 0]; g.beginPath(); g.arc(rnd() * w, rnd() * h, 8 + rnd() * 16, 0, TAU); g.fill(); }
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, col = ["#fff6d6", "#ffd1e0", "#fff1a0", "#e8d0ff"][rnd() * 4 | 0];
      if (x > X(-0.7) && x < X(10.7) && y > Y(-0.7) && y < Y(16.7)) continue;
      g.fillStyle = D ? "#ffffff30" : col; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 1.9, 0, TAU); g.fill(); }
      g.fillStyle = D ? "#ffffff50" : "#f2b632"; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); }
    // the rail: a shadow, the wood, a light top edge
    g.fillStyle = "#00000055"; rr(X(-0.36) + 3, Y(-0.36) + 7, s * 10.72, s * 16.72, s * 0.7); g.fill();
    const wd = g.createLinearGradient(X(-0.4), 0, X(10.4), 0); wd.addColorStop(0, D ? "#5a3c23" : "#8f5e35"); wd.addColorStop(.5, D ? "#6a4729" : "#a06b3d"); wd.addColorStop(1, D ? "#523620" : "#85552f");
    g.fillStyle = wd; rr(X(-0.36), Y(-0.36), s * 10.72, s * 16.72, s * 0.7); g.fill();
    g.strokeStyle = D ? "#86603b" : "#c38c55"; g.lineWidth = 1.6; rr(X(-0.3), Y(-0.3), s * 10.6, s * 16.6, s * 0.64); g.stroke();
    g.strokeStyle = "#00000022"; g.lineWidth = 1; for (let i = 0; i < 26; i++) { const yy = Y(-0.2 + rnd() * 16.4), side = rnd() < .5 ? X(-0.18) : X(10.18); g.beginPath(); g.moveTo(side - 2, yy); g.lineTo(side + 2, yy + 5); g.stroke(); }
    // the carpet
    g.save(); rr(X(0), Y(0), s * 10, s * 16, s * 0.42); g.clip();
    g.fillStyle = D ? "#4f7a35" : "#7db649"; g.fillRect(X(0), Y(0), s * 10, s * 16);
    g.fillStyle = D ? "#ffffff0d" : "#ffffff1f"; for (let i = 0; i < 16; i += 2) g.fillRect(X(0), Y(i), s * 10, s);
    for (let i = 0; i < 1100; i++) { g.fillStyle = rnd() < .5 ? (D ? "#ffffff10" : "#ffffff30") : "#00000012"; g.fillRect(X(rnd() * 10), Y(rnd() * 16), 1.3, 1.3); }
    g.shadowColor = "#000000aa"; g.shadowBlur = s * 0.45; g.shadowOffsetY = s * 0.08; g.strokeStyle = "#000"; g.lineWidth = s; rr(X(-0.5), Y(-0.5), s * 11, s * 17, s * 0.9); g.stroke();
    g.shadowColor = "transparent";
    // tee mat
    const [tx, ty] = L.tee; g.fillStyle = D ? "#3d6129" : "#5e9636"; rr(X(tx - 0.7), Y(ty - 0.45), s * 1.4, s * 0.9, s * 0.2); g.fill();
    g.strokeStyle = D ? "#ffffff22" : "#ffffff55"; g.lineWidth = 1.2; g.setLineDash([3, 3]); rr(X(tx - 0.62), Y(ty - 0.37), s * 1.24, s * 0.74, s * 0.16); g.stroke(); g.setLineDash([]);
    for (const dx of [-0.48, 0.48]) { g.fillStyle = "#0003"; g.beginPath(); g.arc(X(tx + dx) + 1, Y(ty) + 2, s * .09, 0, TAU); g.fill(); g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(X(tx + dx), Y(ty), s * .09, 0, TAU); g.fill(); }
    // sand: a rounded bunker, raked lines, a darker lip
    for (const r of L.sand) {
      const sg = g.createRadialGradient(X(r[0] + r[2] / 2), Y(r[1] + r[3] / 2), 0, X(r[0] + r[2] / 2), Y(r[1] + r[3] / 2), s * Math.max(r[2], r[3]) * .7);
      sg.addColorStop(0, D ? "#bda874" : "#f1dea6"); sg.addColorStop(1, D ? "#9c8758" : "#dcc185");
      g.fillStyle = D ? "#3e5f2a" : "#6aa13e"; rr(X(r[0]) - 2, Y(r[1]) - 2, r[2] * s + 4, r[3] * s + 4, s * 0.62); g.fill();
      g.fillStyle = sg; rr(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * 0.55); g.fill();
      g.save(); rr(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * 0.55); g.clip(); g.strokeStyle = D ? "#00000020" : "#a8894f30"; g.lineWidth = 1.2;
      for (let k = 0.3; k < r[3]; k += 0.28) { g.beginPath(); for (let xx = r[0]; xx <= r[0] + r[2] + .1; xx += 0.25) g.lineTo(X(xx), Y(r[1] + k + Math.sin(xx * 3 + k * 5) * 0.05)); g.stroke(); }
      for (let k = 0; k < r[2] * r[3] * 40; k++) { g.fillStyle = rnd() < .5 ? "#ffffff50" : "#8a6d3a40"; g.fillRect(X(r[0] + rnd() * r[2]), Y(r[1] + rnd() * r[3]), 1.2, 1.2); }
      g.restore();
    }
    // ponds: a stone rim, deep water, lily pads
    for (const r of L.water) {
      g.fillStyle = D ? "#6d6559" : "#b9ad98"; rr(X(r[0]) - 3, Y(r[1]) - 3, r[2] * s + 6, r[3] * s + 6, s * 0.62); g.fill();
      for (let k = 0; k < (r[2] + r[3]) * 5; k++) { const per = rnd() * 2 * (r[2] + r[3]); let px, py;
        if (per < r[2]) { px = r[0] + per; py = r[1]; } else if (per < r[2] + r[3]) { px = r[0] + r[2]; py = r[1] + per - r[2]; } else if (per < 2 * r[2] + r[3]) { px = r[0] + per - r[2] - r[3]; py = r[1] + r[3]; } else { px = r[0]; py = r[1] + per - 2 * r[2] - r[3]; }
        g.fillStyle = rnd() < .5 ? (D ? "#857b6c" : "#d4c9b4") : (D ? "#5a5348" : "#9d917c"); g.beginPath(); g.ellipse(X(px), Y(py), s * (.12 + rnd() * .08), s * (.09 + rnd() * .05), rnd() * 3, 0, TAU); g.fill(); }
      const wg = g.createLinearGradient(0, Y(r[1]), 0, Y(r[1] + r[3])); wg.addColorStop(0, D ? "#1f4f6e" : "#3d8fc4"); wg.addColorStop(1, D ? "#173c55" : "#2f74a8");
      g.fillStyle = wg; rr(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * 0.5); g.fill();
      g.save(); rr(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * 0.5); g.clip(); g.fillStyle = "#00000030"; g.fillRect(X(r[0]), Y(r[1]), r[2] * s, s * 0.16); g.restore();
      for (let k = 0; k < Math.max(1, Math.round(r[2] * r[3] / 3)); k++) { const px = X(r[0] + .5 + rnd() * (r[2] - 1)), py = Y(r[1] + .5 + rnd() * (r[3] - 1)), pr = s * (.22 + rnd() * .1), a = rnd() * TAU;
        g.fillStyle = D ? "#3d6b33" : "#5fa043"; g.beginPath(); g.moveTo(px, py); g.arc(px, py, pr, a + .35, a + TAU - .35); g.closePath(); g.fill();
        g.strokeStyle = "#ffffff30"; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.cos(a) * pr * .8, py - Math.sin(a) * pr * .8); g.stroke();
        if (rnd() < .5) { g.fillStyle = "#ffd1e0"; g.beginPath(); g.arc(px + pr * .3, py - pr * .2, s * .07, 0, TAU); g.fill(); } }
    }
    // walls: a shadow, the beam, a light top, grain
    for (const r of L.walls) { g.fillStyle = "#00000040"; rr(X(r[0]) + s * .1, Y(r[1]) + s * .16, r[2] * s, r[3] * s, s * .12); g.fill(); }
    for (const r of L.walls) {
      const bg = g.createLinearGradient(0, Y(r[1]), 0, Y(r[1] + r[3])); bg.addColorStop(0, D ? "#7a5534" : "#ad7745"); bg.addColorStop(1, D ? "#523620" : "#7d4f2b");
      g.fillStyle = bg; rr(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * .12); g.fill();
      g.fillStyle = D ? "#ffffff1a" : "#ffffff40"; rr(X(r[0]) + 1.5, Y(r[1]) + 1.5, r[2] * s - 3, Math.min(r[3] * s * .3, s * .2), s * .08); g.fill();
      g.strokeStyle = "#0000001e"; g.lineWidth = 1; const long = r[2] > r[3];
      for (let k = 0; k < (long ? r[2] : r[3]) * 1.6; k++) { const u = rnd(), v = .25 + rnd() * .5, len = .4 + rnd() * .8; g.beginPath();
        if (long) { g.moveTo(X(r[0] + u * r[2]), Y(r[1] + v * r[3])); g.lineTo(X(r[0] + Math.min(r[2], u * r[2] + len)), Y(r[1] + v * r[3])); }
        else { g.moveTo(X(r[0] + v * r[2]), Y(r[1] + u * r[3])); g.lineTo(X(r[0] + v * r[2]), Y(r[1] + Math.min(r[3], u * r[3] + len))); } g.stroke(); }
    }
    // the cup: a lighter fringe, the hole with depth, a thin rim
    const [qx, qy] = L.cup, fr = g.createRadialGradient(X(qx), Y(qy), CUP * s, X(qx), Y(qy), CUP * s * 3);
    fr.addColorStop(0, D ? "#6a9a48" : "#9bd166"); fr.addColorStop(1, D ? "#6a9a4800" : "#9bd16600"); g.fillStyle = fr; g.beginPath(); g.arc(X(qx), Y(qy), CUP * s * 3, 0, TAU); g.fill();
    g.fillStyle = "#f6f1e4"; g.beginPath(); g.arc(X(qx), Y(qy), CUP * s + 1.6, 0, TAU); g.fill();
    const cg = g.createRadialGradient(X(qx), Y(qy) + CUP * s * .35, 0, X(qx), Y(qy), CUP * s); cg.addColorStop(0, "#000"); cg.addColorStop(1, "#2a2219");
    g.fillStyle = cg; g.beginPath(); g.arc(X(qx), Y(qy), CUP * s, 0, TAU); g.fill();
    g.restore();
  }
  const load = () => { L = GOLF[hole]; [bx, by] = L.tee; vx = vy = 0; safe = [bx, by]; strokes = 0; aim = Math.atan2(L.cup[1] - by, L.cup[0] - bx); sunk = 0; drop = 0; trail = []; parts = []; rings = []; inSand = false;
    paint(); banner = {txt: `Hole ${hole + 1}`, sub: `${NAMES[hole]} · par ${L.par}`, t: 1.8}; };
  size(); load();
  const onR = () => { if (SP.G.on && SP.G.id === "golf") size(); }; window.addEventListener("resize", onR); golf.off = () => window.removeEventListener("resize", onR);
  const moving = () => Math.hypot(vx, vy) > 0.05;
  const inRect = (x, y, r) => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3];
  function burst(x, y, cols, n, sp = 2.5, up = 0) { for (let k = 0; k < n; k++) { const a = Math.random() * TAU, v = (.4 + Math.random()) * sp; parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: .5 + Math.random() * .4, col: cols[k % cols.length], r: .05 + Math.random() * .05}); } }
  const clearTo = (x1, y1) => { const n = Math.ceil(Math.hypot(x1 - bx, y1 - by) / 0.1);   // nothing (wall, water) on the straight line to there
    for (let i = 1; i < n; i++) { const x = bx + (x1 - bx) * i / n, y = by + (y1 - by) * i / n; if (L.walls.concat(L.water).some(r => x > r[0] - BR && x < r[0] + r[2] + BR && y > r[1] - BR && y < r[1] + r[3] + BR)) return false; } return true; };
  function putt(power) {
    if (moving() || sunk || !SP.G.on) return;
    strokes++; safe = [bx, by]; hogPutt = live(); const v = power * MAXV * 2; vx = Math.cos(aim) * v; vy = Math.sin(aim) * v;   // v0.5.4: twice as strong at the top of the bar, in proportion below
    burst(bx, by, ["#ffffffaa", "#d9f0b8"], 6, 1.2); if (!quiet()) SP.tone(900, 700, .05, "square", .08);
  }
  MO.h.noseDown = () => {
    if (moving() || sunk) return;
    if (!power) { aim = aimH.steady(performance.now() / 1000, aim); power = true; meterT0 = performance.now(); if (!quiet()) SP.tone(880, 880, .05, "sine", .06); }   // v0.6.6: no press wobble
    else { power = false; putt(Math.max(0.03, meterP(Math.max(0, (performance.now() - meterT0) / 1000 - MO.lag())))); }   // the bar where it was when she pressed
  };
  // touch: pull back from the ball like a slingshot, let go to putt
  const pull = (a, b) => { const dx = (a[0] - b[0]) / s, dy = (a[1] - b[1]) / s; return [Math.hypot(dx, dy), Math.atan2(dy, dx)]; };
  swipeIn(cv, (a, b) => { const was = drag; drag = dragAt = null; if (live() || !was) return; const [d, an] = pull(a, b); if (d < 0.3) return; aim = an; putt(clamp(d / 5, 0.05, 1)); },
    (a, p, down) => { if (live() || moving() || sunk) return; if (down) drag = a; if (drag) { dragAt = p; const dx = a[0] - p[0], dy = a[1] - p[1]; if (Math.hypot(dx, dy) > 8) aim = Math.atan2(dy, dx); } });
  SP.G.key = e => { if (e.key === "ArrowLeft") aim -= 0.08; if (e.key === "ArrowRight") aim += 0.08; if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); putt(0.45); } };
  function sink() {
    sunk = 1; drop = 0.3; const d = strokes - L.par, name = strokes === 1 ? "Hole in one!" : d <= -2 ? "Eagle!" : d === -1 ? "Birdie!" : d === 0 ? "Par" : d === 1 ? "Bogey" : `+${d} over par`;
    const pts = Math.max(0, (L.par + 2 - strokes) * 20) + (strokes === 1 ? 50 : 0); score += pts; total += strokes; cards.push(strokes);
    banner = {txt: name, sub: `${strokes} stroke${strokes === 1 ? "" : "s"} · +${pts}`, t: 1.7, gold: d < 0};
    burst(L.cup[0], L.cup[1], d <= 0 ? ["#f2c94c", "#e0452c", "#5b6fd6", "#6fbf4a", "#fffdf6"] : ["#fffdf6", "#d9f0b8"], d <= 0 ? 34 : 10, d <= 0 ? 4 : 1.5, d <= 0 ? 2 : 0);
    rings.push({x: L.cup[0], y: L.cup[1], t: 0, col: "#fffdf6"});
    MO.cue("hole"); if (strokes <= L.par) SP.blush(); if (!quiet()) SP.SND.level();
    setTimeout(() => { if (!SP.G.on) return; if (hole + 1 >= GOLF.length) { card = 3.4; banner = null; return; } hole++; load(); }, 1800);
  }
  function step(dt) {
    if (sunk || !moving()) return;
    const sand = L.sand.some(r => inRect(bx, by, r)), fr = sand ? 4.5 : 1.25;
    if (sand && !inSand && Math.hypot(vx, vy) > 1) { burst(bx, by, ["#f1dea6", "#d8bf86"], 10, 1.6, .6); if (!quiet()) SP.tone(160, 90, .12, "sine", .08); }
    inSand = sand;
    const k = Math.exp(-fr * dt); vx *= k; vy *= k; if (Math.hypot(vx, vy) < 0.12) { vx = vy = 0; }
    bx += vx * dt; by += vy * dt;
    const walls = [[-1, 0, 1, 16], [10, 0, 1, 16], [0, -1, 10, 1], [0, 16, 10, 1], ...L.walls];
    for (const r of walls) {    // circle vs box: push out along the nearest side, bounce with a little loss
      const cx = clamp(bx, r[0], r[0] + r[2]), cy = clamp(by, r[1], r[1] + r[3]), dx = bx - cx, dy = by - cy, d = Math.hypot(dx, dy);
      if (d < BR && d > 1e-6) { const nx = dx / d, ny = dy / d, dot = vx * nx + vy * ny; bx = cx + nx * BR; by = cy + ny * BR; if (dot < 0) { vx -= 1.75 * dot * nx; vy -= 1.75 * dot * ny; if (Math.abs(dot) > 1.5) { MO.cue("tick"); burst(bx - nx * BR, by - ny * BR, ["#ffffffcc"], 4, .8); if (!quiet()) SP.tone(500, 400, .03, "square", .05); } } }
    }
    if (L.water.some(r => inRect(bx, by, r))) { burst(bx, by, ["#bfe3ff", "#ffffff", "#7cc0ec"], 16, 2.4, 1.5); rings.push({x: bx, y: by, t: 0, col: "#ffffffcc"}, {x: bx, y: by, t: -0.18, col: "#ffffff88"});
      [bx, by] = safe; vx = vy = 0; strokes++; trail = []; banner = {txt: "Splash!", sub: "+1 stroke, back to where you were", t: 1.3}; MO.cue("splash"); if (!quiet()) SP.tone(400, 120, .35, "sine", .12); return; }
    const dc = Math.hypot(bx - L.cup[0], by - L.cup[1]), sp = Math.hypot(vx, vy);
    const cupR = hogPutt ? CUP * 1.3 : CUP, lipR = hogPutt ? CUP * 2.1 : CUP * 1.6, lipV = hogPutt ? 3.3 : 2.5;   // v0.6.6: a friendlier cup with the hedgehog
    if (dc < cupR && sp < 7) { bx = L.cup[0]; by = L.cup[1]; vx = vy = 0; sink(); }
    else if (dc < lipR && sp < lipV) { vx += (L.cup[0] - bx) * 6 * dt; vy += (L.cup[1] - by) * 6 * dt; }   // the lip pulls a slow ball in
  }
  function pill(txt, x, y, al) { c.font = "600 13px Fredoka, Nunito, sans-serif"; const tw = c.measureText(txt).width + 22, x0 = al === "right" ? x - tw : al === "center" ? x - tw / 2 : x;
    c.fillStyle = "#1b2418cc"; c.beginPath(); c.roundRect(x0, y - 14, tw, 28, 14); c.fill(); c.fillStyle = "#f6f1e4"; c.textAlign = "center"; c.fillText(txt, x0 + tw / 2, y + 4.5); }
  const powCol = p => p < .5 ? `rgb(${Math.round(111 + p * 2 * 131)},${Math.round(191 + p * 2 * 10)},${Math.round(74 + p * 2 * 2)})` : `rgb(${Math.round(242 - (p - .5) * 2 * 18)},${Math.round(201 - (p - .5) * 2 * 132)},${Math.round(76 - (p - .5) * 2 * 32)})`;
  function draw(dt) {
    c.drawImage(layer, 0, 0, w, h);
    // water: little wavelets that come and go
    L.water.forEach((r, wi) => { c.save(); c.beginPath(); c.roundRect(X(r[0]), Y(r[1]), r[2] * s, r[3] * s, s * .5); c.clip(); c.lineWidth = 1.4; c.lineCap = "round";
      for (let k = 0; k < 5; k++) { const ph = t * .7 + k * 1.3 + wi, a = Math.max(0, Math.sin(ph)), px = r[0] + ((k * .37 + wi * .21) % 1) * (r[2] - .8) + .4 + Math.sin(ph * .5) * .15, py = r[1] + ((k * .61 + .2) % 1) * (r[3] - .6) + .3;
        c.strokeStyle = `rgba(255,255,255,${.45 * a})`; c.beginPath(); c.moveTo(X(px - .3), Y(py)); c.quadraticCurveTo(X(px), Y(py - .12), X(px + .3), Y(py)); c.stroke(); }
      c.restore(); });
    for (const g of rings) { g.t += dt; if (g.t < 0) continue; const a = 1 - g.t / .7; if (a <= 0) continue; c.strokeStyle = g.col; c.globalAlpha = a; c.lineWidth = 2; c.beginPath(); c.ellipse(X(g.x), Y(g.y), s * (.15 + g.t * 1.4), s * (.12 + g.t * 1.1), 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    rings = rings.filter(g => g.t < .7);
    const aiming = !moving() && !sunk && !card;
    // the aim: dots that fade out, with an arrowhead; while pulling back, a power ring and a rubber band
    if (aiming) {
      let p = 0; if (dragAt && drag && !live()) p = clamp(pull(drag, dragAt)[0] / 5, 0, 1);
      const len = dragAt && drag && !live() ? 1.2 + p * 4 : 3, col = dragAt && drag && !live() ? powCol(p) : "#fffdf6";
      for (let k = 1; k <= 9; k++) { const f = k / 9, x = X(bx + Math.cos(aim) * len * f), y = Y(by + Math.sin(aim) * len * f); c.globalAlpha = 1 - f * .7; c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(1.4, s * .07 * (1.15 - f * .5)), 0, TAU); c.fill(); }
      c.globalAlpha = 1; const hx = X(bx + Math.cos(aim) * (len + .25)), hy = Y(by + Math.sin(aim) * (len + .25)), hs = s * .26;
      c.fillStyle = col; c.globalAlpha = .85; c.beginPath(); c.moveTo(hx + Math.cos(aim) * hs, hy + Math.sin(aim) * hs); c.lineTo(hx + Math.cos(aim + 2.4) * hs, hy + Math.sin(aim + 2.4) * hs); c.lineTo(hx + Math.cos(aim - 2.4) * hs, hy + Math.sin(aim - 2.4) * hs); c.closePath(); c.fill(); c.globalAlpha = 1;
      if (dragAt && drag && !live()) {
        const back = Math.min(p * 5, 5);
        c.strokeStyle = "#fffdf680"; c.lineWidth = 2; c.setLineDash([2, 5]); c.beginPath(); c.moveTo(X(bx), Y(by)); c.lineTo(X(bx - Math.cos(aim) * back * .5), Y(by - Math.sin(aim) * back * .5)); c.stroke(); c.setLineDash([]);
        c.lineWidth = 4; c.strokeStyle = "#0000004d"; c.beginPath(); c.arc(X(bx), Y(by), s * .55, 0, TAU); c.stroke();
        c.strokeStyle = col; c.lineCap = "round"; c.beginPath(); c.arc(X(bx), Y(by), s * .55, -Math.PI / 2, -Math.PI / 2 + p * TAU); c.stroke(); c.lineCap = "butt";
        hud(c, `${Math.round(p * 100)}%`, X(bx), Y(by) - s * .8, "center", 13);
      }
    }
    // the ball: a trail when it's quick, a shadow, a shaded sphere; it drops into the cup
    if (moving()) { trail.push([bx, by]); if (trail.length > 10) trail.shift(); } else if (trail.length) trail.shift();
    trail.forEach(([x, y], i) => { c.globalAlpha = (i / trail.length) * .35; c.fillStyle = "#fffdf6"; c.beginPath(); c.arc(X(x), Y(y), BR * s * (.4 + .6 * i / trail.length), 0, TAU); c.fill(); }); c.globalAlpha = 1;
    if (!sunk || drop > 0) { const k = sunk ? Math.max(0, drop / .3) : 1, r = BR * s * 1.15 * k;
      if (sunk) drop -= dt;
      c.fillStyle = "#00000040"; c.beginPath(); c.ellipse(X(bx) + r * .35, Y(by) + r * .6, r * 1.05, r * .7, 0, 0, TAU); c.fill();
      const bg = c.createRadialGradient(X(bx) - r * .4, Y(by) - r * .45, r * .1, X(bx), Y(by), r * 1.1); bg.addColorStop(0, "#ffffff"); bg.addColorStop(.7, "#f1ede3"); bg.addColorStop(1, "#c9c2b2");
      c.fillStyle = bg; c.beginPath(); c.arc(X(bx), Y(by), r, 0, TAU); c.fill(); }
    // the flag: a pole with a shadow and a cloth that waves; it lifts when the ball comes close
    const qx = X(L.cup[0]), qy = Y(L.cup[1]), near = !sunk && Math.hypot(bx - L.cup[0], by - L.cup[1]) < 1.4 ? 1 : 0, lift = s * .5 * near;
    c.strokeStyle = "#00000030"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx + s * 1.1, qy + s * .45); c.stroke();
    const top = qy - s * 2 - lift; c.strokeStyle = "#e9e2d2"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(qx, qy - lift); c.lineTo(qx, top); c.stroke();
    c.fillStyle = "#c8201a"; c.beginPath(); c.moveTo(qx, top);
    for (let k = 0; k <= 8; k++) { const u = k / 8; c.lineTo(qx + u * s * .95, top + u * s * .3 + Math.sin(t * 5 - u * 4) * s * .07 * u); }
    for (let k = 8; k >= 0; k--) { const u = k / 8; c.lineTo(qx + u * s * .95, top + s * .62 - u * s * .3 + Math.sin(t * 5 - u * 4) * s * .07 * u); }
    c.closePath(); c.fill(); c.fillStyle = "#fffdf6"; c.font = `700 ${Math.round(s * .36)}px Fredoka, Nunito, sans-serif`; c.textAlign = "center"; c.fillText(hole + 1, qx + s * .36, top + s * .44);
    c.fillStyle = "#f2c94c"; c.beginPath(); c.arc(qx, top, 2.4, 0, TAU); c.fill();
    // bits that fly
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 5 * dt; p.vx *= .97; c.globalAlpha = clamp(p.life * 2, 0, 1); c.fillStyle = p.col; c.beginPath(); c.arc(X(p.x), Y(p.y), Math.max(1.2, p.r * s), 0, TAU); c.fill(); }
    parts = parts.filter(p => p.life > 0); c.globalAlpha = 1;
    // status line
    pill(`hole ${hole + 1} of ${GOLF.length}`, ox, 24, "left"); pill(`par ${L.par}`, w / 2, 24, "center"); pill(`${strokes} stroke${strokes === 1 ? "" : "s"}`, ox + s * 10, 24, "right");
    if (banner) { banner.t -= dt; const a = clamp(banner.t * 3, 0, 1), y = oy + s * 8; c.globalAlpha = a;
      c.fillStyle = banner.gold ? "#3a2a0ae8" : "#1b2418e6"; const bw = Math.min(w - 40, 290), bh = banner.sub ? 76 : 52; c.beginPath(); c.roundRect(w / 2 - bw / 2, y - bh / 2, bw, bh, 18); c.fill();
      if (banner.gold) { c.strokeStyle = "#f2c94c"; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = banner.gold ? "#f8dc7a" : "#f6f1e4"; c.textAlign = "center"; c.font = "600 24px Fredoka, Nunito, sans-serif"; c.fillText(banner.txt, w / 2, y + (banner.sub ? -5 : 8));
      if (banner.sub) { c.font = "500 14px Fredoka, Nunito, sans-serif"; c.fillStyle = "#d8d2c2"; c.fillText(banner.sub, w / 2, y + 21); } c.globalAlpha = 1; if (banner.t <= 0) banner = null; }
    if (card) scorecard();
    if (live() && aiming) {
      hint(c, power ? "Press the nose when the bar is right!" : "Tilt to turn the arrow, then press the nose.", w, h * 0.975);
      if (power) drawMeter(c, w - 30, h * 0.35, h * 0.3, meterP((performance.now() - meterT0) / 1000), "power");
    } else if (hole === 0 && strokes === 0 && aiming && !drag) hint(c, how("", "Pull back from the ball and let go, like a slingshot."), w, h * 0.975);
  }
  function scorecard() {   // after the last hole: every hole against its par, then the game ends
    const a = clamp((3.4 - card) * 4, 0, 1), bw = Math.min(w - 32, 320), bh = 190, x0 = w / 2 - bw / 2, y0 = oy + s * 8 - bh / 2, cw = (bw - 84) / GOLF.length;
    c.globalAlpha = a; c.fillStyle = "#1b2418f0"; c.beginPath(); c.roundRect(x0, y0, bw, bh, 20); c.fill();
    c.textAlign = "center"; c.fillStyle = "#f6f1e4"; c.font = "600 21px Fredoka, Nunito, sans-serif"; c.fillText("Scorecard", w / 2, y0 + 34);
    const par = GOLF.reduce((q, g) => q + g.par, 0), rows = [["hole", GOLF.map((g, i) => i + 1), ""], ["par", GOLF.map(g => g.par), par], ["you", cards, total]];
    rows.forEach(([lab, vals, sum], ri) => { const y = y0 + 70 + ri * 30; c.font = `${ri ? 600 : 500} 15px Fredoka, Nunito, sans-serif`; c.textAlign = "left"; c.fillStyle = "#b9b3a3"; c.fillText(lab, x0 + 16, y);
      vals.forEach((v, i) => { const x = x0 + 58 + cw * (i + .5); if (ri === 2) { const d = v - GOLF[i].par; if (d < 0) { c.fillStyle = "#f2c94c33"; c.beginPath(); c.arc(x, y - 5, 12, 0, TAU); c.fill(); } c.fillStyle = d < 0 ? "#f8dc7a" : d > 0 ? "#f0a090" : "#f6f1e4"; } else c.fillStyle = ri ? "#f6f1e4" : "#b9b3a3"; c.textAlign = "center"; c.fillText(v, x, y); });
      if (sum !== "") { c.fillStyle = "#f6f1e4"; c.textAlign = "center"; c.fillText(sum, x0 + bw - 18, y); } });
    const d = total - par; c.font = "500 14px Fredoka, Nunito, sans-serif"; c.fillStyle = "#d8d2c2"; c.textAlign = "center";
    c.fillText(d < 0 ? `${-d} under par. Lovely putting!` : d === 0 ? "Right on par." : `${d} over par.`, w / 2, y0 + bh - 18); c.globalAlpha = 1;
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt;
    if (card) { card = Math.max(0, card - dt); if (!card) { SP.G.score = score; return SP.endGame(); } }
    if (live() && !moving() && !sunk && !power) { const tl = MO.roll * MO.sens("golf"); if (Math.abs(tl) > 0.12) aim += Math.sign(tl) * Math.min(1, (Math.abs(tl) - 0.12) / 0.4) * 1.6 * dt;
      // v0.6.6 aim detent: with a clear straight line to the cup, the arrow settles onto it once she's within ~5° and holds still
      else { const ca = Math.atan2(L.cup[1] - by, L.cup[0] - bx); let d = ca - aim; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.09 && clearTo(L.cup[0], L.cup[1])) aim += d * Math.min(1, dt * 5); }
      aimH.push(aim, performance.now() / 1000); }   // tilt = turn the arrow (no compass: rate, not angle)
    for (let i = 0; i < 4; i++) step(dt / 4);
    draw(dt); SP.G.score = score; $("#g-score").textContent = score;
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.golf.peek = () => ({hole, strokes, score, moving: moving(), sunk, bx, by, aim, cards, card});   // for tests
  EXT.golf.puttFor = (p, a) => { aim = a; putt(p); };
  EXT.golf.ctl = {go: n => { hole = n; load(); }, card: list => { cards = list; total = list.reduce((a, b) => a + b, 0); card = 3.4; banner = null; }};   // for tests
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.golf = {title: "Mini golf", icon: "i-golf", fx: () => MO.here() ? MO.fxPanel("golf") : "", wireFx: () => MO.wireFx("golf"),
  intro: () => `Five holes in Spencer's garden. ${how("Tilt the hedgehog to turn the arrow and press the nose; a power bar goes up and down, press again when it's right: low for a short putt, high for a long one.", "Pull back from the ball and let go, like a slingshot.")} Mind the sand and the ponds!`,
  start: golf, stop: () => { MO.cue("stop"); stopMotion(); golf.off && golf.off(); }, reward: s => Math.round(s / 5)};

/* ===================== Tricks & shows (v0.5, firmware 0.5.0) =====================
   Buttons that start a show on the linked hedgehog ("show <name> <sound> <vib>") or try one of its reactions
   ("trick <name>"). Anyone linked may do this (the hedgehog allows one every 2.5 s; at night: lights + buzz, no sound). */
// 15 Dec: the Bulgaria and Netherlands shows are hidden for now (owner); the firmware still has them: ["bulgaria", "Bulgaria", "white, green, red", "#2f9a4a"], ["dutch", "Netherlands", "Wilhelmus · orange", "#e0641a", "0.5.3"]
const SHOWS = [["police", "Police", "siren, red / blue", "#2b4bd8"], ["purple", "Purple dream", "lavender + violet", "#7b3fd0", "0.5.3"], ["disco", "Disco", "colour on the beat", "#b03ad0"],
  ["heartbeat", "Heartbeat", "lub-dub", "#d23a5c"], ["campfire", "Campfire", "crackling glow", "#e07a1a"], ["storm", "Thunderstorm", "rain + lightning", "#4a5a78"],
  ["ocean", "Ocean", "waves", "#1a9ac8"], ["aurora", "Aurora", "green + purple", "#3ab88a"], ["fireworks", "Fireworks", "rockets + bursts", "#e0a21a"],
  ["birthday", "Birthday", "Happy Birthday", "#e05a9a"], ["xmas", "Jingle Bells", "red + green", "#c8201a"], ["lullaby", "Lullaby", "sleepy hum", "#7a6ad8"], ["lightshow", "Light show", "the station's showcase", "#555"]];
const TRICKS = [["whee", "Spin her", "whee!"], ["dizzy", "Spin 3×", "dizzy"], ["peep", "One pat", "peep"], ["giggle", "Two pats", "giggles"], ["purr", "Three pats", "purrs"],
  ["help", "Upside down", "help!"], ["headrush", "Hold upside down", "blood rush"], ["lullaby", "Rock her", "lullaby"], ["oof", "Toss + catch", "oof"],
  ["grumpy", "Shake her", "grumpy"], ["police", "Pump her", "police!"], ["battery", "Dock / lift", "battery colour"]];
/* v0.5.1: say right here why a show is silent or a trick doesn't react (owner: "spin gets nothing, shows have no sound").
   From the hedgehog's own status: o = sounds/vibration/lights switches, qo/qf/qt = quiet hours (checked in this phone's
   time: the hedgehog's zone is the same), tm = tricks master switch, br = brightness. */
function whyQuiet(st) {
  const w = [], hr = new Date().getHours(), qf = st.qf ?? 22, qt = st.qt ?? 8;
  const quiet = (st.qo ?? 1) && qf !== qt && (qf > qt ? hr >= qf || hr < qt : hr >= qf && hr < qt);
  if (st.o && st.o[0] === "0") w.push("Sounds are switched off (Settings → Hedgehog), so shows play without sound.");
  else if (quiet) w.push(`It's quiet hours on the hedgehog (${String(qf).padStart(2, "0")}:00–${String(qt).padStart(2, "0")}:00): shows and tricks play lights and buzz only. Switch Quiet hours off in Settings → Hedgehog to hear them now.`);
  if (st.o && st.o[2] === "0") w.push("Lights are switched off.");
  if (st.tm === 0) w.push("Tricks are switched off, so it won't react to spins, pats or rocking.");
  if (st.v && !st.on) w.push("The hedgehog is asleep: a nose press wakes it.");
  return w.length ? `<div style="background:#fff3cd;color:#3e2b1e;border-radius:14px;padding:10px 12px;margin:6px 0 10px;font-size:14px">${w.map(x => `<div>${x}</div>`).join("")}</div>` : "";
}
function showsSheet() {
  const lv = Object.assign({s: 80, v: 80}, LK.showfx || {});
  const st = ((NET.hogStatus || {})[LK.dev]) || {};
  const ok = MO.fw("0.5.0"), on = NET.connected;
  const btn = (k, n, sub, c, fw) => `<button class="shw" data-show="${k}"${fw ? ` data-fw="${fw}"` : ""} style="--c:${c}"><b>${n}</b><small>${sub}</small></button>`;
  SP.openSheet(SP.head("Tricks & shows", "Lights, sounds and buzzes on the real hedgehog. The rings join in while it's on the station.") + `
    <style>.shw{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:58px;padding:10px 12px;border-radius:16px;border:0;background:var(--c);color:#fff;text-align:left;font:inherit}
    .shw small{opacity:.85;font-size:12px}.shgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 14px}.trk{background:#efe7d6;color:#2b2418}.trk small{opacity:.7}</style>
    ${!on ? `<p style="color:#c8201a">Not connected to the relay: open Hedgehog link first.</p>` : !ok ? `<p style="color:#c8201a">The hedgehog runs firmware ${SP.esc(st.v || "?")}; shows need 0.5.0 or newer.</p>` : whyQuiet(st)}
    <div class="shgrid">${SHOWS.map(x => btn(...x)).join("")}</div>
    <button id="sh-stop" style="width:100%">Stop the show</button>
    <label class="hsb" for="sh-s" style="display:block;margin-top:10px"><span>Sound <b id="sh-sv">${lv.s} %</b></span><input id="sh-s" type="range" min="0" max="100" step="10" value="${lv.s}" style="width:100%"></label>
    <label class="hsb" for="sh-v" style="display:block"><span>Vibration <b id="sh-vv">${lv.v} %</b></span><input id="sh-v" type="range" min="0" max="100" step="10" value="${lv.v}" style="width:100%"></label>
    <h3 style="margin-top:16px">Tricks: try a reaction</h3>
    <p style="font-size:14px">Outside games the hedgehog reacts by itself to how it's handled (not while a game or Hedgehog link is open on a phone: then the moves go to the game). Spin = a full turn flat on the table, quick. Tap one to see it without doing the move.</p>
    <div class="shgrid">${TRICKS.map(([k, n, sub]) => `<button class="shw trk" data-trick="${k}"><b>${n}</b><small>${sub}</small></button>`).join("")}</div>
    <p style="font-size:13px;opacity:.75">At night (quiet hours) shows play lights and buzz only. Switch single tricks off in Settings → Your hedgehog → Tricks.</p>`);
  const send = c => { if (!NET.connected) return SP.toast("Not connected: open Hedgehog link first."); if (!ok) return SP.toast("Update the hedgehog to firmware 0.5.0 first.");
    if (window.SPENCER_BED) window.SPENCER_BED.stop();   // the phone's lullaby stops: the hedgehog's show has the stage
    NET.cmd(LK.dev, c); };
  document.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { if (b.dataset.fw && !MO.fw(b.dataset.fw)) return SP.toast(`This show needs hedgehog firmware ${b.dataset.fw}.`); const L = Object.assign({s: 80, v: 80}, LK.showfx || {}); send(`show ${b.dataset.show} ${L.s} ${L.v}`); SP.toast(`${b.querySelector("b").textContent} on the hedgehog`); });
  document.querySelectorAll("[data-trick]").forEach(b => b.onclick = () => send(`trick ${b.dataset.trick}`));
  $("#sh-stop").onclick = () => send("show stop");
  for (const k of ["s", "v"]) { const el = $("#sh-" + k); el.oninput = () => { $("#sh-" + k + "v").textContent = el.value + " %"; }; el.onchange = () => { LK.showfx = Object.assign({s: 80, v: 80}, LK.showfx || {}, {[k]: +el.value}); saveLK(); }; }
}
EXT.shows = {open: showsSheet};

/* ===================== 8. Fishing + 9. Balance (v0.5) ===================== */
// v0.5.4 fix: rawG is already in rad/s (feed() scales by GS); this multiplied by GS a second time, so the reel read ~0
// and no fish could ever be reeled in. Averaged over the last 10 samples (0.1 s) so a crank reads steady.
const gyroRate = () => { const n = Math.min(10, MO.rawG.length); if (!n) return 0; let s = 0; for (let i = MO.rawG.length - n; i < MO.rawG.length; i++) { const g = MO.rawG[i]; s += Math.hypot(g[0] - LK.bias[0], g[1] - LK.bias[1], g[2] - LK.bias[2]); } return s / n; };   // rad/s

/* Fishing (v0.5.4 rework, owner: it cast by itself from a small move, a press "pulled it in", and nobody knew how to reel):
   cast = a real rod throw (a fast swing, ≥ CAST_DPS; nothing else casts), strike = the nose when the bobber dips (a press
   too early does nothing), then reel: crank the hedgehog round like a reel handle. Your cranking speed moves a dot along a
   bar; keep it inside the green zone (which drifts as the fish fights) – in the middle reels fastest – and the progress bar
   fills. Out of the zone too long and the fish gets away.
   The hedgehog: nibble taps, a big "bite" when it takes, reel buzzes while it fights, splash + fanfare when it's landed. */
function fishing() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "";   // v0.5.4: no local cast whoosh on every small swing
  // v0.6.1: five waters (fishbook.js): each its own scene, its own nine fish, and a little harder than the one before
  const FB = window.SPENCER_FISH, W = FB.cur(), Wd = FB.WATERS[W], ESC = 4.5 - 0.3 * W;
  let card = null, clock = 0, parts = []; EXT.fish.news = [];
  /* v0.6.9 two ways to fish (owner asked why there was a 90 s timer): relaxed (the default) has no clock and ends when she
     taps Finish; the 90-second challenge is the old game with its high score. Relaxed acorns from ordinary fish stop at CAP
     per session, about one good challenge round; legendary fish always pay, and the book, records and bingos always count.
     After three minutes without a move a relaxed session packs up by itself, so the hedgehog doesn't stay awake for nothing. */
  const relax = FB.mode() === "relax", CAP = Math.round(60 * (1 + .45 * W)), IDLE = 180;
  const R = EXT.fish.run = {relax, n: 0, pot: 0, idle: false}; let ordinary = 0, lastAct = 0;
  const act = () => { lastAct = t; };
  if (relax) { const b = document.createElement("button"); b.className = "fish-done"; b.id = "fish-done"; b.textContent = "Finish"; b.onclick = () => { if (SP.G.on) { b.remove(); card = null; msgT = 0; draw(); MO.cue("stop"); SP.endGame(); } }; $("#g-body").appendChild(b); }
  const CAST_DPS = 700, RMAX = 9;   // a rod throw; cranking speed (rad/s) at the bar's right end
  let rz = 0.5, rzv = 0, rzT = 0.5, dot = 0, prog = 0, esc = 0, started = performance.now();
  const TIME = 90, WATER = h * 0.42;
  let st = "ready", t = 0, last = performance.now(), score = 0, catches = [], dist = 0, bob = {x: w * 0.5, y: WATER, dip: 0}, castT = 0, power = 0;
  let nextNib = 0, biteAt = 0, fish = null, fd = 0, tension = 0, over = 0, pullT = 0, pulling = false, msg = "", msgT = 0, reelF = 0, lastReelCue = 0, spin = 0;
  const quiet = () => MO.hogSound();
  const say = (m, s = 1.6) => { msg = m; msgT = s; };
  let lastSt = "ready";   // the hedgehog's own cast whoosh only while a cast is possible, not while reeling
  const syncReflex = () => { if (st === lastSt) return; const r = st === "ready" ? undefined : "-"; lastSt = st; if (r !== MO.reflex) { MO.reflex = r; MO.ping(); } };
  function cast(p) {
    act(); if (st !== "ready" || !SP.G.on) return;
    if (card) { if (card.t > 0.6) card.t = Math.max(card.t, card.dur - 0.25); return; }   // a tap or throw closes the catch card
    power = clamp(p || 0.5, 0.15, 1); st = "cast"; castT = 0; dist = 0.25 + power * 0.7;
    if (!quiet()) SP.tone(900, 300, .35, "sine", .08);
  }
  function strike() {
    act(); if (st === "wait") { say("wait for the bobber to dip…", 1.1); return; }   // v0.5.4: no penalty, the line stays out
    if (st !== "bite") return;
    const i = FB.pick(W), sp = Wd.fish[i], kg = FB.rollKg(sp); fish = {sp, i, kg, n: sp.n, str: FB.strength(W, i), pts: FB.pts(W, i, kg)};
    st = "fight"; fd = dist; prog = 0; esc = 0; rz = 0.5; rzT = 0.5; rzv = 0; dot = 0; say("fish on! reel!", 1.2); MO.cue("bite");
  }
  MO.h.swing = d => { if (st === "ready" && d.dps >= CAST_DPS && performance.now() - started > 1500) cast(clamp((d.dps - CAST_DPS) / 900 + 0.35, 0.35, 1)); };
  MO.h.noseDown = () => { if (card) return cast(); if (st === "ready") say("throw him like a fishing rod to cast", 1.4); else strike(); };
  swipeIn(cv, (a, b) => { if (card) return cast(); if (live()) return; const dy = a[1] - b[1], dt = Math.max(30, b[2] - a[2]); if (st === "ready" && dy > 30) cast(clamp(dy / dt / 2.2, 0.15, 1)); else if (st === "bite" || st === "wait") strike(); },
    (a, p, down) => { if (live() || st !== "fight" || down) return; const ang = Math.atan2(p[1] - h * 0.75, p[0] - w * 0.8); if (spin !== null && !isNaN(spin)) { let d = ang - spin; d = Math.atan2(Math.sin(d), Math.cos(d)); reelF = Math.min(9, reelF + Math.abs(d) * 18); } spin = ang; });
  SP.G.key = e => { if (e.key === " ") { e.preventDefault(); if (st === "ready") cast(0.6); else strike(); } if (e.key === "ArrowUp" && st === "fight") reelF = Math.min(9, reelF + 3); };
  const zoneW = () => fish ? (0.34 - fish.str * 0.12) * (1 - 0.05 * W) : 0.3;
  function land() {   // into the book: a catch card with the weight, a record, bingo lines, a new water
    act(); const f = fish, res = FB.record(W, f.i, f.kg); score += f.pts;
    f.ac = f.pts / 2; if (relax && f.i !== 8) { f.ac = Math.min(f.ac, CAP - ordinary); ordinary += f.ac; } R.pot += f.ac; R.n++; catches.push(f.n); st = "ready"; fish = null;
    if (res.isNew) EXT.fish.news.push(f.n);
    const big = res.lines.length || res.full || res.unlocked != null; card = {f, res, t: 0, dur: big ? 3.6 : 2.5};
    MO.cue("splash"); setTimeout(() => MO.cue("catch"), 250); if (!quiet()) SP.SND.level();
    if (big) { SP.blush(); for (let k = 0; k < 60; k++) parts.push({x: w / 2, y: h * .3, vx: (Math.random() - .5) * 420, vy: -120 - Math.random() * 320, life: 1.4 + Math.random(), col: ["#f2c94c", "#e0452c", "#5b6fd6", "#6fbf4a", "#fffdf6"][k % 5], r: 2 + Math.random() * 3}); setTimeout(() => SP.SND.coin && SP.SND.coin(), 400); }
    if (f.sp.key === "pond.golden") { SP.blush(); SP.moment && SP.moment("golden"); SP.earn && SP.earn("goldfish"); }
    if (res.lines.length && SP.moment) SP.moment("bingo"); if (res.unlocked != null && SP.moment) SP.moment("water");   // v0.6.8 letter moments
  }
  function step(dt) {
    reelF *= Math.exp(-dt * 3);                     // touch reel winds down
    const reel = live() ? Math.min(9, gyroRate() * MO.sens("fish")) : reelF;   // rad/s of turning the hedgehog
    if (st === "cast") { castT += dt; if (castT > 0.9) { st = "wait"; nextNib = t + 1 + Math.random() * 2; biteAt = t + 3 + Math.random() * 6; MO.cue("splash"); } }
    else if (st === "wait") {
      if (t > nextNib && t < biteAt - 0.5) { bob.dip = 0.35; MO.cue("tick"); /* a nibble: a light tap */ nextNib = t + 0.8 + Math.random() * 1.6; }
      if (t > biteAt) { st = "bite"; bob.dip = 1; biteAt = t + 0.95 - 0.06 * W; MO.cue("bite"); if (!quiet()) SP.tone(300, 200, .2, "square", .06); }
    } else if (st === "bite") { bob.dip = 1; if (t > biteAt) { st = "wait"; biteAt = t + 2 + Math.random() * 5; nextNib = t + 1; say("missed it…", 1.2); } }
    else if (st === "fight") {
      // the zone drifts like a fighting fish: a slow sway plus random tugs, stronger fish tug harder
      if (t > rzv) { rzT = 0.5 + (Math.random() - 0.5) * (0.25 + 0.35 * fish.str); rzv = t + 0.9 + Math.random() * 1.6; }   // a new tug every 1–2.5 s
      rz += clamp(rzT - rz, -1, 1) * Math.min(1, dt * (0.6 + fish.str)); rz = clamp(rz, 0.2, 0.8);
      dot += (clamp(reel / RMAX, 0, 1) - dot) * Math.min(1, dt * 5);   // smoothed, so a jerky crank doesn't jump
      const half = zoneW() / 2, off = Math.abs(dot - rz) / half;
      if (off <= 1) { prog += dt * (0.07 + 0.09 * (1 - off)) / (0.6 + fish.str * 0.5); esc = Math.max(0, esc - dt * 1.2); pulling = false; }
      else { esc += dt; pulling = true; }
      fd = dist * (1 - prog);
      if (reel > 2.5 && t - lastReelCue > 0.7) { MO.cue("reel"); lastReelCue = t; }
      if (esc > ESC) { st = "ready"; say("it got away…", 1.8); MO.cue("oops"); if (!quiet()) SP.SND.no(); fish = null; }
      else if (prog >= 1) land();
    }
    bob.dip *= Math.exp(-dt * 5);
  }
  function draw() {
    FB.scene(W, c, w, h, WATER, t);   // v0.6.1: the water you chose (fishbook.js), with its own jetty, quay, rocks or boat
    const sx = w * 0.82, sy = WATER - 22; hogSide(c, sx + 6, WATER - 6, 0.56, -1);
    const tipX = sx - 30 - (st === "fight" ? 6 : 0), tipY = sy - 60 + (st === "fight" ? (pulling ? 16 : 7) + Math.sin(t * 9) * 2 : 0); c.strokeStyle = "#3a2a1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx - 10, sy - 4); c.quadraticCurveTo(sx - 18, sy - 40, tipX, tipY); c.stroke();
    // line + bobber / lure
    if (st !== "ready") {
      const k = st === "cast" ? Math.min(1, castT / 0.9) : 1, bx = sx - 40 - (sx - 60) * (st === "fight" ? fd : dist) * (st === "cast" ? k : 1) * 0.95;
      const by = st === "cast" ? WATER - Math.sin(k * Math.PI) * h * 0.25 : WATER + bob.dip * 10 + Math.sin(t * 3) * 1.5;
      c.strokeStyle = st === "fight" && esc > 1 ? "#e04030" : "#ffffffcc"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tipX, tipY); c.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) + (st === "fight" ? 10 : 40), bx, by); c.stroke();
      if (st === "fight") { c.globalAlpha = .88; FB.drawFish(c, fish.sp, bx - 6, by + 26 + Math.sin(t * 9) * 4, 24 + 22 * clamp(Math.log10(fish.kg * 10 + 1) / 4, 0, 1), {wig: Math.sin(t * 7) * 2, dir: -1, ph: t * 6, glow: false}); c.globalAlpha = 1; }
      else { c.fillStyle = "#e03a2a"; c.beginPath(); c.arc(bx, by - 4, 6, Math.PI, 0); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(bx, by - 4, 6, 0, Math.PI); c.fill(); }
    }
    if (st === "fight") {     // v0.5.4 reel bar: keep the dot (your cranking speed) in the green zone; progress above it
      const bw = w * 0.76, bx = w * 0.12, by = h * 0.86, zw = zoneW();
      c.fillStyle = "rgba(29,23,18,.6)"; c.beginPath(); c.roundRect(bx - 12, by - 44, bw + 24, 78, 16); c.fill();
      c.fillStyle = "#ffffff26"; c.beginPath(); c.roundRect(bx, by, bw, 18, 9); c.fill();
      c.fillStyle = esc > 0.2 ? "#e0a030" : "#5fbf4a"; c.beginPath(); c.roundRect(bx + bw * (rz - zw / 2), by, bw * zw, 18, 9); c.fill();
      c.fillStyle = "#ffffff66"; c.fillRect(bx + bw * rz - 1, by + 2, 2, 14);
      c.fillStyle = "#fffdf6"; c.beginPath(); c.arc(bx + bw * dot, by + 9, 9, 0, TAU); c.fill(); c.strokeStyle = "#1d1712"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#ffffff26"; c.beginPath(); c.roundRect(bx, by - 26, bw, 8, 4); c.fill(); c.fillStyle = "#7fd0f0"; c.beginPath(); c.roundRect(bx, by - 26, bw * clamp(prog, 0, 1), 8, 4); c.fill();
      if (esc > 0) { c.fillStyle = "#e04030"; c.beginPath(); c.roundRect(bx, by + 24, bw * clamp(esc / ESC, 0, 1), 5, 2.5); c.fill(); }
      c.font = "600 12px Fredoka, Nunito, sans-serif"; c.fillStyle = "#fffdf6"; c.textAlign = "left"; c.fillText("reeling in", bx, by - 32);
      c.textAlign = "right"; c.fillText(dot < rz - zw / 2 ? "crank faster ▶" : dot > rz + zw / 2 ? "◀ slower" : "keep it there!", bx + bw, by - 32);
    }
    chip(c, `${Wd.n} · ${relax ? "" : Math.max(0, Math.ceil(TIME - clock)) + " s · "}${catches.length} caught`, 14, 28);
    if (card) catchCard(); for (const p of parts) { c.globalAlpha = clamp(p.life, 0, 1); c.fillStyle = p.col; c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r * 1.6); } c.globalAlpha = 1;
    if (msgT > 0 && !card) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, h * 0.25, "center", 24); c.globalAlpha = 1; }
    if (card) return;
    if (st === "ready" && t < 10) hint(c, how("Throw the hedgehog like a fishing rod to cast. When the bobber dips: nose! Then crank him round like a reel.", "Flick up to cast, tap when the bobber dips, then draw circles to reel."), w, h * 0.97);
    else if (st === "wait" && catches.length === 0) hint(c, how("Wait… press the nose when the bobber dips under", "Wait… tap when the bobber dips under"), w, h * 0.97);
    else if (st === "fight" && catches.length === 0) hint(c, how("Crank him round like a reel: the faster you turn, the further right the dot", "Draw circles: the faster, the further right the dot"), w, h * 0.74);
  }
  function catchCard() {   // the fish you just landed, its weight, and what it did for the book
    const {f, res} = card, a = clamp(Math.min(card.t * 5, (card.dur - card.t) * 4), 0, 1), cw = Math.min(w - 28, 330), x0 = w / 2 - cw / 2;
    const extra = res.lines.length + (res.full ? 1 : 0) + (res.unlocked != null ? 1 : 0), ch = 236 + extra * 26, y0 = Math.max(46, h * .4 - ch / 2);
    c.globalAlpha = a; c.fillStyle = "#14201ef2"; c.beginPath(); c.roundRect(x0, y0, cw, ch, 22); c.fill();
    if (f.i === 8) { c.strokeStyle = "#e7b53a"; c.lineWidth = 2.5; c.stroke(); }
    const sh = f.sp.look.s, L = cw * (sh === "oar" ? .9 : sh === "eel" ? .78 : sh === "sun" ? .36 : sh === "flat" ? .42 : sh === "bike" ? .5 : .62);
    const glow = c.createRadialGradient(w / 2, y0 + 70, 10, w / 2, y0 + 70, cw * .45); glow.addColorStop(0, "#ffffff22"); glow.addColorStop(1, "#ffffff00"); c.fillStyle = glow; c.fillRect(x0, y0, cw, 140);
    FB.drawFish(c, f.sp, w / 2, y0 + 72 + Math.sin(card.t * 3) * 3, L, {wig: Math.sin(card.t * 5) * .6});
    if (res.isNew) { c.fillStyle = "#e0452c"; c.beginPath(); c.roundRect(x0 + 12, y0 + 12, 62, 24, 12); c.fill(); c.fillStyle = "#fff"; c.font = "700 13px Fredoka, Nunito, sans-serif"; c.textAlign = "center"; c.fillText("NEW!", x0 + 43, y0 + 28.5); }
    c.textAlign = "center"; c.fillStyle = "#f6f1e4"; c.font = "600 23px Fredoka, Nunito, sans-serif"; c.fillText(f.sp.n, w / 2, y0 + 150);
    c.font = "500 13.5px Fredoka, Nunito, sans-serif"; c.fillStyle = "#b9c4bc"; c.fillText(`${f.sp.loc ? f.sp.loc + " · " : ""}${f.i === 8 ? "Legendary" : FB.RARITY[Math.floor(f.i / 3)]}`, w / 2, y0 + 170);
    c.font = "600 19px Fredoka, Nunito, sans-serif"; c.fillStyle = "#f6f1e4"; c.fillText(`${FB.fmtKg(f.kg)}  ·  ${f.ac ? `+${f.ac} 🌰` : "acorn bag full"}`, w / 2, y0 + 198);
    c.font = "500 13px Fredoka, Nunito, sans-serif"; c.fillStyle = res.rec ? "#f8dc7a" : "#9aa8a0"; c.fillText(res.isNew ? "Added to your fish book" : res.rec ? `New record! (was ${FB.fmtKg(res.prev)})` : `Your record: ${FB.fmtKg(res.prev)}`, w / 2, y0 + 220);
    let y = y0 + 248; c.font = "700 16px Fredoka, Nunito, sans-serif";
    for (const li of res.lines) { c.fillStyle = "#f8dc7a"; c.fillText(`BINGO! ${li < 3 ? "Row" : li < 6 ? "Column" : "Diagonal"} +${FB.lineBonus(W)} 🌰`, w / 2, y); y += 26; }
    if (res.full) { c.fillStyle = "#ffe9a0"; c.fillText(`FULL CARD! +${FB.fullBonus(W)} 🌰`, w / 2, y); y += 26; }
    if (res.unlocked != null) { c.fillStyle = "#9fe3ff"; c.fillText(`New water: ${FB.WATERS[res.unlocked].n}!`, w / 2, y); }
    c.globalAlpha = 1;
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt; msgT -= dt;
    if (card) { card.t += dt; if (card.t >= card.dur) card = null; } else clock += dt;   // the clock waits while you admire the fish
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } parts = parts.filter(p => p.life > 0);
    step(dt); syncReflex(); draw(); SP.G.score = relax ? catches.length : score; $("#g-score").textContent = SP.G.score;
    if (relax && st !== "fight" && t - lastAct > IDLE) { R.idle = true; MO.cue("stop"); return SP.endGame(); }
    if (!relax && clock >= TIME && !card) { MO.cue("stop"); return SP.endGame(); }
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.fish.peek = () => ({st, score, catches, prog, esc, dot, rz, fd, fish: fish && fish.n, W, card: card && {n: card.f.n, kg: card.f.kg, res: card.res, ac: card.f.ac}, clock, relax, pot: R.pot, cap: CAP});   // for tests
  EXT.fish.ctl = {cast, strike, reel: v => { reelF = v; }, land: (i, kg) => { const sp = Wd.fish[i]; fish = {sp, i, kg: kg || FB.rollKg(sp), n: sp.n, str: FB.strength(W, i), pts: 0}; fish.pts = FB.pts(W, i, fish.kg); land(); }, time: s => { clock = s; }, idle: s => { lastAct = t - s; }};
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.fish = {title: "Fishing", icon: "i-fish", fx: () => window.SPENCER_FISH.picker() + (MO.here() ? MO.fxPanel("fish") : ""), wireFx: () => { window.SPENCER_FISH.wirePicker(); MO.wireFx("fish"); },
  summary: () => { const n = EXT.fish.news || []; return `${n.length ? `New in your book: ${n.map(x => SP.esc(x)).join(", ")}.<br>` : ""}<button class="fb-open" data-fbook="" style="margin-top:8px">📖 Fish book</button>`; },
  intro: () => `${window.SPENCER_FISH.mode() === "relax" ? "No clock: tap Finish when you're done." : `How many points in 90 seconds? Best: ${SP.S.best.fish || 0}.`} ${how("Throw him like a fishing rod to cast. A hard buzz is a bite: press his nose! Then turn him like a reel and keep the dot in the green.", "Flick up to cast, tap when the bobber dips, then draw circles to reel and keep the dot in the green.")}`,
  start: fishing, stop: () => { MO.reflex = undefined; MO.cue("stop"); stopMotion(); window.SPENCER_FISH.closeBook(); },
  reward: s => EXT.fish.run && EXT.fish.run.relax ? EXT.fish.run.pot : Math.round(s / 2),
  noBest: () => !!(EXT.fish.run && EXT.fish.run.relax),   // a relaxed session never touches the challenge's high score
  endText: a => { const r = EXT.fish.run; if (!r || !r.relax) return null; const k = `${r.n} fish`;
    return {t: r.n ? "A good day's fishing" : "Nothing bit today", p: `${r.idle ? "It was quiet, so Spencer packed up. " : ""}${k} caught · +${a} acorns`, s: `${k} caught${a ? ` · +${a} acorns` : ""}`}; }};

/* Balance v2 (owner: "impossible"): seen from BEHIND, so tilting the hedgehog right moves Spencer's head right on screen too
   (side view + roll was a mirror puzzle), and the head now follows the tilt directly (no momentum to fight).
   Tilt toward the side the acorn leans. Tuned offline (python model + simulated players with 250–400 ms reactions, careful and
   over-correcting): even a sloppy player gets about a minute, a steady one much longer; it slowly gets harder. */
function balance() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "balance";
  let th = 0.03, dist = 0, t = 0, last = performance.now(), lives = 3, gust = 0, gustAt = 6, warn = false, fall = 0, msg = "", msgT = 0, lastWob = 0;
  let roll0 = MO.roll, keyX = 0, touchX = null, inS = 0, best = SP.S.best.balance || 0;
  const quiet = () => MO.hogSound();
  MO.h.noseDown = () => { roll0 = MO.roll; msg = "straight = here"; msgT = 1; };
  swipeIn(cv, () => { touchX = null; }, (a, p) => { if (!live()) touchX = (p[0] / w - 0.5) * 2.4; });
  SP.G.key = e => { if (e.key === "ArrowLeft") keyX = -1; if (e.key === "ArrowRight") keyX = 1; };
  SP.G.keyup = () => { keyX = 0; };
  const input = () => live() ? clamp((MO.roll - roll0) * MO.sens("balance") / 0.35, -1, 1) : touchX !== null ? clamp(touchX, -1, 1) : keyX;   // 20° tilt = full
  function step(dt) {
    inS += (input() - inS) * Math.min(1, dt * 10);
    if (fall > 0) { fall -= dt; if (fall <= 0) th = 0.03 * (Math.random() < .5 ? -1 : 1); return; }
    const speed = 1 + Math.min(1.5, dist / 400);
    if (t > gustAt - 0.9 && !warn) { warn = true; gust = (Math.random() < .5 ? -1 : 1) * (0.5 + Math.random() * 0.5) * speed; MO.cue("wobble"); }
    const g = t > gustAt && t < gustAt + 1 ? gust : 0; if (t > gustAt + 1) { gustAt = t + 3.5 + Math.random() * 4; warn = false; }
    th += (0.6 * Math.sin(th) * speed - 1.5 * inS + 0.4 * g) * dt;     // the acorn leans further by itself; the head pushes it back
    dist += dt * 5 * speed;
    if (Math.abs(th) > 0.55 && t - lastWob > 0.6) { MO.cue("wobble"); lastWob = t; if (!quiet()) SP.tone(500, 420, .05, "triangle", .05); }
    if (Math.abs(th) > 1.0) {
      lives--; fall = 1.3; msg = lives > 0 ? "oops! the acorn fell" : "the last acorn fell!"; msgT = 1.4; MO.cue("drop"); MO.cue("oops"); if (!quiet()) SP.SND.no();
      if (lives <= 0) setTimeout(() => SP.G.on && SP.endGame(), 1400);
    }
  }
  function draw() {
    // v0.5.4 art pass: a summer lane – sun, drifting clouds, two rows of far hills, fence posts and flowers along a lane
    // that runs toward the horizon, round trees and pines passing by
    const HZ = h * 0.34, g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, "#9fd0ea"); g.addColorStop(1, "#eaf4dc"); c.fillStyle = g; c.fillRect(0, 0, w, HZ);
    const sg = c.createRadialGradient(w * 0.8, HZ * 0.28, 4, w * 0.8, HZ * 0.28, 70); sg.addColorStop(0, "#fff7d0"); sg.addColorStop(0.3, "#fff1b0aa"); sg.addColorStop(1, "#fff1b000"); c.fillStyle = sg; c.fillRect(0, 0, w, HZ);
    c.fillStyle = "#fff7d0"; c.beginPath(); c.arc(w * 0.8, HZ * 0.28, 16, 0, TAU); c.fill();
    c.fillStyle = "#ffffffd0"; for (let i = 0; i < 3; i++) { const cx = ((i * 160 - dist * (3 + i)) % (w + 160) + w + 160) % (w + 160) - 80, cy = HZ * (0.2 + i * 0.18); c.beginPath(); c.ellipse(cx, cy, 30, 8, 0, 0, TAU); c.ellipse(cx + 18, cy - 6, 18, 8, 0, 0, TAU); c.fill(); }
    c.fillStyle = "#b5cf9a"; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= w; x += 12) c.lineTo(x, HZ - 18 - 12 * Math.sin(x / 50 + 2)); c.lineTo(w, HZ); c.fill();
    c.fillStyle = "#8fb868"; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= w; x += 12) c.lineTo(x, HZ - 8 - 7 * Math.sin(x / 34)); c.lineTo(w, HZ); c.fill();
    const gg = c.createLinearGradient(0, HZ, 0, h); gg.addColorStop(0, "#8fb85c"); gg.addColorStop(1, "#6f9e3e"); c.fillStyle = gg; c.fillRect(0, HZ, w, h - HZ);
    // the lane into the distance, stripes scrolling toward us
    c.fillStyle = "#c9ab74"; c.beginPath(); c.moveTo(w * 0.465, HZ); c.lineTo(w * 0.535, HZ); c.lineTo(w * 0.87, h); c.lineTo(w * 0.13, h); c.fill();
    c.fillStyle = "#e2cc98"; c.beginPath(); c.moveTo(w * 0.47, HZ); c.lineTo(w * 0.53, HZ); c.lineTo(w * 0.85, h); c.lineTo(w * 0.15, h); c.fill();
    for (let i = 0; i < 9; i++) { const k = ((i / 9 + dist * 0.02) % 1), y = HZ + (h - HZ) * k * k, hw = (0.03 + 0.32 * k * k) * w; c.fillStyle = "#cfb47e"; c.fillRect(w / 2 - hw * 0.8, y, hw * 1.6, 1 + 4 * k * k); }
    for (let i = 0; i < 14; i++) { const k = ((i / 14 + dist * 0.02) % 1), y = HZ + (h - HZ) * k * k, s2 = 0.15 + 1.3 * k * k;   // fence posts + flowers
      for (const side of [-1, 1]) { const x = w / 2 + side * (0.045 + 0.4 * k * k) * w; c.fillStyle = "#8a6a44"; c.fillRect(x - 2 * s2, y - 16 * s2, 4 * s2, 16 * s2);
        if (i % 2) { const fx = w / 2 + side * (0.1 + 0.62 * k * k) * w; c.fillStyle = ["#ffffff", "#f2c94c", "#ff9fb0", "#b088e6"][i % 4]; c.beginPath(); c.arc(fx, y - 3 * s2, 3.2 * s2, 0, TAU); c.fill(); } } }
    for (let i = 0; i < 8; i++) { const k = ((i / 8 + dist * 0.02) % 1), y = HZ + (h - HZ) * k * k, s = 0.2 + 1.6 * k * k, side = i % 2 ? 1 : -1, x = w / 2 + side * (0.09 + 0.6 * k * k) * w;
      c.fillStyle = "#00000022"; c.beginPath(); c.ellipse(x, y, 18 * s, 5 * s, 0, 0, TAU); c.fill();
      if (i % 3 === 2) { c.fillStyle = "#3f6a2a"; for (let l = 0; l < 3; l++) { c.beginPath(); c.moveTo(x - (16 - l * 4) * s, y - (10 + l * 14) * s); c.lineTo(x, y - (34 + l * 14) * s); c.lineTo(x + (16 - l * 4) * s, y - (10 + l * 14) * s); c.fill(); } c.fillStyle = "#6b4a2a"; c.fillRect(x - 2.5 * s, y - 10 * s, 5 * s, 10 * s); continue; }
      c.fillStyle = "#6b4a2a"; c.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s);
      c.fillStyle = "#4f7a30"; for (const [ox, oy, r] of [[-9, -28, 13], [9, -30, 13], [0, -40, 15]]) { c.beginPath(); c.arc(x + ox * s, y + oy * s, r * s, 0, TAU); c.fill(); }
      c.fillStyle = "#6f9a44"; c.beginPath(); c.arc(x - 4 * s, y - 44 * s, 7 * s, 0, TAU); c.fill(); }
    if (warn || (t > gustAt && t < gustAt + 1)) { c.strokeStyle = "#ffffffaa"; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const y = h * (0.18 + i * 0.07), x = gust > 0 ? ((t * 420 + i * 110) % (w + 100)) - 100 : w - ((t * 420 + i * 110) % (w + 100)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60 * Math.sign(gust), y); c.stroke(); } }
    // Spencer from behind, leaning with your tilt
    const cx = w / 2, cy = h * 0.74, lean = inS * 0.28, bob = Math.sin(dist * 1.6) * 3;
    c.save(); c.translate(cx, cy + bob); c.rotate(lean);
    c.fillStyle = "#3a2a1a"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 30, 52 + Math.sin(dist * 1.6 + (k > 0 ? 0 : Math.PI)) * 4, 13, 9, 0, 0, TAU); c.fill(); }
    c.fillStyle = "#e9dcc4"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 46, -40, 14, 17, k * 0.4, 0, TAU); c.fill(); }   // ears peeking out
    c.fillStyle = "#00000030"; c.beginPath(); c.ellipse(0, 60, 66, 12, 0, 0, TAU); c.fill();
    { const qg = c.createRadialGradient(-14, -22, 6, 0, 0, 70); qg.addColorStop(0, "#7a573a"); qg.addColorStop(1, "#3e2b1e"); c.fillStyle = qg;
      c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = i % 2 ? 66 : 56; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92 + (Math.sin(a) > 0.6 ? 4 : 0)); } c.closePath(); c.fill(); }
    c.strokeStyle = "#3f2816"; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 46; i++) { const a = (i * 2.4) % TAU, r = 14 + (i * 37 % 40); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x * 1.12, y * 1.12 + 9); c.stroke(); }
    // the stick + acorn on his head (pivot on top of the head)
    const px = 0, py = -50, L = 110;
    if (fall <= 0) {
      const ang = th - lean, ax = px + Math.sin(ang) * L, ay = py - Math.cos(ang) * L;
      c.strokeStyle = "#7a5226"; c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(ax, ay); c.stroke();
      c.save(); c.translate(ax, ay); c.rotate(ang); c.fillStyle = "#c98a3c"; c.beginPath(); c.ellipse(0, -4, 17, 21, 0, 0, TAU); c.fill(); c.fillStyle = "#7a5226"; c.beginPath(); c.ellipse(0, -17, 20, 10, 0, Math.PI, 0); c.fill(); c.fillRect(-2, -34, 4, 8); c.restore();
    }
    c.restore();
    // lean meter: where the acorn is going, and which way to tilt
    const mw = w * 0.6, mx = w * 0.2, my = h * 0.12; c.fillStyle = "#0005"; c.beginPath(); c.roundRect(mx, my, mw, 12, 6); c.fill();
    c.fillStyle = "#5fbf4a"; c.fillRect(w / 2 - mw * 0.12, my, mw * 0.24, 12);
    const k = clamp(th / 1.0, -1, 1); c.fillStyle = Math.abs(k) > 0.55 ? "#e04030" : "#f6f1e4"; c.beginPath(); c.arc(w / 2 + k * mw / 2, my + 6, 10, 0, TAU); c.fill();
    if (fall <= 0 && Math.abs(th) > 0.3) hud(c, th > 0 ? "tilt right ▶" : "◀ tilt left", w / 2, my + 40, "center", 18);
    if (fall > 0) { const q = 1.3 - fall; c.fillStyle = "#c98a3c"; c.beginPath(); c.ellipse(cx + Math.sign(th) * (60 + q * 90), cy - 160 + q * q * 260, 15, 19, q * 5, 0, TAU); c.fill(); }
    chip(c, `${Math.floor(dist)} m · acorns: ${Math.max(0, lives)}${best ? " · best " + best : ""}`, 14, 28);
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, h * 0.3, "center", 24); c.globalAlpha = 1; }
    if (t < 6) hint(c, how("Hold the hedgehog nose away from you. Tilt it the way the acorn leans. Nose press = this is straight.", "Hold your finger on the side the acorn leans to."), w, h * 0.97);
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt; msgT -= dt;
    step(dt); draw(); const score = Math.floor(dist); SP.G.score = score; $("#g-score").textContent = score;
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.balance.peek = () => ({th, dist, lives, fall});   // for tests
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.balance = {title: "Acorn balance", icon: "i-acorn2", fx: () => MO.here() ? MO.fxPanel("balance") : "", wireFx: () => MO.wireFx("balance"),
  intro: () => `Spencer carries an acorn on a stick on his head. ${how("Hold the hedgehog with its nose pointing away from you and tilt it toward the side the acorn leans: Spencer's head follows. It buzzes before a gust of wind. Press the nose to set \"straight\".", "Hold your finger on the side the acorn leans to.")} Three acorns: how far can he walk?`,
  start: balance, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => Math.round(s / 6)};

/* ===================== 10. Nail salon (v0.5) =====================
   Customers come in with a wish for each nail. Tilt the hedgehog left / right to pick a polish (his cheeks glow in it),
   hold the nose to paint the next nail: let go when it's full (too long = it runs over the edge). Then shake him to dry.
   Touch: tap a bottle, hold anywhere on the paw to paint, rub / tap the fan quickly to dry. */
const POLISH = [["red", "#d0251c", "d01810"], ["pink", "#f27ba5", "ff3070"], ["coral", "#ff8a5c", "ff5020"], ["purple", "#9a62d8", "7020d0"],
  ["blue", "#3d82dc", "1050ff"], ["mint", "#56c9a3", "10d070"], ["gold", "#e8b830", "ffa000"]];
const GUESTS = [["Spencer", "#5b3b22", "#e9dcc4"], ["Miss Mouse", "#9a9aa6", "#f2c6cc"], ["Bunny", "#efe9e2", "#f6c3cf"], ["Fox", "#d9762b", "#fbe6d0"],
  ["Frog", "#6eae45", "#c9e49b"], ["Little bear", "#8a5a33", "#d9b48c"], ["Owl", "#a7835c", "#f1dfbf"]];
/* v0.5.4 art pass: every guest gets its own face (before, all were the same round head with bear ears) */
function guestFace(c, name, x, y, fur, light, happy, t) {
  const blink = (t % 4.2) < 0.12, eye = (ex, ey, r = 4) => { c.fillStyle = "#1d1712"; if (blink) c.fillRect(ex - r, ey - 1, r * 2, 2); else { c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex - r * 0.3, ey - r * 0.35, r * 0.32, 0, TAU); c.fill(); } };
  const smile = (my, r = 9) => { c.strokeStyle = "#1d1712"; c.lineWidth = 2.5; c.lineCap = "round"; c.beginPath(); const up = happy >= 0; c.arc(x, my - (up ? happy * 3 : -6), r, up ? 0.2 * Math.PI : 1.2 * Math.PI, up ? 0.8 * Math.PI : 1.8 * Math.PI); c.stroke(); };
  const blush = dy => { c.fillStyle = "#ff8fa866"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 21, y + dy, 7, 4, 0, 0, TAU); c.fill(); } };
  const circ = (cx, cy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); };
  c.save();
  if (name === "Spencer") {               // quills all round the top, a pale face, a little snout
    c.fillStyle = fur; c.beginPath(); for (let i = 0; i <= 18; i++) { const a = Math.PI * (0.92 + i / 18 * 1.16), r = i % 2 ? 50 : 38; c.lineTo(x + Math.cos(a) * r, y + 4 + Math.sin(a) * r); } c.closePath(); c.fill();
    circ(x - 24, y - 22, 8, "#c9a37a"); circ(x + 24, y - 22, 8, "#c9a37a");
    c.fillStyle = light; c.beginPath(); c.ellipse(x, y + 6, 30, 27, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y + 16, 13, 11, 0, 0, TAU); c.fill();
    eye(x - 12, y); eye(x + 12, y); circ(x, y + 12, 5, "#1d1712"); blush(10); smile(y + 20, 7);
  } else if (name === "Miss Mouse") {     // big round ears, whiskers
    for (const k of [-1, 1]) { circ(x + k * 30, y - 24, 19, fur); circ(x + k * 30, y - 24, 12, light); }
    circ(x, y + 2, 32, fur); eye(x - 12, y - 2); eye(x + 12, y - 2); circ(x, y + 10, 4.5, "#ff8fa8");
    c.strokeStyle = "#5a5a66"; c.lineWidth = 1.2; for (const k of [-1, 1]) for (const d of [-3, 2]) { c.beginPath(); c.moveTo(x + k * 6, y + 11); c.lineTo(x + k * 30, y + 9 + d * 2); c.stroke(); }
    blush(10); smile(y + 18, 7);
  } else if (name === "Bunny") {          // long ears
    for (const k of [-1, 1]) { c.save(); c.translate(x + k * 13, y - 30); c.rotate(k * 0.15); c.fillStyle = fur; c.beginPath(); c.ellipse(0, -16, 10, 26, 0, 0, TAU); c.fill(); c.fillStyle = light; c.beginPath(); c.ellipse(0, -14, 5, 19, 0, 0, TAU); c.fill(); c.restore(); }
    circ(x, y + 2, 32, fur); eye(x - 12, y - 2); eye(x + 12, y - 2); c.fillStyle = "#ff8fa8"; c.beginPath(); c.moveTo(x - 4, y + 8); c.lineTo(x + 4, y + 8); c.lineTo(x, y + 13); c.fill();
    blush(10); smile(y + 18, 6);
  } else if (name === "Fox") {            // pointed ears, white cheeks
    for (const k of [-1, 1]) { c.fillStyle = fur; c.beginPath(); c.moveTo(x + k * 12, y - 22); c.lineTo(x + k * 34, y - 50); c.lineTo(x + k * 34, y - 10); c.fill(); c.fillStyle = "#3a2a1a"; c.beginPath(); c.moveTo(x + k * 28, y - 40); c.lineTo(x + k * 34, y - 50); c.lineTo(x + k * 33, y - 32); c.fill(); }
    circ(x, y, 32, fur); c.fillStyle = light; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 12, y + 15, 15, 11, k * -0.3, 0, TAU); c.fill(); }
    eye(x - 12, y - 4); eye(x + 12, y - 4); circ(x, y + 12, 4.5, "#1d1712"); smile(y + 20, 6);
  } else if (name === "Frog") {           // eyes on top, a wide smile
    c.fillStyle = fur; c.beginPath(); c.ellipse(x, y + 6, 38, 28, 0, 0, TAU); c.fill(); circ(x - 18, y - 18, 14, fur); circ(x + 18, y - 18, 14, fur);
    circ(x - 18, y - 18, 9, "#fff"); circ(x + 18, y - 18, 9, "#fff"); eye(x - 18, y - 18, 4.5); eye(x + 18, y - 18, 4.5);
    c.fillStyle = light; c.beginPath(); c.ellipse(x, y + 18, 24, 10, 0, 0, TAU); c.fill(); blush(8); smile(y + 8, 16);
  } else if (name === "Owl") {            // ear tufts, big eyes, a beak
    for (const k of [-1, 1]) { c.fillStyle = fur; c.beginPath(); c.moveTo(x + k * 14, y - 26); c.lineTo(x + k * 30, y - 46); c.lineTo(x + k * 32, y - 18); c.fill(); }
    circ(x, y + 2, 34, fur); c.fillStyle = light; c.beginPath(); c.ellipse(x, y + 14, 22, 20, 0, 0, TAU); c.fill();
    for (const k of [-1, 1]) { circ(x + k * 13, y - 4, 12, "#fff8ea"); eye(x + k * 13, y - 4, 6); }
    c.fillStyle = "#e0a21a"; c.beginPath(); c.moveTo(x - 5, y + 6); c.lineTo(x + 5, y + 6); c.lineTo(x, y + 15); c.fill();
  } else {                                // Little bear: round ears, a muzzle
    for (const k of [-1, 1]) { circ(x + k * 26, y - 26, 12, fur); circ(x + k * 26, y - 26, 6, light); }
    circ(x, y, 34, fur); c.fillStyle = light; c.beginPath(); c.ellipse(x, y + 12, 16, 12, 0, 0, TAU); c.fill();
    eye(x - 12, y - 4); eye(x + 12, y - 4); circ(x, y + 6, 5, "#1d1712"); blush(10); smile(y + 16, 6);
  }
  c.restore();
}
window.SPENCER_FACES = (c, n, x, y, f, l, hp, t) => guestFace(c, n, x, y, f, l, hp, t);   // for the art tests
function nails() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "nails";
  const TIME = 150;
  let t = 0, last = performance.now(), score = 0, served = 0, pick = 0, shownPick = -1, holdSent = 0, guest = null, msg = "", msgT = 0;
  let roll0 = MO.roll, painting = false, brushT = 0, keyHeld = false, fanTaps = 0, hogPaint = false; const pickH = MO.track();
  const quiet = () => MO.hogSound();
  function next() {
    const g = GUESTS[served % GUESTS.length], lv = Math.min(2, Math.floor(served / 2)), a = Math.floor(Math.random() * 7);
    let b = (a + 1 + Math.floor(Math.random() * 6)) % 7;
    const want = [0, 1, 2, 3, 4].map(i => lv === 0 ? a : lv === 1 ? (i % 2 ? b : a) : Math.floor(Math.random() * 7));
    guest = {g, want, col: [-1, -1, -1, -1, -1], fill: [0, 0, 0, 0, 0], smudge: [0, 0, 0, 0, 0], cur: 0, dry: 0, st: "paint", t0: t, in: 0};
  }
  next();
  const say = (m, s = 1.6) => { msg = m; msgT = s; };
  function startPaint() {
    if (!guest || guest.st !== "paint" || painting) return;
    const i = guest.cur;
    if (guest.col[i] >= 0 && guest.col[i] !== pick && guest.fill[i] > 0.05) { say("one colour per nail!", 1); MO.cue("tick"); return; }
    if (live()) pick = Math.round(pickH.steady(performance.now() / 1000, pick));   // v0.6.6: the polish she was on before the press wobble
    hogPaint = live(); guest.col[i] = pick; painting = true; brushT = 0; MO.cue("brush");
  }
  function stopPaint() {
    if (!painting) return; painting = false;
    const i = guest.cur;
    if (hogPaint) guest.fill[i] = Math.max(0, guest.fill[i] - MO.lag() * 0.6);   // v0.6.6: count the fill from the moment she let go, not when it reached the phone
    if (guest.fill[i] >= 0.85 || guest.smudge[i]) advance();
  }
  function advance() {
    const i = guest.cur; if (!quiet()) SP.tone(660 + i * 90, 880 + i * 90, .07, "sine", .05);
    if (i < 4) guest.cur++; else { guest.st = "dry"; say(how("all five! now shake him to dry", "all five! rub the fan to dry"), 1.8); MO.cue("ding"); }
  }
  function dry(k) {
    if (!guest || guest.st !== "dry") return;
    guest.dry = Math.min(1, guest.dry + k); MO.cue("dry"); if (!quiet()) SP.tone(300, 900, .15, "sine", .03);
    if (guest.dry >= 1) finish();
  }
  function finish() {
    let pts = 0;
    for (let i = 0; i < 5; i++) { const okCol = guest.col[i] === guest.want[i], f = guest.fill[i], neat = !guest.smudge[i] && f >= 0.9 && f <= 1.1; pts += (okCol ? 6 : 0) + (neat ? 4 : f >= 0.85 ? 2 : 0); }
    const stars = pts >= 46 ? 3 : pts >= 34 ? 2 : pts >= 20 ? 1 : 0, quick = Math.max(0, Math.round(20 - (t - guest.t0)));
    score += stars * 25 + (stars ? quick : 0); served++;
    guest.st = "done"; guest.stars = stars; guest.doneT = t;
    say(stars === 3 ? `${guest.g[0]} loves it! ★★★` : stars === 2 ? `${guest.g[0]} is happy ★★` : stars === 1 ? `${guest.g[0]}: hmm, okay ★` : `${guest.g[0]} wanted other colours…`, 2);
    MO.cue(stars >= 2 ? "polish" : stars ? "ding" : "oops"); if (stars === 3) SP.moment && SP.moment("salon"); if (!quiet()) (stars >= 2 ? SP.SND.level() : stars ? SP.SND.coin() : SP.SND.no());
  }
  MO.h.noseDown = startPaint; MO.h.noseUp = stopPaint;
  MO.h.shake = () => dry(0.4);
  // layout
  const shelfY = () => h * 0.1, bottleX = i => w * (0.1 + i * 0.8 / 6), pawC = () => [w / 2, h * 0.66];
  const nailPos = i => { const [px, py] = pawC(), a = -Math.PI / 2 + (i - 2) * 0.42, r = Math.min(w, h) * 0.3; return [px + Math.cos(a) * r * (i === 0 || i === 4 ? 1.06 : 1), py + Math.sin(a) * r * (i === 2 ? 1.08 : 1) + (i === 0 || i === 4 ? 26 : 0), a]; };
  const fan = () => [w * 0.86, h * 0.9, 30];
  const at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  let touchPaint = false;
  cv.onpointerdown = e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    const [x, y] = at(e);
    if (live() && y > shelfY() + 50) { roll0 = MO.roll; SP.toast("Centred: hold him like this for the middle bottle."); return; }
    if (y < shelfY() + 50) { pick = clamp(Math.round((x / w - 0.1) / (0.8 / 6)), 0, 6); return; }
    if (guest && guest.st === "dry") { dry(0.12); return; }
    if (!live()) { touchPaint = true; startPaint(); }
  };
  cv.onpointermove = e => { if (guest && guest.st === "dry" && e.buttons) { fanTaps += 1; if (fanTaps % 6 === 0) dry(0.08); } };
  cv.onpointerup = cv.onpointercancel = () => { if (touchPaint) { touchPaint = false; stopPaint(); } };
  SP.G.key = e => { if (e.key === "ArrowLeft") pick = Math.max(0, pick - 1); if (e.key === "ArrowRight") pick = Math.min(6, pick + 1); if (e.key === " " && !keyHeld) { e.preventDefault(); keyHeld = true; if (guest.st === "dry") dry(0.2); else startPaint(); } };
  SP.G.keyup = e => { if (e.key === " ") { keyHeld = false; stopPaint(); } };
  function step(dt) {
    if (live()) { const v = clamp((MO.roll - roll0) * MO.sens("nails") / 0.36, -1, 1); pick = clamp(Math.round(3 + v * 3.4), 0, 6); pickH.push(pick, performance.now() / 1000); }
    if (pick !== shownPick && t - holdSent > 0.2) { shownPick = pick; holdSent = t; MO.cue("hold", POLISH[pick][2]); }   // the cheeks show the polish
    if (guest.st === "done" && t - guest.doneT > 2.2) next();
    if (painting) {
      const i = guest.cur; guest.fill[i] += dt * 0.6; brushT += dt;
      if (brushT > 0.45) { brushT = 0; MO.cue("brush"); }
      if (!quiet() && Math.random() < dt * 12) SP.tone(1400 + Math.random() * 600, 900, .03, "triangle", .015);
      if (guest.fill[i] > 1.15 + (hogPaint ? MO.lag() * 0.6 : 0)) { guest.smudge[i] = 1; guest.fill[i] = 1.15; painting = false; say("oops, over the edge!", 1); MO.cue("oops"); advance(); }
    }
  }
  function nailShape(x, y, a, s) { c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 11 * s, 15 * s, 0, 0, TAU); c.restore(); }
  function draw() {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#fbe3ea"); g.addColorStop(1, "#f3d0dc"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff55"; for (let i = 0; i < 10; i++) c.fillRect(0, h * (0.25 + i * 0.08), w, 2);
    // v0.5.4 art pass: a salon – a round mirror with bulbs behind the guest, a counter with a towel under the paw
    c.fillStyle = "#e9b9c8"; c.beginPath(); c.ellipse(w / 2, h * 0.3, 74, 70, 0, 0, TAU); c.fill(); c.fillStyle = "#dff1f6"; c.beginPath(); c.ellipse(w / 2, h * 0.3, 62, 58, 0, 0, TAU); c.fill();
    c.fillStyle = "#ffffff99"; c.beginPath(); c.ellipse(w / 2 - 30, h * 0.3 - 26, 10, 22, 0.6, 0, TAU); c.fill();
    for (let k = 0; k < 9; k++) { const a = Math.PI * (1.05 + k / 8 * 0.9); c.fillStyle = "#fff4c4"; c.beginPath(); c.arc(w / 2 + Math.cos(a) * 74, h * 0.3 + Math.sin(a) * 70, 5, 0, TAU); c.fill(); }
    c.fillStyle = "#d9a3b5"; c.fillRect(0, h * 0.5, w, h * 0.5); c.fillStyle = "#e7b8c7"; c.fillRect(0, h * 0.5, w, 8);
    c.fillStyle = "#fffaf4"; c.beginPath(); c.roundRect(w * 0.16, h * 0.6, w * 0.68, h * 0.3, 18); c.fill(); c.fillStyle = "#f4dde6"; for (let k = 1; k < 4; k++) c.fillRect(w * 0.16, h * 0.6 + k * h * 0.075, w * 0.68, 3);
    // shelf + bottles
    c.fillStyle = "#c79a6b"; c.fillRect(w * 0.04, shelfY() + 26, w * 0.92, 8);
    POLISH.forEach(([n, col], i) => {
      const x = bottleX(i), y = shelfY(), sel = i === pick, s = sel ? 1.25 : 1;
      c.save(); c.translate(x, y + (sel ? -4 : 0)); c.scale(s, s);
      c.fillStyle = col; c.beginPath(); c.roundRect(-11, -4, 22, 28, 7); c.fill(); c.fillStyle = "#ffffff66"; c.fillRect(-7, 0, 4, 18);
      c.fillStyle = "#2b2b2b"; c.fillRect(-5, -18, 10, 14); c.restore();
      if (sel) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 18, y - 30, 36, 66, 10); c.stroke(); }
    });
    hud(c, POLISH[pick][0], bottleX(pick), shelfY() + 58, "center", 13);
    if (!guest) return;
    // the customer: face up top, paw in the middle
    const [px, py] = pawC(), G = guest.g, R = Math.min(w, h) * 0.24;
    const happy = guest.st === "done" ? guest.stars - 1 : 0.5;
    guestFace(c, G[0], w / 2, h * 0.3, G[1], G[2], happy, t);
    chip(c, G[0], w / 2, h * 0.3 + 62, "center", 13);
    c.fillStyle = G[1]; c.beginPath(); c.ellipse(px, py + 20, R * 0.75, R * 0.62, 0, 0, TAU); c.fill();
    for (let i = 0; i < 5; i++) { const [x, y, a] = nailPos(i), d = Math.hypot(x - px, y - py - 20); c.beginPath(); c.ellipse(px + (x - px) * 0.62, py + 20 + (y - py - 20) * 0.62, 19, d * 0.46, a + Math.PI / 2, 0, TAU); c.fill(); }   // fingers reach the nails
    c.fillStyle = G[2]; c.beginPath(); c.ellipse(px, py + 30, R * 0.38, R * 0.3, 0, 0, TAU); c.fill();
    for (let i = 0; i < 5; i++) {
      const [x, y, a] = nailPos(i), cur = guest.cur === i && guest.st === "paint";
      // the wish: a little dot above each nail
      const [wx, wy] = [x + Math.cos(a) * 34, y + Math.sin(a) * 34]; c.fillStyle = POLISH[guest.want[i]][1]; c.beginPath(); c.arc(wx, wy, 7, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
      nailShape(x, y, a, 1); c.fillStyle = "#fbefe6"; c.fill(); c.strokeStyle = cur ? "#ff4f8b" : "#c9a7a0"; c.lineWidth = cur ? 3.5 : 1.5; c.stroke();
      const f = guest.fill[i];
      if (f > 0 && guest.col[i] >= 0) {
        c.save(); nailShape(x, y, a, 1); c.clip(); c.fillStyle = POLISH[guest.col[i]][1];
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.fillRect(-12, 15 - 30 * Math.min(1, f), 24, 30 * Math.min(1, f)); c.restore(); c.restore();
        if (guest.smudge[i] || f > 1.02) { c.fillStyle = POLISH[guest.col[i]][1]; c.beginPath(); c.ellipse(x + Math.cos(a) * 16, y + Math.sin(a) * 16, 9, 5, a, 0, TAU); c.fill(); }
        if (guest.st !== "paint" && !guest.smudge[i]) { c.fillStyle = "#ffffffaa"; c.beginPath(); c.ellipse(x - 3, y - 4, 2.5, 6, a + Math.PI / 2, 0, TAU); c.fill(); }   // shine
      }
      if (cur) {   // fill meter next to the paw
        const mx = w * 0.07, my = h * 0.5, mh = h * 0.3; c.fillStyle = "#0002"; c.fillRect(mx, my, 14, mh); c.fillStyle = "#5fbf4a88"; c.fillRect(mx - 3, my + mh * (1 - 1.1 / 1.2), 20, mh * (0.2 / 1.2));
        c.fillStyle = guest.col[i] >= 0 ? POLISH[guest.col[i]][1] : "#ccc"; const k = Math.min(1.2, f) / 1.2; c.fillRect(mx, my + mh * (1 - k), 14, mh * k);
      }
    }
    if (guest.st === "dry") {
      const [fx, fy, fr] = fan(); c.fillStyle = "#fff"; c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.fill();
      c.save(); c.translate(fx, fy); c.rotate(t * 8 * (0.2 + guest.dry)); c.fillStyle = "#9ad0e8"; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(0, -14, 7, 13, 0, 0, TAU); c.fill(); } c.restore();
      c.fillStyle = "#0003"; c.fillRect(w * 0.2, h * 0.94, w * 0.6, 10); c.fillStyle = "#9ad0e8"; c.fillRect(w * 0.2, h * 0.94, w * 0.6 * guest.dry, 10);
      hud(c, how("shake him to dry!", "rub here to dry!"), w / 2, h * 0.92, "center", 16);
    }
    chip(c, `${Math.max(0, Math.ceil(TIME - t))} s · ${served} done`, 14, 28);
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, h * 0.45, "center", 22); c.globalAlpha = 1; }
    if (t < 7 && guest.st === "paint") hint(c, how("Tilt = pick a polish · hold the nose = paint · let go when it's full", "Tap a bottle · hold on the paw to paint · let go when it's full"), w, h * 0.97);
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt; msgT -= dt;
    step(dt); draw(); SP.G.score = score; $("#g-score").textContent = score;
    if (t >= TIME && (!guest || guest.st !== "dry")) { MO.cue("stop"); return SP.endGame(); }
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.nails.peek = () => ({score, served, pick, guest: guest && {st: guest.st, want: guest.want, col: guest.col, fill: guest.fill, cur: guest.cur, dry: guest.dry, stars: guest.stars}});   // for tests
  EXT.nails.ctl = {pick: i => { pick = i; }, down: startPaint, up: stopPaint, dry};
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.nails = {title: "Nail salon", icon: "i-polish", fx: () => MO.here() ? MO.fxPanel("nails") : "", wireFx: () => MO.wireFx("nails"),
  intro: () => `Spencer opens a nail salon! Each customer shows a colour above every nail. ${how("Tilt the hedgehog left or right to pick the polish (his cheeks glow in it), hold his nose to paint the next nail and let go when it's full. Then shake him to dry.", "Tap a bottle, hold your finger on the paw to paint the next nail and let go when it's full. Rub the fan to dry.")} Right colours, neat nails and a quick job = more stars.`,
  start: nails, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => Math.round(s / 6)};

/* ===================== 11. Air letters (v0.5) =====================
   Write in the air with the hedgehog: tilt moves the pen, the nose held down = pen on the paper. Send it: it appears in the
   other one's app (retained app/<me>/air) and their hedgehog dings + blushes. Touch: draw with a finger. */
const AIR_INK = ["#2b2140", "#d0251c", "#f27ba5", "#3d82dc", "#56c9a3", "#e8b830"];
NET.air = NET.air || {};
NET.sub(/^app\/\w+\/air$/, (msg, s, parts) => {
  let d = null; try { d = JSON.parse(msg.toString()); } catch (e) {} if (!d || !d.s) return;
  const who = parts[1]; NET.air[who] = d; if (who === NET.partner) SP.moment && SP.moment("air");
  if (who === NET.partner && d.t > (SP.S.airSeen || 0) && !(SP.G.on && SP.G.id === "air")) SP.toast(`✉️ An air letter from ${NET.name(who)}! Play → Air letters`);
});
function airLetters() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "air";
  const PH = () => h * 0.8;                        // paper height; the toolbar below it
  let strokes = [], cur = null, ink = 0, sent = 0, last = performance.now(), t = 0, px = w / 2, py = h * 0.4, roll0 = MO.roll, pitch0 = MO.pitch;
  let view = null, viewT = 0, msg = "", msgT = 0, touchOn = false;
  const fx = MO.oneEuro(1.0, 0.5), fy = MO.oneEuro(1.0, 0.5);
  const btns = () => { const y = PH() + (h - PH()) / 2, b = []; AIR_INK.forEach((col, i) => b.push({k: "ink", i, x: w * (0.07 + i * 0.075), y, r: 13, col}));
    b.push({k: "undo", x: w * 0.57, y, r: 18, label: "↶"}, {k: "clear", x: w * 0.69, y, r: 18, label: "✕"}, {k: "send", x: w * 0.86, y, r: 26, label: "send"}); return b; };
  const hitBtn = (x, y) => btns().find(b => Math.hypot(b.x - x, b.y - y) < b.r + 8);
  const say = (m, s = 1.8) => { msg = m; msgT = s; };
  const inbox = () => { const d = NET.air[NET.partner]; return d && d.s && d.s.length ? d : null; };
  function press(b) {
    if (b.k === "ink") { ink = b.i; MO.cue("tick"); }
    else if (b.k === "undo") { strokes.pop(); MO.cue("tick"); }
    else if (b.k === "clear") { if (strokes.length) { strokes = []; MO.cue("splash"); } }
    else if (b.k === "send") send();
  }
  function send() {
    if (!strokes.length) return say("write something first", 1.2);
    if (!NET.connected || !NET.me || !NET.partner) return say("not connected: open Hedgehog link first", 2);
    const S = strokes.map(s => [s.ink].concat(s.p.flatMap(([x, y]) => [Math.round(x / w * 999), Math.round(y / PH() * 999)])));
    const ok = NET.pub(`app/${NET.me}/air`, {t: Date.now(), s: S, a: Math.round(w / PH() * 1000) / 1000}, {retain: true, qos: 1});
    if (!ok) return say("couldn't send, try again", 1.6);
    NET.cmd(NET.partnerHog, "cue letter 80 80");   // their hedgehog dings + blushes
    sent++; SP.G.score = sent * 10; MO.cue("letter"); if (!MO.hogSound()) SP.SND.level();
    say(`sent to ${NET.name(NET.partner)}! ✉️`, 2); strokes = [];
  }
  function penDown() {
    if (view) { view = null; return; }
    const b = py > PH() ? hitBtn(px, py) : null; if (b) return press(b);
    if (py > PH()) return;
    cur = {ink, p: [[px, py]]}; strokes.push(cur); MO.cue("tick");
  }
  function penUp() { if (cur && cur.p.length === 1) cur.p.push([cur.p[0][0] + 0.5, cur.p[0][1] + 0.5]); cur = null; }
  MO.h.noseDown = penDown; MO.h.noseUp = penUp;
  const at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    const [x, y] = at(e);
    if (view) { view = null; return; }
    if (y < 44 && inbox() && x > w * 0.5) { openInbox(); return; }
    const b = y > PH() ? hitBtn(x, y) : null; if (b) return press(b);
    if (live()) { roll0 = MO.roll; pitch0 = MO.pitch; say("centred", 0.8); return; }
    touchOn = true; px = x; py = Math.min(y, PH() - 2); penDown();
  };
  cv.onpointermove = e => { if (!touchOn) return; const [x, y] = at(e); px = x; py = Math.min(y, PH() - 2); };
  cv.onpointerup = cv.onpointercancel = () => { if (touchOn) { touchOn = false; penUp(); } };
  function openInbox() { const d = inbox(); if (!d) return; view = d; viewT = 0; SP.S.airSeen = Math.max(SP.S.airSeen || 0, d.t); SP.save && SP.save(); MO.cue("letter"); }
  function step(dt) {
    if (live()) {
      const ks = MO.sens("air"), ax = clamp((MO.roll - roll0) * ks / 0.45, -1, 1), ay = clamp((MO.pitch - pitch0) * ks / 0.4, -1, 1);
      px = w / 2 + fx.f(ax, t) * w * 0.48; py = clamp(h * 0.42 + fy.f(ay, t) * h * 0.5, 4, h - 4);
    }
    if (cur && py < PH()) { const q = cur.p[cur.p.length - 1]; if (Math.hypot(q[0] - px, q[1] - py) > 2.5) cur.p.push([px, py]); }
    if (view) viewT += dt;
  }
  function drawStrokes(list, sx, sy, upto = Infinity) {
    let n = 0; c.lineCap = c.lineJoin = "round"; c.lineWidth = 5;
    for (const s of list) { if (n >= upto) break; c.strokeStyle = AIR_INK[s.ink] || AIR_INK[0]; c.beginPath();
      s.p.forEach(([x, y], i) => { if (n++ >= upto) return; i ? c.lineTo(x * sx, y * sy) : c.moveTo(x * sx, y * sy); }); c.stroke(); }
    return n;
  }
  function draw() {
    c.fillStyle = "#fbf6ea"; c.fillRect(0, 0, w, PH());
    c.strokeStyle = "#c9d8ec"; c.lineWidth = 1; for (let y = 60; y < PH(); y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = "#f0b0b0"; c.beginPath(); c.moveTo(38, 0); c.lineTo(38, PH()); c.stroke();
    if (view) {
      const S = view.s.map(a => ({ink: a[0], p: Array.from({length: (a.length - 1) / 2}, (_, i) => [a[1 + i * 2] / 999, a[2 + i * 2] / 999])}));
      const total = S.reduce((n, s) => n + s.p.length, 0), done = drawStrokes(S, w, PH(), Math.floor(viewT * 90));
      hud(c, `from ${NET.name(NET.partner)} · ${new Date(view.t).toLocaleDateString(undefined, {day: "numeric", month: "short"})}`, w / 2, 28, "center", 15);
      if (done >= total) hud(c, "tap to write back", w / 2, PH() - 16, "center", 13);
    } else {
      drawStrokes(strokes, 1, 1);
      const d = inbox();
      if (d) { const fresh = d.t > (SP.S.airSeen || 0); c.fillStyle = fresh ? "#ff4f8b" : "#9a8fb5"; c.beginPath(); c.roundRect(w * 0.55, 8, w * 0.42, 30, 15); c.fill(); hud(c, `${fresh ? "new! " : ""}✉️ from ${NET.name(NET.partner)}`, w * 0.76, 29, "center", 13); }
    }
    // toolbar
    c.fillStyle = "#3b3050"; c.fillRect(0, PH(), w, h - PH());
    for (const b of btns()) {
      if (b.k === "ink") { c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); if (b.i === ink) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r + 4, 0, TAU); c.stroke(); } }
      else { c.fillStyle = b.k === "send" ? "#ff4f8b" : "#5a4d74"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); hud(c, b.label, b.x, b.y + 5, "center", b.k === "send" ? 13 : 16); }
    }
    // the pen (with the hedgehog: always shown; down = filled)
    if (live() || touchOn) { c.fillStyle = cur ? AIR_INK[ink] : "transparent"; c.strokeStyle = AIR_INK[ink]; c.lineWidth = 2; c.beginPath(); c.arc(px, py, cur ? 6 : 9, 0, TAU); c.fill(); c.stroke(); }
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, PH() * 0.5, "center", 20); c.globalAlpha = 1; }
    if (t < 6 && !strokes.length && !view) hint(c, how("Tilt to move the pen · hold the nose = pen down · tap the screen = centre", "Draw with your finger, then send it"), w, PH() - 16);
  }
  function loop(now) {
    if (!SP.G.on) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt; msgT -= dt;
    step(dt); draw(); $("#g-score").textContent = sent;
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.air.peek = () => ({strokes: strokes.length, pts: strokes.reduce((n, s) => n + s.p.length, 0), sent, view: !!view, px, py});   // for tests
  EXT.air.ctl = {send, openInbox};
  if (inbox() && inbox().t > (SP.S.airSeen || 0)) openInbox();
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.air = {title: "Air letters", icon: "i-quill", fx: () => MO.here() ? MO.fxPanel("air") : "", wireFx: () => MO.wireFx("air"),
  intro: () => `Write a little letter in the air and send it. ${how("Tilt the hedgehog to move the pen and hold his nose down to write (let go between letters). Tap the screen to centre the pen.", "Draw with your finger.")} It pops up in the other one's app, and their hedgehog dings.`,
  start: airLetters, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => s};

/* ===================== 12. Showdown (v0.5.2, firmware 0.5.3 for the hedgehog's bang) =====================
   A frontier street at golden hour. Bottles and cans on the fence, cardboard bandits popping up in windows and doors – and
   now and then the sheriff or grandma: don't shoot those. Tilt the hedgehog to aim (the crosshair is smoothed and a little
   sticky near targets, so it feels calm), the nose is the trigger. Six shots, lift him to reload (or wait a moment).
   A hit streak fills the focus meter: keep the nose pressed after a shot and time slows down for a few seconds.
   Cardboard and glass only: the cutouts flip over, nobody gets hurt. */
function showdown() {
  const cv = $("#cv"); let [c, w, h] = fit(cv); want(true); MO.profile = "draw";
  const TIME = 60, SENS = MO.sens("draw"), fxX = MO.oneEuro(0.9, 0.35), fxY = MO.oneEuro(0.9, 0.35);
  const HZ = h * 0.5, fenceY = h * 0.66, quiet = () => MO.hogSound(), fw53 = () => MO.fw("0.5.3");
  let t = 0, last = performance.now(), score = 0, combo = 0, shots = 0, hits = 0, ammo = 6, reloadT = 0, cool = 0, focus = 0, slow = 0, noseAt = 0, noseDown = false;
  let ax = w / 2, ay = h * 0.45, roll0 = MO.roll, pitch0 = MO.pitch, msg = "", msgT = 0, flash = 0, kick = 0, touchAim = null;
  const T = [], bits = [], holes = [], pops = [];
  // where things can appear: saloon windows / doors (cutouts) and the fence (bottles, cans)
  const WIN = [0.16, 0.39, 0.61, 0.84].map(x => ({x: x * w, y: h * 0.3, kind: "win"}));          // y = the window sill
  const DOOR = [0.28, 0.72].map(x => ({x: x * w, y: h * 0.5, kind: "door"}));                     // y = the doorstep
  const say = (m, s = 1.2) => { msg = m; msgT = s; };
  const cue = (n, alt) => MO.cue(fw53() || !alt ? n : alt);
  function spawn() {
    const r = Math.random(), busy = s => T.some(o => !o.dead && o.spot === s);
    if (r < 0.42) { const free = [0, 1, 2, 3, 4, 5, 6].filter(i => !busy("f" + i)); if (!free.length) return; const i = free[Math.floor(Math.random() * free.length)];
      T.push({k: Math.random() < 0.55 ? "bottle" : "can", x: w * (0.12 + i * 0.127), y: fenceY - 4, spot: "f" + i, r: 15, born: t, life: 9, pts: 10}); return; }
    if (r < 0.92) { const spots = WIN.concat(DOOR), i = Math.floor(Math.random() * spots.length), s = spots[i]; if (busy("s" + i)) return;
      const good = Math.random() < (t > 8 ? 0.17 : 0.08);
      T.push({k: good ? (Math.random() < 0.5 ? "sheriff" : "grandma") : "bandit", x: s.x, y: s.y, spot: "s" + i, r: s.kind === "door" ? 30 : 24, big: s.kind === "door", born: t, life: Math.max(1.3, 2.4 - t * 0.015) + (live() ? 0.35 : 0), up: 0, pts: 25}); return; }
    const from = Math.random() < 0.5 ? -1 : 1;   // a thrown bottle or a golden horseshoe flying across
    T.push({k: Math.random() < 0.25 ? "shoe" : "bottle", x: from < 0 ? -20 : w + 20, y: h * 0.42, vx: -from * (150 + Math.random() * 90), vy: -260, fly: true, r: 16, born: t, life: 4, pts: 40});
  }
  const innocent = o => o.k === "sheriff" || o.k === "grandma";
  const posAt = (o, back) => { if (!back || !o.hx) return [o.x, o.cy || o.y]; for (let i = o.hx.length - 1; i >= 0; i--) if (o.hx[i][0] <= t - back) return [o.hx[i][1], o.hx[i][2]]; return [o.x, o.cy || o.y]; };
  function fire() {
    if (!SP.G.on || cool > 0) return;
    if (reloadT > 0) return;
    if (ammo <= 0) { cue("reload", "tick"); reloadT = 0.8; return; }
    ammo--; shots++; cool = 0.22; flash = 0.09; kick = 1;
    cue("bang", "land"); if (!quiet()) { SP.tone(180, 50, .18, "sawtooth", .22); SP.tone(2400, 300, .05, "square", .08); }
    // the shot: the closest target under the crosshair (generous radius); flying things first
    // v0.6.6 with the hedgehog: targets you may shoot get a much bigger hitbox (+30 instead of +14), innocents a tighter one,
    // and a moving target counts where it was when she pressed (the press reaches the phone a little late). A cutout that is
    // still rising or already ducking counts too. Touch play is unchanged.
    const L = live(), back = L ? MO.lag() * (slow > 0 ? 0.35 : 1) : 0;
    let best = null, bd = 1e9, inn = null, id = 1e9;
    for (const o of T) if (!o.dead && (o.up === undefined || o.up > (L ? 0.3 : 0.6))) {
      const [x0, y0] = posAt(o, 0), [x1, y1] = posAt(o, back), dd = Math.min(Math.hypot(x0 - ax, y0 - ay), Math.hypot(x1 - ax, y1 - ay));
      if (L && innocent(o)) { if (dd < o.r + 2 && dd < id) { id = dd; inn = o; } continue; }
      if (dd < o.r + (L ? 30 : 14) && dd < bd) { bd = dd; best = o; }
    }
    if (inn && (!best || id < inn.r * 0.6 && id < bd)) best = inn;   // only when she clearly aimed at the sheriff / grandma
    if (!best) { combo = 0; holes.push({x: ax, y: ay, t}); if (Math.random() < 0.3) cue("ricochet", "tick"); return; }
    hit(best);
    if (ammo === 0) setTimeout(() => { if (SP.G.on && ammo === 0 && reloadT <= 0) { reloadT = 0.9; cue("reload", "tick"); } }, 350);
  }
  function hit(o) {
    if (o.k === "sheriff" || o.k === "grandma") {
      o.dead = true; o.flip = 1; combo = 0; score = Math.max(0, score - 30); say(o.k === "sheriff" ? "Not the sheriff!" : "Not grandma!", 1.4); cue("oops");
      if (!quiet()) SP.SND.no(); return;
    }
    hits++; combo++; const mult = 1 + Math.min(4, Math.floor(combo / 3)), pts = o.pts * mult; score += pts; focus = Math.min(1, focus + 0.13);
    pops.push({x: o.x, y: (o.cy || o.y) - 20, txt: "+" + pts + (mult > 1 ? ` ×${mult}` : ""), t});
    if (o.k === "can" && !o.fly) { o.fly = true; o.vx = (Math.random() - 0.5) * 120; o.vy = -330; o.pts = 30; o.life = 3; o.born = t; cue("ricochet", "coin"); if (!quiet()) SP.tone(1800, 2600, .06, "square", .05); return; }   // shoot it again in the air!
    o.dead = true;
    if (o.k === "bottle") { for (let i = 0; i < 14; i++) bits.push({x: o.x, y: o.cy || o.y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, life: 0.9, col: ["#8fd0a0", "#6fb58a", "#cdeedc"][i % 3]}); cue("crunch"); if (!quiet()) SP.tone(3000, 1200, .08, "triangle", .05); }
    else if (o.k === "shoe") { cue("coin"); if (!quiet()) SP.SND.coin(); say("golden horseshoe!", 1); }
    else if (o.k === "can") { cue("ricochet", "coin"); }
    else { o.flip = 1; cue("land"); if (!quiet()) SP.tone(220, 110, .1, "triangle", .08); }
  }
  MO.h.noseDown = () => { noseDown = true; noseAt = t; fire(); };
  MO.h.noseUp = () => { noseDown = false; };
  MO.h.lift = () => { if (ammo < 6 && reloadT <= 0) { reloadT = 0.45; cue("reload", "tick"); } };
  // touch: tap = shoot there; drag = aim; keys: arrows aim, space fires, r reloads
  const at = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = e => { e.preventDefault(); const [x, y] = at(e); if (live()) { roll0 = MO.roll; pitch0 = MO.pitch; say("centred", 0.7); return; } ax = x; ay = y; touchAim = [x, y]; fire(); };
  cv.onpointermove = e => { if (!live() && e.buttons) { const [x, y] = at(e); ax = x; ay = y; } };
  const keys = {};
  SP.G.key = e => { keys[e.key] = true; if (e.key === " ") { e.preventDefault(); MO.h.noseDown(); } if (e.key === "r") MO.h.lift(); };
  SP.G.keyup = e => { keys[e.key] = false; if (e.key === " ") MO.h.noseUp(); };
  let spawnT = 0.6;
  function step(rdt) {
    if (slow > 0) slow -= rdt;
    const dt = rdt * (slow > 0 ? 0.35 : 1);
    if (noseDown && focus >= 1 && slow <= 0 && t - noseAt > 0.45) { slow = 4; focus = 0; say("focus…", 1); MO.cue("sparkle"); if (!quiet()) SP.tone(300, 120, .6, "sine", .06); }
    // aim
    if (live()) {
      const tx = clamp((MO.roll - roll0) * SENS / 0.42, -1, 1), ty = clamp((MO.pitch - pitch0) * SENS / 0.36, -1, 1);
      let gx = w / 2 + fxX.f(tx, t) * w * 0.48, gy = h * 0.45 + fxY.f(ty, t) * h * 0.4;
      // v0.6.6 aim assist: the crosshair is drawn towards things you may shoot (never towards the sheriff or grandma),
      // harder the closer it gets, so a near miss becomes a hit without the game aiming for her
      let near = null, nd = 1e9; for (const o of T) if (!o.dead && !innocent(o) && (o.up === undefined || o.up > 0.3)) { const d = Math.hypot(o.x - gx, (o.cy || o.y) - gy); if (d < 84 && d < nd) { nd = d; near = o; } }
      if (near) { const k = 0.22 + 0.33 * (1 - nd / 84); gx += (near.x - gx) * k; gy += ((near.cy || near.y) - gy) * k; }
      ax += (gx - ax) * Math.min(1, rdt * 14); ay += (gy - ay) * Math.min(1, rdt * 14);
    } else if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) {
      ax = clamp(ax + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * w * 0.7 * rdt, 0, w); ay = clamp(ay + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * h * 0.6 * rdt, 0, h);
    }
    cool -= rdt; flash = Math.max(0, flash - rdt); kick = Math.max(0, kick - rdt * 6);
    if (reloadT > 0) { reloadT -= rdt; if (reloadT <= 0) { ammo = 6; if (!quiet()) SP.tone(1400, 1600, .04, "square", .05); } }
    spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(0.45, 1.1 - t * 0.01) * (0.7 + Math.random() * 0.6); }
    for (const o of T) {
      if (o.fly && !o.dead) { o.vy += 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.cy = o.y; (o.hx = o.hx || []).push([t, o.x, o.y]); if (o.hx.length > 30) o.hx.shift(); if (o.y > h + 30) o.dead = true; continue; }
      if (o.k === "bandit" || o.k === "sheriff" || o.k === "grandma") {
        const age = t - o.born; o.up = o.dead ? Math.max(0, (o.up || 0) - dt * 5) : age < 0.25 ? age / 0.25 : age > o.life ? Math.max(0, 1 - (age - o.life) / 0.25) : 1;
        o.cy = o.y + (o.big ? 40 : 30) - (o.big ? 84 : 58) * o.up;   // rises from below the sill / behind the half-doors
        if (!o.dead && age > o.life + 0.25) { o.dead = true; o.gone = true; if (o.k === "bandit") combo = 0; }
      } else { o.cy = o.y - 12; if (t - o.born > o.life) o.dead = true; }
      if (o.flip) o.flip = Math.max(0, o.flip - dt * 3);
    }
    for (let i = T.length - 1; i >= 0; i--) { const o = T[i]; if (o.dead && !o.flip && (!o.up || o.up <= 0)) T.splice(i, 1); }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; b.vy += 600 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.life <= 0) bits.splice(i, 1); }
    for (let i = holes.length - 1; i >= 0; i--) if (t - holes[i].t > 3) holes.splice(i, 1);
    for (let i = pops.length - 1; i >= 0; i--) if (t - pops[i].t > 0.9) pops.splice(i, 1);
    t += dt;
  }
  function cutout(o) {
    if (!o.up && !o.flip) return;
    const s = o.big ? 1.35 : 1, x = o.x, y = o.cy, sq = o.flip ? Math.cos((1 - o.flip) * Math.PI / 2) : 1;
    c.save(); c.translate(x, y); c.scale(s * sq, s);
    c.fillStyle = "#c9a26b"; c.fillRect(-15, -4, 30, 34);   // cardboard body
    c.fillStyle = o.k === "bandit" ? "#3b2a20" : o.k === "sheriff" ? "#6b4a33" : "#8a6aa8"; c.fillRect(-14, -2, 28, 30);
    c.fillStyle = "#e6c9a0"; c.beginPath(); c.arc(0, -14, 11, 0, TAU); c.fill();
    if (o.k === "bandit") { c.fillStyle = "#c63a2c"; c.fillRect(-11, -12, 22, 8); c.fillStyle = "#1d1712"; c.fillRect(-16, -25, 32, 4); c.fillRect(-9, -33, 18, 9); c.beginPath(); c.arc(-4, -16, 1.6, 0, TAU); c.arc(4, -16, 1.6, 0, TAU); c.fill(); }
    else if (o.k === "sheriff") { c.fillStyle = "#c8a24a"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.5 : 6; c.lineTo(-6 + Math.cos(a) * r, 10 + Math.sin(a) * r); } c.fill();
      c.fillStyle = "#e9dcc4"; c.fillRect(-16, -25, 32, 4); c.fillRect(-9, -33, 18, 9); c.fillStyle = "#1d1712"; c.beginPath(); c.arc(-4, -15, 1.6, 0, TAU); c.arc(4, -15, 1.6, 0, TAU); c.fill(); c.fillStyle = "#6b4a33"; c.fillRect(-6, -8, 12, 3); }
    else { c.fillStyle = "#e8e4dc"; c.beginPath(); c.arc(0, -22, 8, Math.PI, 0); c.fill(); c.strokeStyle = "#1d1712"; c.lineWidth = 1.2; c.beginPath(); c.arc(-4, -14, 2.6, 0, TAU); c.arc(4, -14, 2.6, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, -9, 3, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
    c.restore();
    if (o.k !== "bandit" && !o.dead) { c.fillStyle = "#ffffffcc"; c.font = "600 11px system-ui"; c.textAlign = "center"; c.fillText("don't shoot", x, y - 44 * s); }
  }
  function draw() {
    const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, "#f2b46a"); g.addColorStop(1, "#fbe2b0"); c.fillStyle = g; c.fillRect(0, 0, w, HZ);
    c.fillStyle = "#fff1c4"; c.beginPath(); c.arc(w * 0.85, HZ * 0.3, 24, 0, TAU); c.fill();
    // the saloon front
    const top = h * 0.12; c.fillStyle = "#9c6b4a"; c.fillRect(w * 0.04, top, w * 0.92, h * 0.5 - top + 20);
    c.fillStyle = "#7d5238"; for (let x = w * 0.04; x < w * 0.96; x += 14) c.fillRect(x, top, 2, h * 0.5 - top + 20);
    c.fillStyle = "#f1e2c2"; c.fillRect(w * 0.22, top + 8, w * 0.56, 28); c.fillStyle = "#3b2a20"; c.font = "700 20px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("THE PRICKLY PEAR", w / 2, top + 23);
    for (const s of WIN) { c.fillStyle = "#2a1c14"; c.fillRect(s.x - 26, s.y - 44, 52, 50); c.fillStyle = "#6b4a33"; c.fillRect(s.x - 30, s.y + 4, 60, 6); }
    for (const s of DOOR) { c.fillStyle = "#2a1c14"; c.fillRect(s.x - 34, s.y - 70, 68, 78); }
    c.fillStyle = "#5a3d28"; c.fillRect(w * 0.04, h * 0.355, w * 0.92, 8); c.fillStyle = "#7a5230"; for (let x = w * 0.06; x < w * 0.95; x += 18) c.fillRect(x, h * 0.31, 3, h * 0.045);   // balcony + railing
    // targets behind the window sills / doors first
    for (const o of T) if (o.k === "bandit" || o.k === "sheriff" || o.k === "grandma") { c.save(); c.beginPath(); if (o.big) c.rect(o.x - 34, o.y - 70, 68, 78); else c.rect(o.x - 26, o.y - 44, 52, 50); c.clip(); cutout(o); c.restore(); }
    for (const s of DOOR) { c.fillStyle = "#8a5a33"; c.fillRect(s.x - 34, s.y - 40, 30, 32); c.fillRect(s.x + 4, s.y - 40, 30, 32); }   // swinging half-doors
    // street + fence with bottles and cans
    c.fillStyle = "#d8ad6c"; c.fillRect(0, h * 0.5 + 20, w, h); c.fillStyle = "#c99a5b"; for (let i = 0; i < 9; i++) c.fillRect((i * 97) % w, h * 0.6 + (i * 53) % (h * 0.35), 30, 3);
    c.fillStyle = "#7a5230"; c.fillRect(0, fenceY, w, 8); c.fillRect(0, fenceY + 24, w, 7); for (let x = 10; x < w; x += 46) c.fillRect(x, fenceY - 6, 8, 52);
    for (const hl of holes) { c.fillStyle = "#1d1712"; c.beginPath(); c.arc(hl.x, hl.y, 3, 0, TAU); c.fill(); }
    for (const o of T) {
      if (o.dead && o.k !== "can") continue;
      const y = o.cy || o.y;
      if (o.k === "bottle") { c.fillStyle = "#4f9a6a"; c.beginPath(); c.roundRect(o.x - 6, y - 10, 12, 22, 3); c.fill(); c.fillRect(o.x - 2.5, y - 20, 5, 11); c.fillStyle = "#ffffff55"; c.fillRect(o.x - 4, y - 7, 2, 14); }
      else if (o.k === "can" && !o.dead) { c.save(); c.translate(o.x, y); if (o.fly) c.rotate(t * 12); c.fillStyle = "#b8bcc4"; c.fillRect(-7, -9, 14, 18); c.fillStyle = "#c63a2c"; c.fillRect(-7, -4, 14, 8); c.restore(); }
      else if (o.k === "shoe") { c.strokeStyle = "#f2c94c"; c.lineWidth = 5; c.beginPath(); c.arc(o.x, y, 10, 0.15 * Math.PI, 0.85 * Math.PI, true); c.stroke(); }
    }
    for (const b of bits) { c.fillStyle = b.col; c.fillRect(b.x, b.y, 3, 3); }
    // the revolver at the bottom, pointing at the crosshair
    const gx = w / 2, gy = h + 10, ang = Math.atan2(ay - gy, ax - gx);
    c.save(); c.translate(gx, gy); c.rotate(ang + Math.PI / 2); c.translate(0, kick * 14);
    c.fillStyle = "#5a5f66"; c.fillRect(-6, -120, 12, 60); c.fillStyle = "#3b3f45"; c.beginPath(); c.arc(0, -56, 15, 0, TAU); c.fill(); c.fillStyle = "#6b4a33"; c.fillRect(-10, -42, 20, 46);
    if (flash > 0) { c.fillStyle = "#ffd36a"; c.beginPath(); c.arc(0, -128, 18, 0, TAU); c.fill(); c.fillStyle = "#fff6d0"; c.beginPath(); c.arc(0, -128, 9, 0, TAU); c.fill(); }
    c.restore();
    // crosshair
    c.strokeStyle = slow > 0 ? "#ff5d4a" : "#fff"; c.lineWidth = 2.5; c.beginPath(); c.arc(ax, ay, 16, 0, TAU); c.moveTo(ax - 24, ay); c.lineTo(ax - 8, ay); c.moveTo(ax + 8, ay); c.lineTo(ax + 24, ay); c.moveTo(ax, ay - 24); c.lineTo(ax, ay - 8); c.moveTo(ax, ay + 8); c.lineTo(ax, ay + 24); c.stroke();
    if (slow > 0) { c.fillStyle = "#3a1d1066"; c.fillRect(0, 0, w, h); for (const o of T) if (!o.dead && o.k !== "sheriff" && o.k !== "grandma") { c.strokeStyle = "#ff5d4a"; c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.cy || o.y, o.r, 0, TAU); c.stroke(); } }
    for (const p of pops) { c.globalAlpha = 1 - (t - p.t) / 0.9; hud(c, p.txt, p.x, p.y - (t - p.t) * 40, "center", 16, "#ffe28a"); } c.globalAlpha = 1;
    // HUD: time, ammo (bullets), focus meter
    chip(c, `${Math.max(0, Math.ceil(TIME - t))} s`, 14, 28);
    for (let i = 0; i < 6; i++) { c.fillStyle = i < ammo ? "#e8b830" : "#00000055"; c.beginPath(); c.roundRect(w - 20 - i * 12, 14, 7, 16, 3); c.fill(); }
    if (reloadT > 0) hud(c, "reloading…", w - 14, 46, "right", 12);
    c.fillStyle = "#0005"; c.fillRect(w / 2 - 60, 16, 120, 8); c.fillStyle = focus >= 1 ? "#ff5d4a" : "#ffb03a"; c.fillRect(w / 2 - 60, 16, 120 * focus, 8);
    if (focus >= 1 && slow <= 0) hud(c, how("focus ready: keep the nose pressed after a shot", "focus ready"), w / 2, 40, "center", 11);
    if (combo >= 3) hud(c, `combo ×${1 + Math.min(4, Math.floor(combo / 3))}`, 14, 48, "left", 13, "#ffe28a");
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); hud(c, msg, w / 2, h * 0.56, "center", 22); c.globalAlpha = 1; }
    if (t < 5) hint(c, how("Tilt to aim · nose = shoot · lift = reload · tap the screen = centre", "Tap to shoot · don't shoot the sheriff or grandma"), w, h * 0.97);
  }
  function loop(now) {
    if (!SP.G.on) return;
    const rdt = Math.min(0.033, (now - last) / 1000); last = now; msgT -= rdt;
    step(rdt); draw(); SP.G.score = score; $("#g-score").textContent = score;
    if (t >= TIME) { MO.cue("stop"); return SP.endGame(); }
    SP.G.loop = requestAnimationFrame(loop);
  }
  EXT.draw.peek = () => ({score, ammo, shots, hits, focus, slow, T: T.filter(o => !o.dead).map(o => ({k: o.k, x: o.x, y: o.cy || o.y, up: o.up}))});   // for tests
  EXT.draw.ctl = {aim: (x, y) => { ax = x; ay = y; }, fire, reload: () => MO.h.lift(), add: o => { T.length = 0; T.push(...o.map(q => Object.assign({born: t, life: 99, up: 1, r: 24, pts: 25, spot: "x"}, q, {cy: q.y}))); }, clearCool: () => { cool = 0; ammo = 6; reloadT = 0; }};
  SP.G.loop = requestAnimationFrame(loop);
}
EXT.draw = {title: "Showdown", icon: "i-revolver", fx: () => MO.here() ? MO.fxPanel("draw") : "", wireFx: () => MO.wireFx("draw"),
  intro: () => `High noon in front of the Prickly Pear. ${how("Hold the hedgehog nose forward and tilt it to aim, press the nose to shoot. Six shots: lift him to reload. A hit streak fills the focus meter: keep the nose pressed after a shot and time slows down.", "Tap a target to shoot it.")} Shoot the bottles, cans (twice!) and bandit cutouts, never the sheriff or grandma. 60 seconds.`,
  summary: s => "", start: showdown, stop: () => { MO.cue("stop"); stopMotion(); }, reward: s => Math.round(s / 8)};

// v0.5: the real hedgehog's own things stay open while Spencer sleeps (he sleeps whenever it charges on the station,
// which is exactly where the full light shows happen)
SP.section({title: "The real hedgehog", sleepOk: true, note: () => MO.here() ? "Connected." : MO.src === "hog" ? "Off or asleep right now." : "Link it once to play shows on it.",
  items: () => [
    {id: "shows", name: "Tricks & shows", icon: "i-show", sub: () => "police, disco, purple…"},
    {id: "night", name: "Nightlight", icon: "i-lamp", sub: () => { const g = ((NET.hogStatus || {})[LK.dev] || {}).gl; return g ? "on: " + g : "aurora, clock, party…"; }},
    {id: "link", name: "Hedgehog link", icon: "i-link", sub: () => MO.here() ? "connected" : MO.src === "hog" ? "off or asleep" : "touch for now"},
  ]});
SP.section({title: "Move your hedgehog", note: () => MO.here() ? "The real hedgehog is connected." : "These follow the real hedgehog when it's connected, and touch otherwise.",
  items: () => [
    {id: "rider", name: "Ride to Sofia", icon: "i-horse", sub: () => EXT.rider.sub()},
    {id: "draw", name: "Showdown", icon: "i-revolver", sub: () => "best " + (SP.S.best.draw || 0)},
    {id: "roll", name: "Hoglet roll", icon: "i-ball", sub: () => "best " + (SP.S.best.roll || 0)},
    {id: "mirror", name: "Mirror me", icon: "i-mirror", sub: () => "best " + (SP.S.best.mirror || 0)},
    {id: "nuts", name: "Nut sorter", icon: "i-nut", sub: () => "best " + (SP.S.best.nuts || 0)},
    {id: "bowl", name: "Bowling", icon: "i-bowl", sub: () => "best " + (SP.S.best.bowl || 0)},
    {id: "golf", name: "Mini golf", icon: "i-golf", sub: () => "best " + (SP.S.best.golf || 0)},
    {id: "fish", name: "Fishing", icon: "i-fish", sub: () => window.SPENCER_FISH.total() + " of 45 kinds"},
    {id: "balance", name: "Acorn balance", icon: "i-acorn2", sub: () => "best " + (SP.S.best.balance || 0) + " m"},
    {id: "nails", name: "Nail salon", icon: "i-polish", sub: () => "best " + (SP.S.best.nails || 0)},
    {id: "air", name: "Air letters", icon: "i-quill", sub: () => { const d = NET.air && NET.air[NET.partner]; return d && d.t > (SP.S.airSeen || 0) ? "new letter!" : "write + send"; }},
  ].map(x => Object.assign(x, {sub: x.sub}))});
})();
