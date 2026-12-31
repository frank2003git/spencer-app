/* ============================================================================================================
   newyear.js (v0.8.5): a small New Year, every year (first piece of idea 45). Low-key on purpose (owner, 30 Dec).
   The first time you open the app after midnight (until 3 January) there are a few fireworks above the meadow and Spencer says
   "happy new year!", once. If the app happens to be open at midnight it's then, and also when it's midnight where the other one
   is (Sofia is an hour ahead). No sound, no notification, no countdown, nothing to miss.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), R = Math.random, TAU = Math.PI * 2;
const COL = ["255,209,102", "255,127,174", "140,200,255", "178,140,255", "255,140,105", "150,225,170"];
const DAY = ["214,140,20", "215,60,115", "50,125,205", "120,75,215", "215,75,40", "45,150,85"];      // deeper, for a light sky
const CITY = {kalina: ["Sofia", 22], frank: ["Enschede", 23]};      // the hour (UTC) on 31 December when the new year starts there
let show = null;
function fireworks(sec) {     // small bursts high in the sky, behind nothing and over nothing you need
  if (show || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"), sc = $("#scene"), w = sc.clientWidth, h = sc.clientHeight, d = Math.min(2, devicePixelRatio || 1); c.id = "ny"; c.width = w * d; c.height = h * d;
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none"; $("#world").after(c); const g = c.getContext("2d"); g.scale(d, d);
  const night = sc.classList.contains("dusk") || sc.classList.contains("night"); let t = 0, next = .3, last = performance.now(); const up = [], sp = []; show = {n: 0};
  const frame = now => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if ($("#game").classList.contains("on")) t = sec; t += dt; g.clearRect(0, 0, w, h);
    if (t < sec && t > next) { next = t + .9 + R() * 1.300; const y = h * (.24 + R() * .2); up.push({x: w * (.14 + R() * .72), y: h * .62, to: y, c: (night ? COL : DAY)[show.n++ % COL.length]}); }
    for (let i = up.length - 1; i >= 0; i--) { const u = up[i]; u.y += (u.to - u.y) * dt * 3.200 - 30 * dt; g.strokeStyle = `rgba(${u.c},.55)`; g.lineWidth = 1.600; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.x, u.y + 12); g.stroke();
      if (u.y <= u.to + 6) { up.splice(i, 1); const n = 26, v = 92 + R() * 46; for (let k = 0; k < n; k++) { const a = k / n * TAU, q = v * (k % 2 ? 1 : .62); sp.push({x: u.x, y: u.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, T: 1.300 + R() * .5, c: u.c}); } } }
    for (let i = sp.length - 1; i >= 0; i--) { const p = sp[i]; p.t += dt; if (p.t > p.T) { sp.splice(i, 1); continue; } p.vx *= 1 - 1.300 * dt; p.vy = p.vy * (1 - 1.300 * dt) + 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.t / p.T; g.fillStyle = `rgba(${p.c},${(a * (night ? .95 : 1)).toFixed(2)})`; g.beginPath(); g.arc(p.x, p.y, 1.300 + a * 1.600, 0, TAU); g.fill(); }
    if (t < sec || up.length || sp.length) requestAnimationFrame(frame); else { c.remove(); show = null; const n = new Date(); if (n.getMonth() === 0 && n.getDate() <= 3) { SP.S.nyOk = n.getFullYear(); SP.save(); } } };
  requestAnimationFrame(frame);
}
const idle = () => !document.hidden && !SP.sheet.classList.contains("on") && !$("#game").classList.contains("on") && !$(".env-ov") && !$(".op");
let theirs = 0, again = (performance.getEntriesByType("navigation")[0] || {}).type === "reload";      // a new version of the app may have cut the show short: then once more
function check() {
  const n = new Date(), y = n.getMonth() === 11 ? n.getFullYear() + 1 : n.getFullYear(), jan = n.getMonth() === 0 && n.getDate() <= 3; if (!idle()) return;
  if (jan && ((SP.S.ny || 0) < y || again && (SP.S.nyOk || 0) < y)) { again = false; SP.S.ny = y; SP.save(); fireworks(12); if (SP.S.asleep) SP.toast("Happy new year!"); else { SP.setFace("happy", 4000); SP.say("happy new year!"); setTimeout(() => { if (idle()) SP.say("happy new year!"); }, 4500); } return; }
  const o = CITY[NET.partner]; if (!o || theirs === y) return; const at = Date.UTC(y - 1, 11, 31, o[1]), own = +new Date(y, 0, 1);
  if (at !== own && n >= at && n - at < 6e4) { theirs = y; fireworks(8); SP.toast(`It's ${y} in ${o[0]} now`); }
}
setTimeout(() => { check(); setInterval(check, 5000); }, 5000);
window.SPENCER_NY = {check, fireworks, get on() { return !!show; }};
})();
