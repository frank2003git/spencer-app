/* ===================== how it feels (v0.9.8, polish 37 and 40) =====================
   37  a game grows out of its card and shrinks back into it, a door in the Play menu really opens and you walk through it.
   40  every sound is made of something: wood, water, a kalimba, a voice; the meadow itself is audible (very softly); a light tick in the hand
       goes with the buttons. Settings › Spencer › Sound and touch turns all of it off. */
(() => {
const SP = window.SP, X = window.SFX, $ = s => document.querySelector(s), calm = matchMedia("(prefers-reduced-motion: reduce)"), r = (a, b) => a + Math.random() * (b - a), {hit, puff} = X;

/* ---------- one switch for sound and touch ---------- */
/* one motor for the two of you (v0.9.10, owner: "when I am sending vibrations, I still receive hers"): a phone only plays its last buzz, so your own tap used to cut off what
   the other one was sending. Now both are laid over each other in time and the motor plays the sum; when both of you drum, it simply keeps buzzing. */
const buzz0 = navigator.vibrate && navigator.vibrate.bind(navigator), MX = {own: [], their: []}, spans = (p, now) => { const L = []; let t = now; [].concat(p).forEach((d, i) => { d = Math.max(0, +d || 0); if (i % 2 === 0 && d > 0) L.push([t, t + d]); t += d; }); return L; };
function motor() {
  if (!buzz0) return false; const now = performance.now(), M = []; for (const k in MX) MX[k] = MX[k].filter(s => s[1] > now + 3 && s[1] > s[0]);
  for (const [a, b] of [...MX.own, ...MX.their].map(s => [Math.max(now, s[0]), s[1]]).sort((a, b) => a[0] - b[0])) { const q = M[M.length - 1]; if (q && a <= q[1] + 10) q[1] = Math.max(q[1], b); else M.push([a, b]); }
  const P = []; let at = now; M.forEach(([a, b], i) => { if (i || a > now + 3) { if (!i) P.push(0); P.push(Math.round(a - at)); } P.push(Math.round(b - a)); at = b; }); return buzz0(P.length ? P.slice(0, 99) : 0);
}
if (buzz0) try { Object.defineProperty(navigator, "vibrate", {configurable: true, value: p => { if (SP.S.sound === false) return false; MX.own = spans(p, performance.now()); return motor(); }}); } catch (e) {}
/** what comes from the other side: plays together with everything else. cut(ms) ends it that long after it began (a finger that lets go) */
SP.theirs = p => { if (SP.S.sound === false || !buzz0) return {cut() {}}; const t0 = performance.now(), L = spans(p, t0); MX.their.push(...L); motor(); return {cut(ms) { for (const s of L) s[1] = Math.max(s[0], Math.min(s[1], t0 + ms)); motor(); }}; };

/* ---------- the small sounds, made of real things ---------- */
const bar = (f, v = 1, at = 0, d = .55) => { hit([[f, .9, d], [f * 3.93, .22, d * .3], [f * 9.1, .07, .05]], .17 * v, at); puff({f: Math.min(5200, f * 4), q: 1.200, dur: .014, vol: .035 * v, at}); };      // a kalimba
const voice = (f0, f1, dur, vol, at = 0, open = 900) => X.voice ? X.voice(f0, f1, dur, vol, at, open) : SP.tone(f0, f1, dur, "triangle", vol, at);
Object.assign(SP.SND, {
  boop: () => { voice(330, 250, .11, .2, 0, 620); puff({f: 500, f1: 240, q: 1, dur: .05, vol: .12, at: .1, type: "lowpass"}); voice(420, 210, .26, .3, .12, 760); hit([[150, 1, .16]], .16, .12); },
  eat: () => { for (let i = 0; i < 3; i++) { const at = i * .13; for (let k = 0; k < 4; k++) puff({f: r(1500, 3400), f1: r(600, 1200), q: 1.600, dur: r(.018, .045), vol: r(.05, .13), at: at + k * r(.008, .02)}); hit([[r(210, 280), 1, .05]], .09, at); } },
  coin: () => { hit([[1180, .5, .05], [2350, .25, .03], [410, .9, .07]], .16); bar(1318.500, .7, .06, .4); bar(1975.500, .55, .13, .5); },
  giggle: () => { [0, .1, .19, .29].forEach((at, i) => voice(560 - i * 38 + r(-20, 20), 690 - i * 46, .075, .15, at, 1250)); },
  level: () => { [523.250, 659.260, 783.990, 1046.500].forEach((f, i) => bar(f, 1, i * .105, .7)); bar(1318.500, .5, .42, .9); puff({f: 6000, f1: 9000, q: .8, dur: .5, a: .15, vol: .02, at: .4, type: "highpass"}); },
  no: () => { hit([[196, 1, .11], [392, .35, .06]], .24); hit([[147, 1, .15], [294, .35, .08]], .26, .12); puff({f: 500, f1: 300, q: .8, dur: .04, vol: .05, at: .12}); },
  pop: () => { hit([[520, 1, .045], [1040, .3, .03]], .13); if (X.blip) X.blip(420, 980, .05, .12); }});

/* ---------- a tick under the finger: buttons are wood, cards are paper ---------- */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button,[role=button],summary"); if (!b || b.disabled || !SP.S.sound || e.detail === 0 || b.closest(".wh-kb,.tl,#qd-body .qd-grid,.ls-main,.dock")) return; if (navigator.vibrate) navigator.vibrate(5); if (b.classList.contains("card") || b.classList.contains("letter")) puff({f: 2600, f1: 1500, q: .7, dur: .05, a: .008, vol: .035}); else hit([[r(620, 680), .9, .03], [r(1450, 1600), .35, .018]], .055); }, true);

/* ---------- the meadow at home: birds by day, crickets by night, rain, wind and sea. Very soft, and it falls asleep when nobody touches the screen ---------- */
let touched = 0, vol = 0, next = 2, bed = {}, tm = 0, tl = 0; for (const n of ["pointerdown", "keydown"]) addEventListener(n, () => { touched = Date.now(); if (!tm && SP.S.sound) tm = setInterval(tick, 200); }, {passive: true});
const loop = k => bed[k] || (bed[k] = X.loop(k));
function tick() {
  const n0 = performance.now(), dt = Math.min(1, (n0 - tl) / 1000 || .2); tl = n0;
  const busy = SP.G.on || document.hidden || !SP.S.sound || $(".env-ov") || SP.S.asleep && SP.S.dock, idle = Date.now() - touched, want = busy || idle > 75e3 ? 0 : SP.sheet.classList.contains("on") ? .35 : 1; vol += (want - vol) * (1 - Math.exp(-dt * (want < vol ? 3 : .8)));
  if (want === 0 && vol < .02) { for (const k in bed) bed[k].stop(); bed = {}; if (idle > 80e3 || document.hidden || !SP.S.sound) { clearInterval(tm); tm = 0; } return; }
  const M = window.SPENCER_MEADOW, E = M && M.env || {}, w = window.SPENCER_SKY && SPENCER_SKY.now ? SPENCER_SKY.now() : null, sea = SP.S.wear.bg === "sea", wet = w && (w.k === "rain" || w.k === "drizzle" || w.k === "storm"), night = E.dark !== undefined ? E.dark > .5 : (() => { const h = new Date().getHours(); return h < 6 || h > 20; })(), t = performance.now() / 1000;
  if (sea) loop("water").set((.10 + .07 * Math.sin(t * .7)) * vol, .25 + .1 * Math.sin(t * .4)); else { const gust = Math.max(0, Math.sin(t * .23) * .5 + Math.sin(t * .11 + 2) * .5); loop("wind").set((.018 + (w ? w.wind : .1) * .13 * gust) * vol, .3 + gust * .35); if (wet) loop("gravel").set((.035 + w.lv * .07) * vol, 1.300); }
  next -= dt; if (next > 0) return; if (sea) { next = r(5, 12); X.drip(); return; }
  if (night) { next = wet || w && w.k === "snow" ? 9 : r(.7, 1.600); if (!wet && !(w && w.k === "snow") && vol > .3) X.cricket(vol); if (Math.random() < .015 && vol > .5) { voice(400, 380, .22, .05, 0, 500); voice(390, 330, .5, .06, .42, 480); } }
  else { next = wet ? r(9, 20) : r(4, 11); if (vol > .4) X.bird(.5 * vol); }
}

/* ---------- a game grows out of its card ---------- */
let from = null; const gm = $("#game");
const rectOf = id => { const c = [...SP.sheet.querySelectorAll(`[data-g="${id}"]`)].find(q => q.offsetParent), b = c && c.getBoundingClientRect(); return b && b.width && b.bottom > 0 && b.top < innerHeight ? b : null; };
document.addEventListener("click", e => { const c = e.target.closest && e.target.closest(".sheet [data-g],[data-ba]"); from = c ? {r: c.getBoundingClientRect(), t: performance.now(), ic: c.querySelector("svg") ? c.querySelector("svg").outerHTML : ""} : null; const d = e.target.closest && e.target.closest("[data-door]"); if (d) door(d); }, true);
const inset = (b, q = 22) => `inset(${Math.max(0, b.top).toFixed(0)}px ${Math.max(0, innerWidth - b.right).toFixed(0)}px ${Math.max(0, innerHeight - b.bottom).toFixed(0)}px ${Math.max(0, b.left).toFixed(0)}px round ${q}px)`;
SP.gameStartHooks.push(() => { const f = from; from = null; if (!f || calm.matches || performance.now() - f.t > 700) return; gm.animate([{clipPath: inset(f.r), filter: "brightness(1.080)"}, {clipPath: "inset(0px 0px 0px 0px round 0px)", filter: "none"}], {duration: 360, easing: "cubic-bezier(.3,.9,.3,1)"});
  if (f.ic) { const g = document.createElement("div"); g.className = "gz"; g.innerHTML = f.ic; g.style.cssText = `position:fixed;z-index:8;pointer-events:none;left:${f.r.left}px;top:${f.r.top}px;width:${f.r.width}px;height:${f.r.height}px;display:grid;place-items:center;background:var(--btn);border-radius:22px`; document.body.appendChild(g); const s = g.firstChild; if (s && s.style) { s.style.width = s.style.height = "56px"; } g.animate([{transform: "none", opacity: 1}, {transform: `translate(${(innerWidth / 2 - f.r.left - f.r.width / 2).toFixed(0)}px,${(innerHeight / 2 - f.r.top - f.r.height / 2).toFixed(0)}px) scale(2.400)`, opacity: 0}], {duration: 330, easing: "cubic-bezier(.3,.9,.3,1)"}).onfinish = () => g.remove(); } });

/* leaving: a picture of the last screen would cost a frame, so an empty sheet in the game's colour shrinks back into the card */
SP.gameCloseHooks.push(id => { if (calm.matches || document.hidden || !gm.classList.contains("on")) return; setTimeout(() => { if (SP.G.on && gm.classList.contains("on")) return; const b = rectOf(id), g = document.createElement("div"); g.style.cssText = "position:fixed;inset:0;z-index:8;pointer-events:none;background:var(--bg)"; document.body.appendChild(g); g.animate(b ? [{clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1}, {clipPath: inset(b), opacity: .9, offset: .82}, {clipPath: inset(b), opacity: 0}] : [{opacity: 1, transform: "none"}, {opacity: 0, transform: "scale(.94)"}], {duration: b ? 330 : 200, easing: "cubic-bezier(.4,.1,.3,1)", fill: "forwards"}).onfinish = () => g.remove(); }, 0); });
/* ---------- a door that opens: the wooden leaf swings, and you go in ---------- */
function door(b) { if (calm.matches) return; const v = b.querySelector("svg"), q = v && v.getBoundingClientRect(); if (!q || !q.width) return; puff({f: 340, f1: 620, q: 5, dur: .2, a: .05, vol: .05}); hit([[170, 1, .09], [340, .4, .05]], .12, .02); const g = document.createElement("div"); g.style.cssText = `position:fixed;z-index:9;pointer-events:none;left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px`; g.innerHTML = v.outerHTML; document.body.appendChild(g); g.firstChild.style.cssText = "width:100%;height:100%;display:block"; g.animate([{transform: "scale(1)", opacity: 1}, {transform: "scale(1.120)", opacity: 1, offset: .3}, {transform: `translate(${(innerWidth / 2 - q.left - q.width / 2).toFixed(0)}px,${(innerHeight * .55 - q.top - q.height / 2).toFixed(0)}px) scale(${(innerWidth / q.width * 1.700).toFixed(2)})`, opacity: 0}], {duration: 460, easing: "cubic-bezier(.45,.05,.4,1)"}).onfinish = () => g.remove(); }
window.SPENCER_FEEL = {tick, get vol() { return vol; }, get bed() { return Object.keys(bed); }, bar};
/* ===================== The little "+1" =====================
   Something picked up: a small number with its picture floats up from that spot and is gone within a second. More at once is bigger and golden.
   SP.plus(box, x, y, n, {icon}): x, y in pixels inside the box. Ones shortly after each other go left and right in turn, so they never cover each other. */
{ const SP = window.SP, st = document.createElement("style"); st.textContent = `.plus{position:absolute;left:0;top:0;z-index:6;pointer-events:none;display:flex;align-items:center;gap:3px;white-space:nowrap;font:600 21px/1 Fredoka,sans-serif;color:#fffdf6;text-shadow:0 1px 3px #000a,0 0 2px #000a;will-change:transform,opacity}.plus svg{width:20px;height:20px;display:block;filter:drop-shadow(0 1px 1.500px #0008)}.plus.big{font-size:30px;gap:4px;color:#ffe27a}.plus.big svg{width:27px;height:27px}`; document.head.appendChild(st);
let side = 1; const calm = matchMedia("(prefers-reduced-motion: reduce)");
SP.plus = (box, x, y, n, {icon = "i-apple"} = {}) => { if (!box || !isFinite(x + y)) return; const old = box.querySelectorAll(".plus"); if (old.length > 6) old[0].remove(); const e = document.createElement("div"), big = n > 1; e.className = "plus" + (big ? " big" : ""); e.setAttribute("aria-hidden", "true"); e.innerHTML = `+${n}<svg viewBox="0 0 24 24"><use href="#${icon}"/></svg>`; box.appendChild(e); side = -side; const w = e.offsetWidth, X = Math.max(4, Math.min(box.clientWidth - w - 4, x - w / 2 + (big ? 0 : side * 17))), Y = Math.max(8, y - 14), ms = big ? 1150 : 850, T = (dx, dy, k) => `translate(${(X + dx).toFixed(1)}px,${(Y + dy).toFixed(1)}px) scale(${k})`, end = () => e.remove(); if (!e.animate) { e.style.transform = T(0, 0, 1); setTimeout(end, ms); return; }
  e.animate(calm.matches ? [{transform: T(0, 0, 1), opacity: 0}, {transform: T(0, 0, 1), opacity: 1, offset: .15}, {transform: T(0, 0, 1), opacity: 1, offset: .7}, {transform: T(0, 0, 1), opacity: 0}] : [{transform: T(0, 10, .5), opacity: 0, easing: "cubic-bezier(.2,.9,.3,1.3)"}, {transform: T(0, -4, big ? 1.18 : 1.12), opacity: 1, offset: .16, easing: "ease-out"}, {transform: T(0, -12, 1), opacity: 1, offset: .34, easing: "ease-in-out"}, {transform: T(big ? 0 : side * 5, big ? -52 : -40, 1), opacity: 1, offset: .74, easing: "ease-in"}, {transform: T(big ? 0 : side * 6, big ? -66 : -52, .9), opacity: 0}], {duration: ms, fill: "both"}).onfinish = end; };
/** the counter it goes to gives a small nod */
SP.nod = e => { if (e && e.animate && !calm.matches) e.animate([{transform: "scale(1)"}, {transform: "scale(1.13)"}, {transform: "scale(1)"}], {duration: 260, easing: "ease-out"}); }; }
})();
