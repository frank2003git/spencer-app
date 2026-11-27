/* ============================================================================================================
   world.js – the scene follows real life.
   1. Day and night by the phone's local time: dawn and dusk tints, the sun travels and sets, moon and stars at night,
      and the mushroom glows at night like the real station's nightlight.
   2. Spencer sleeps when the real hedgehog sleeps: while her hedgehog is charging on the mushroom (status dock = 1)
      or asleep (status on = 0), Spencer in the app is asleep too and "Wake up" can't wake him. When the real one is
      lifted off the station and awake, Spencer wakes up in the app as well.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v));
const mix = (c1, c2, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2); return "#" + a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, "0")).join(""); };

/* ---------------- 1. the clock ---------------- */
function phase(h) {      // darkness 0..1 and warm tint 0..1 for hour h (0..24)
  let dark, warm;
  if (h < 5) dark = 1; else if (h < 7.5) dark = 1 - (h - 5) / 2.5; else if (h < 18) dark = 0; else if (h < 21) dark = (h - 18) / 3; else dark = 1;
  warm = Math.max(0, 1 - Math.abs(h - 6.4) / 1.3) + Math.max(0, 1 - Math.abs(h - 19.2) / 1.5);
  return {dark, warm: clamp01(warm)};
}
let forced = null;      // for testing: SPENCER_CLOCK.at(22)
function paint() {
  const now = new Date(), h = forced !== null ? forced : now.getHours() + now.getMinutes() / 60;
  const {dark, warm} = phase(h), S = SP.S;
  const tint = $("#tod-tint"); if (!tint) return;
  tint.setAttribute("opacity", (0.66 * Math.pow(dark, 1.7)).toFixed(3));                 // night: deep blue (soft at twilight)
  $("#tod-warm").setAttribute("opacity", (0.58 * warm * (1 - 0.4 * dark)).toFixed(3));     // dawn / dusk: violet → peach
  const stars = $("#tod-stars"), moon = $("#tod-moon");
  stars.setAttribute("opacity", S.asleep ? 0 : clamp01((dark - 0.45) / 0.55).toFixed(2));
  moon.setAttribute("opacity", S.asleep ? 0 : clamp01((dark - 0.55) / 0.35).toFixed(2));
  // the sun crosses the sky from 6:30 to 20:00 (left to right), lower and redder near the horizon
  const sun = $("#sun"), clouds = $("#clouds");
  if (sun) {
    const t = clamp01((h - 6.3) / 13.7), x = lerp(-10, 370, t), y = 160 - Math.sin(t * Math.PI) * 360;
    sun.setAttribute("cx", x.toFixed(1)); sun.setAttribute("cy", y.toFixed(1));
    sun.setAttribute("fill", mix("#ffe9a8", "#ff8b4a", warm)); sun.setAttribute("opacity", h > 6 && h < 20.3 ? 0.9 : 0);
  }
  if (clouds) clouds.setAttribute("opacity", (0.85 - 0.55 * dark).toFixed(2));
  // nightlight: the mushroom glows at night (and always while Spencer sleeps)
  const glow = $("#glow"); if (glow && !S.asleep) glow.setAttribute("opacity", clamp01((dark - 0.35) / 0.5).toFixed(2));
  $("#scene").classList.toggle("dusk", dark > 0.6 && !S.asleep);
}
setInterval(paint, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
window.SPENCER_CLOCK = {paint, at: h => { forced = h; paint(); }, phase};
paint();

/* ---------------- 2. sleeping with the real hedgehog ---------------- */
let lock = "";              // "" | "charging" | "asleep": why Spencer can't be woken right now
function fresh(st) { return st && NET.connected; }
function onStatus() {
  const hog = NET.myHog, st = NET.hogStatus[hog]; if (!hog || !fresh(st)) { lock = ""; return; }
  const was = lock;
  lock = st.on === 0 ? "asleep" : st.dock ? "charging" : "";
  const S = SP.S;
  if (lock && !S.asleep) { SP.sleep(true); setTimeout(() => SP.toast(lock === "charging" ? `${S.name} is charging on the mushroom, so he's asleep here too.` : `${S.name} is asleep for real, so he sleeps here too.`), 400); }
  else if (!lock && was && S.asleep) { SP.sleep(false); SP.toast(`${S.name} woke up: someone lifted him off the mushroom.`); }
  paint();
}
NET.on("hogStatus", ({hog}) => { if (hog === NET.myHog) onStatus(); });
NET.on("close", () => { lock = ""; });
const why = () => lock === "charging" ? `${SP.S.name} is charging on the real mushroom. Lift him off the station to wake him up.` : `The real ${SP.S.name} is asleep. Press his nose (or put him on the mushroom and take him off) to wake him.`;
const wake = $("#b-wake"), sleepBtn = $("#b-sleep");
if (wake) wake.onclick = () => { if (lock) return SP.toast(why()); SP.sleep(false); paint(); };
if (sleepBtn) sleepBtn.onclick = () => { const S = SP.S; if (S.asleep && lock) return SP.toast(why()); SP.sleep(!S.asleep); paint(); };
window.SPENCER_REALHOG = {get lock() { return lock; }, onStatus};
})();
