/* ============================================================================================================
   world.js – the scene follows real life.
   1. Day and night by Sofia's time (v0.5.2; was the phone's local time): dawn and dusk tints, the sun travels and sets, moon and stars at night,
      and the mushroom glows at night like the real station's nightlight.
   2. Spencer sleeps while the real hedgehog charges on the station (status on = 1 and dock = 1): Spencer in the app is
      asleep too and "Wake up" can't wake him (owner's choice: battery-saving sleep / "off" doesn't lock). When the real one is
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
/* v0.5.2 art pass: Spencer lives in Sofia, so his sky follows Sofia's clock on both phones (the same sunset for both of you). */
function sofiaHour(now) {
  try { const p = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Sofia", hour: "numeric", minute: "numeric", hourCycle: "h23"}).formatToParts(now);
    const g = t => +(p.find(x => x.type === t) || {}).value; const h = g("hour"), m = g("minute"); if (!isNaN(h) && !isNaN(m)) return h + m / 60; } catch (e) {}
  return now.getHours() + now.getMinutes() / 60;
}
function paint() {
  const now = new Date(), h = forced !== null ? forced : sofiaHour(now);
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
    sun.setAttribute("fill", mix("#ffe9a8", "#ff8b4a", warm)); sun.setAttribute("opacity", h > 6 && h < 20.3 ? 0.95 : 0);
    const halo = $("#sun-halo"); if (halo) { halo.setAttribute("cx", x.toFixed(1)); halo.setAttribute("cy", y.toFixed(1)); halo.setAttribute("opacity", h > 6 && h < 20.3 ? 1 : 0); }
  }
  if (clouds) clouds.setAttribute("opacity", (0.85 - 0.55 * dark).toFixed(2));
  // nightlight: the mushroom glows at night (and always while Spencer sleeps)
  const glow = $("#glow"); if (glow && !S.asleep) glow.setAttribute("opacity", clamp01((dark - 0.35) / 0.5).toFixed(2));
  $("#scene").classList.toggle("dusk", dark > 0.6 && !S.asleep);
}
/* v0.9.0 the phone's status bar takes the colour of the top of the sky (it was black or cream, whatever the sky did); during a game the
   colour of the game's own header. The bar at the bottom comes from the manifest and is moss green now (it was red). */
const HEX = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), over = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let barCol = "";
function bar() {
  if (document.hidden) return; const S = SP.S, sc = $("#scene").classList, h = forced !== null ? forced : sofiaHour(new Date()), {dark, warm} = phase(h); let c;
  if ($("#game").classList.contains("on")) { const m = getComputedStyle($("#game")).backgroundColor.match(/[\d.]+/g) || [16, 23, 15]; c = m.slice(0, 3).map(Number); }
  else { c = HEX(window.SP_ART.place(S.wear.bg).sky[0]); if (sc.contains("wx-grey")) c = over(c, HEX(sc.contains("wx-rain") ? "#8398a6" : "#c8d3db"), .34);
    c = over(c, HEX("#8f6fd0"), .55 * .58 * warm * (1 - .4 * dark)); c = over(c, HEX("#0a1230"), .66 * Math.pow(dark, 1.7)); if (S.asleep) c = over(c, HEX("#0b1430"), .72); }
  const s = "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); if (s === barCol) return; barCol = s; document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", s));
}
setInterval(bar, 700);
setInterval(paint, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
window.SPENCER_CLOCK = {bar, paint, at: h => { forced = h; paint(); }, phase, sofiaHour};
paint();

/* ---------------- 2. sleeping with the real hedgehog ---------------- */
// v0.5: switchable in Settings → Bedtime (SP.bed().sleep); a music-box lullaby here when he falls asleep on the station,
// a rooster when he is lifted off (only on a real change, not when the app opens while he is already charging).
let lock = "";              // "" | "charging": why Spencer can't be woken right now
let lastDock = null;        // the dock state we last saw (null = no status yet)
const bedCfg = () => (SP.bed ? SP.bed() : {sleep: 1, lull: 1, roo: 1, lv: 60});
const vol = k => 0.25 * (bedCfg().lv || 60) / 100 * k;
// Brahms' lullaby (Wiegenlied, 1868), as a music box: [note, beats]
const LULLABY = [["E5", .5], ["E5", .5], ["G5", 2], ["E5", .5], ["E5", .5], ["G5", 2], ["E5", .5], ["G5", .5], ["C6", 1], ["B5", 1.5], ["A5", .5], ["A5", 1], ["G5", 2],
  ["D5", .5], ["E5", .5], ["F5", 1], ["D5", 2], ["D5", .5], ["E5", .5], ["F5", 2], ["D5", .5], ["F5", .5], ["B5", .5], ["A5", .5], ["G5", 1], ["B5", 1], ["C6", 3]];
const HZ = n => { const i = {C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2}[n[0]]; return 440 * Math.pow(2, (i + (+n[1] - 4) * 12) / 12); };
// v0.5.1: each note is its own timer, so the lullaby can stop (a show on the hedgehog starts: no two tunes at once)
let lullT = [];
function stopLullaby() { lullT.forEach(clearTimeout); lullT = []; }
function lullaby(maxNotes = 99) {
  stopLullaby(); let t = 0.1; const beat = 0.46;
  for (const [n, d] of LULLABY.slice(0, maxNotes)) { const f = HZ(n); lullT.push(setTimeout(() => { SP.tone(f, f, Math.max(0.5, d * beat * 1.6), "sine", vol(1)); SP.tone(f * 2, f * 2, 0.25, "triangle", vol(0.18)); }, t * 1000)); t += d * beat; }
}
function rooster() {
  SP.tone(520, 820, 0.13, "square", vol(0.35), 0); SP.tone(820, 900, 0.12, "square", vol(0.35), 0.15);
  SP.tone(900, 1150, 0.2, "square", vol(0.4), 0.3); SP.tone(1150, 620, 0.65, "square", vol(0.4), 0.52);
  SP.tone(1150, 620, 0.65, "triangle", vol(0.6), 0.52);
}
window.SPENCER_BED = {lullaby, rooster, stop: stopLullaby};
function fresh(st) { return st && NET.connected; }
const myHog = () => (NET.LK && NET.LK.dev) || NET.myHog;
function onStatus() {
  // v0.5: the hedgehog this phone is linked to (Hedgehog link → device), else the owner's own. Before, only NET.myHog counted, so a
  // phone logged in as the other person never slept with the hedgehog it plays with.
  const hog = myHog(), st = NET.hogStatus[hog]; if (!hog || !fresh(st)) { lock = ""; return; }
  const was = lock, b = bedCfg(), dockNow = !!(st.on && st.dock), changed = lastDock !== null && dockNow !== lastDock;
  lastDock = dockNow;
  // owner's choice (27 Nov): only charging on the station puts Spencer to bed. "off" can be battery-saving sleep,
  // no Wi-Fi or switched off, so it doesn't lock the app. v0.5: and only if Bedtime → "Sleeps while charging" is on.
  lock = dockNow && b.sleep ? "charging" : "";
  const S = SP.S;
  if (dockNow) SP.moment && SP.moment("dock");   // v0.5.2: a letter may wait for the first time she puts him on the station (also with Bedtime off)
  // v0.5.2 (owner: "docking shouldn't pull me out of the menu I had open"): the scene changes quietly behind open menus and
  // games; the lullaby / rooster and the toast only when she's looking at the meadow itself
  const onHome = !(SP.G && SP.G.on) && !SP.sheet.classList.contains("on");
  if (lock && !S.asleep) { SP.sleep(true, true); if (onHome) { if (changed && b.lull) lullaby(); setTimeout(() => SP.toast(`${S.name} is charging on the station, so he's asleep here too.`), 400); } }
  else if (!lock && was && S.asleep && st.on) {
    SP.sleep(false, true);
    if (onHome) { if (changed && !dockNow) { if (b.roo) rooster(); SP.toast(`${S.name} woke up: someone lifted him off the station.`); } else SP.toast(`${S.name} woke up.`); }
  }
  paint();
}
NET.on("hogStatus", ({hog}) => { if (hog === myHog()) onStatus(); });
NET.on("close", () => { lock = ""; });
const why = () => `${SP.S.name} is charging on the real mushroom. Lift him off the station to wake him up.`;
const wake = $("#b-wake"), sleepBtn = $("#b-sleep");
if (wake) wake.onclick = () => { if (lock) return SP.toast(why()); SP.sleep(false); paint(); };
if (sleepBtn) sleepBtn.onclick = () => { const S = SP.S; if (S.asleep && lock) return SP.toast(why()); SP.sleep(!S.asleep); paint(); };
window.SPENCER_REALHOG = {get lock() { return lock; }, onStatus};
})();
