/* ============================================================================================================
   neighbour.js (v0.8.1): the other hedgehog on your hill (idea 1 of the big round).
   A second, small hedgehog on the hill behind Spencer: the partner's one, in the outfit they picked, facing yours. It shows what's
   going on right now, and only that: no times, no history (owner's choice), nothing new is shared for it.
     play  – they're playing a game (its icon in a bubble) · app – their app is open · awake – their hedgehog is awake off the station
     dock  – their hedgehog is on the station (asleep next to a glowing mushroom) · off – none of these (asleep)
   Sources: presence and hedgehog status (NET), the outfit from the partner's cloud save. A partner without a hedgehog of their own
   simply goes by their app. Tap it: a heartbeat, a letter, a game together. A boop or hug from them lifts a heart off the hill.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), T = () => window.SPENCER_TOGETHER;
const css = document.createElement("style"); css.textContent = `
#far-hog{transition:filter .6s}.scene.night #far-hog{filter:brightness(.74) saturate(.85)}
#far-hog .hop{animation:fhHop 4.6s ease-in-out infinite}@keyframes fhHop{0%,82%,100%{transform:translateY(0)}88%{transform:translateY(-3px)}94%{transform:translateY(0)}97%{transform:translateY(-1.5px)}}
#far-hog .br{transform-origin:0 0;animation:fhBr 4.4s ease-in-out infinite}@keyframes fhBr{50%{transform:scale(1.02,.965)}}
#far-top .zs{fill:#6b6250}.scene.night #far-top .zs{fill:#fff8d6}#far-top .z{animation:fhZ 4.4s ease-in-out infinite;opacity:0}#far-top .z+.z{animation-delay:.7s}@keyframes fhZ{30%,60%{opacity:.95}100%{opacity:0;transform:translate(3px,-7px)}}
#far-top .fly{animation:fhFly 2.4s ease-out forwards}@keyframes fhFly{0%{opacity:0;transform:translateY(4px) scale(.5)}20%{opacity:1}100%{opacity:0;transform:translateY(-52px) scale(1.25)}}
.fh-pic{display:block;width:min(100%,250px);margin:2px auto 0}.fh-now{text-align:center;font-size:17px;margin:2px 0 14px!important;color:var(--ink)!important}
.fh-acts{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fh-acts button{display:flex;align-items:center;gap:10px;min-height:56px;text-align:left;font-weight:600;font-size:15px;line-height:1.2}
.fh-acts svg{width:30px;height:30px;flex:none}.fh-acts .main svg{filter:brightness(0) invert(1)}.fh-acts .main{grid-column:1/-1;justify-content:center;background:var(--red);color:#fff}
@media (prefers-reduced-motion:reduce){#far-hog .hop,#far-hog .br{animation:none}#far-top .z{animation:none;opacity:.9}}`; document.head.appendChild(css);

const ICON = {rider: "i-horse", snake: "i-worm", homes: "i-homes", memory: "i-toad", word: "i-wordhog", myst: "i-qd", air: "i-quill", balance: "i-acorn2", bowl: "i-bowl", draw: "i-revolver", empire: "i-hazel", fish: "i-fish",
  golf: "i-golf", mirror: "i-mirror", nails: "i-polish", nuts: "i-nut", roll: "i-ball"};
const icon = g => ICON[g] && document.getElementById(ICON[g]) ? ICON[g] : "i-leaf";
let known = false; setTimeout(() => { known = true; paint(); }, 7000);     // the first seconds nothing is known yet: don't show a guess
function now() {      // {k, g}: what's going on at the other side, or null when there's nothing to go by
  if (!NET.me || !NET.configured()) return null;
  if (!NET.connected) return known ? {k: "lost", g: ""} : null;
  const h = NET.hogStatus[NET.partnerHog], g = T().playing(NET.partner);
  if (T().online(NET.partner)) return {k: g ? "play" : "app", g};
  if (h && h.on) return {k: h.dock ? "dock" : "awake", g: ""};
  return h || NET.presence[NET.partner] || known ? {k: "off", g: ""} : null;
}
const asleep = k => k === "dock" || k === "off" || k === "lost";
const name = () => NET.name(NET.partner);
function words(s) {
  const n = name();
  return s.k === "play" ? `${n} is playing ${T().gameName(s.g)}.` : s.k === "app" ? `${n} is in the app right now.` : s.k === "awake" ? `${n}'s hedgehog is awake.`
    : s.k === "dock" ? `${n}'s hedgehog is asleep on the station.` : s.k === "lost" ? "You're not connected right now." : `${n}'s hedgehog is asleep.`;
}
const wear = () => (NET.partnerSave && NET.partnerSave.wear) || {};
const ART = window.SP_ART, drawing = (s, small) => asleep(s.k) && window.SPENCER_MEADOW ? SPENCER_MEADOW.curlArt() : SP.miniHog(wear(), asleep(s.k) ? "closed" : s.k === "play" ? "happy" : "open", small);
const lamp = () => `<path d="M-5 1Q-6.500 -10 -3.500 -21H3.500Q6.500 -10 5 1Q0 2.500 -5 1z" fill="#f6f1e4"/><path d="M1.500 -21H3.500Q6.500 -10 5 1L2 1.700Q4.500 -10 1.500 -21z" fill="#d9ccae"/><path d="M-6 -15.500C-5 -18 5 -18 6 -15.500C5 -13.500 -5 -13.500 -6 -15.500z" fill="#fbf7ec"/><path d="M-17.500 -20Q-16 -39 0 -40 16 -39 17.500 -20 0 -16 -17.500 -20z" fill="#d23a2c"/><path d="M17.500 -20Q16 -35 5 -39Q13 -30 11.500 -17.800z" fill="#9c2419" opacity=".35"/><g fill="#fffaf0"><path d="M-11 -26c0 -3 5 -4 6 -1c0 3 -5 4 -6 1zM-3 -34c1 -2.500 7 -2 6.500 .8c-1 2.500 -7 2 -6.500 -.8zM6 -25c0 -3 5.500 -3 5.500 0c-.5 2.500 -5 2.700 -5.500 0zM-3.500 -23c1 -1.800 4 -1.500 4 .3c-1 1.500 -4 1.500 -4 -.3z"/></g><path d="M-17.500 -20Q0 -16 17.500 -20Q16 -16.500 0 -15.500Q-16 -16.500 -17.500 -20z" fill="#f3e6cf"/>`;

/* ---------- on the hill ---------- */
const at = () => ART.spot(SP.S.wear.bg), spot = () => { const [x, y] = at().hog; return `translate(${x} ${y})`; };   // the flat spot of the hill (v0.9.0)
let painted = "";
function paint(force) {
  const g = document.getElementById("far-hog"), top = document.getElementById("far-top"); if (!g || !top) return;
  const s = now(), key = s ? [s.k, s.g, name(), JSON.stringify(wear()), SP.S.wear.bg].join("|") : "";
  if (!force && key === painted && !!g.firstChild === !!key) return; painted = key;
  if (!s) { g.innerHTML = top.innerHTML = ""; return; }
  const zz = asleep(s.k);
  // v0.9.0: the shadow hugs the hill, his feet and the mushroom stand in the grass
  const [hx, hy] = at().hog, [lx, ly] = at().lamp, dx = lx - hx, dy = ly - hy, dock = s.k === "dock";
  g.innerHTML = `<g transform="${spot()}"><path d="M-23 1.500C-18 -1 16 -1.500 22 1.200C20 3.600 -18 4.200 -23 1.500z" fill="#1d2a0c" opacity=".28"/>${dock ? `<g transform="translate(${dx} ${dy})"><path d="M-9 1C-6 -1 9 -1 12 1.200C9 3.200 -7 3.200 -9 1z" fill="#1d2a0c" opacity=".28"/><g transform="scale(.74)">${lamp()}</g></g>` : ""}<g class="${zz ? "br" : "hop"}"><g transform="scale(-.33 .33)">${drawing(s, true)}</g></g></g>${ART.farGrass(SP.S.wear.bg)}`;
  // above the night tint: the lamp's glow, the bubble, the z's, and the part you tap
  top.innerHTML = `<g transform="${spot()}">${s.k === "dock" ? `<circle cx="${dx}" cy="${dy - 18}" r="27" fill="url(#g-glow)" opacity=".75" pointer-events="none"/>` : ""}
    ${s.k === "play" ? `<g transform="translate(-14 -62)" pointer-events="none"><circle cx="0" cy="0" r="14" fill="#fffdf6"/><circle cx="7" cy="17" r="3" fill="#fffdf6"/><circle cx="10" cy="24" r="1.700" fill="#fffdf6"/><use href="#${icon(s.g)}" x="-9.500" y="-9.500" width="19" height="19"/></g>` : ""}
    ${zz ? `<g class="zs" font-weight="700" pointer-events="none"><text class="z" x="-26" y="-32" font-size="11">z</text><text class="z" x="-33" y="-41" font-size="8">z</text></g>` : ""}
    <g id="far-fly"></g><rect id="far-tap" x="-36" y="-46" width="${s.k === "dock" ? 84 : 72}" height="54" rx="12" fill="transparent" style="cursor:pointer" role="button" tabindex="0" aria-label="${SP.esc(words(s))}"/></g>`;
  const t = $("#far-tap"); t.onclick = e => { e.stopPropagation(); sheet(); }; t.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sheet(); } };
}
function heart() {    // a heart rises from the hill
  const f = document.getElementById("far-fly"); if (!f || document.hidden) return;
  const h = document.createElementNS("http://www.w3.org/2000/svg", "g"); h.setAttribute("transform", "translate(-9 -44)"); h.setAttribute("pointer-events", "none"); h.innerHTML = `<use class="fly" href="#i-heart" width="18" height="18"/>`;
  f.appendChild(h); setTimeout(() => h.remove(), 2500);
}
function refresh() { paint(); if ($("#fh-body") && SP.sheet.classList.contains("on")) draw(); }
for (const e of ["presence", "partner", "hogStatus", "connect", "close"]) NET.on(e, () => setTimeout(refresh, 0));
setInterval(() => { if (!document.hidden) refresh(); }, 3000);
let first = true; setTimeout(() => { first = false; }, 9000);
NET.on("hogEvent", ({hog, e}) => { if (!first && hog === NET.partnerHog && e && (e.k === "boop" || e.k === "hug") && (!e.t || Date.now() / 1000 - e.t < 120)) setTimeout(heart, 200); });

/* ---------- a tap: say hello ---------- */
function sheet() {
  const s = now(); if (!s) return T().open();
  SP.openSheet(SP.head(SP.esc(name())) + `<div id="fh-body"></div>`, sheet); drawn = ""; draw();
}
let drawn = "";
function draw() {
  const b = $("#fh-body"), s = now(); if (!b || !s) return; const k = [s.k, s.g, JSON.stringify(wear()), name()].join("|"); if (k === drawn && b.firstChild) return; drawn = k;
  const act = (id, i, t, c = "") => `<button type="button" id="${id}" class="${c}">${SP.ico(i)}<span>${t}</span></button>`, ok = s.k !== "lost";
  b.innerHTML = `<svg class="fh-pic" viewBox="-105 -122 210 134" aria-hidden="true"><ellipse cx="0" cy="8" rx="104" ry="12" fill="#6f8b33" opacity=".55"/>${s.k === "dock" ? `<circle cx="-72" cy="-28" r="42" fill="url(#g-glow)" opacity=".8"/><g transform="translate(-76 4) scale(1.25)">${lamp()}</g>` : ""}
      <g transform="translate(${s.k === "dock" ? 14 : 0} 4) scale(${s.k === "dock" ? .9 : 1})">${drawing(s)}</g></svg>
    <p class="fh-now" aria-live="polite">${SP.esc(words(s))}</p>
    <div class="fh-acts">${s.g === "rider" ? act("fh-watch", "i-horse", `Watch ${SP.esc(name())} ride`, "main") : ""}${ok ? act("fh-hb", "i-heart", "Send a heartbeat", s.g === "rider" ? "" : "main") : ""}
      ${act("fh-let", "i-letter", "Write a letter")}${ok ? act("fh-race", "i-horse", "Race to Sofia") + act("fh-bowl", "i-bowl", "Bowling duel") : ""}${act("fh-more", "i-hog", "More together")}</div>`;
  const on = (id, f) => { const x = $("#" + id); if (x) x.onclick = f; };
  on("fh-hb", () => { if (T().heartbeat()) { heart(); } }); on("fh-watch", () => window.SPENCER_LIVE && SPENCER_LIVE.watch(NET.partner));
  on("fh-let", () => window.SPENCER_MAIL && SPENCER_MAIL.compose()); on("fh-race", () => play("duelrace")); on("fh-bowl", () => play("duelbowl")); on("fh-more", () => T().open());
}
function play(id) {     // the same rule as the Play menu: Spencer has to be awake
  if (SP.S.asleep) return SP.toast(`${SP.S.name} is asleep. Wake him first.`);
  if (SP.S.energy < 10) return SP.toast(`${SP.S.name} is too tired to play.`);
  SP.EXT[id].open();
}
window.SPENCER_NEIGHBOUR = {now, words, paint, sheet, heart};
setTimeout(paint, 0);
})();
