/* ===================== classics.js: Hoglet snake + Mushroom memory, remade (v0.5.6) =====================
   Owner: "improve the visuals on snake and memory, improve the mechanics of memory; perfect versions, professional, flowing".
   Snake: a garden board drawn once (grass, flowers, a hedge frame), Spencer leading a train of baby hoglets that glide
   between squares (not jump), buffered turns, nothing moves until the first swipe, three kinds of food, crumbs and pop-ups,
   a dizzy crash. Memory: 3D flip cards, four levels with a peek at the start, stars by moves, combos, a golden acorn that
   shows every card for a moment, and three decks: forest friends, the garden, and word pairs (a picture and its Dutch or
   Bulgarian word, from the School courses). Both replace the old versions in core.html. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), esc = SP.esc, EXT = SP.EXT, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const css = document.createElement("style");
css.textContent = `
.snk{position:absolute;inset:0 10px;display:flex;flex-direction:column}.snk canvas{flex:1;min-height:0;width:100%;border-radius:22px;touch-action:none;display:block}
/* v0.6.1 owner: the thumb joystick is back (v0.5.2): drag the knob, the strongest direction turns the train */
.snk-joy{display:grid;place-items:center;padding:10px 0 8px}
.snk-stick{position:relative;width:128px;height:128px;border-radius:50%;touch-action:none;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--moss) 22%,var(--btn)),color-mix(in srgb,var(--btn) 72%,#000));box-shadow:inset 0 3px 10px #0005,inset 0 -2px 0 #fff2,0 2px 0 #fff1}
.snk-stick::before{content:"";position:absolute;inset:16px;border-radius:50%;border:2px dashed color-mix(in srgb,var(--ink) 14%,transparent)}
.snk-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#ffb07a,#e0702e 55%,#a2481a);box-shadow:0 6px 14px #0006,inset 0 -4px 0 #0003,inset 0 2px 0 #fff5;transition:transform .14s cubic-bezier(.3,1.6,.5,1)}
.snk-knob::after{content:"";position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle,#0000 40%,#0002 41%,#0002 55%,#0000 56%)}
.snk-stick.drag .snk-knob{transition:none}
.snk-a{position:absolute;font-size:13px;color:var(--soft);opacity:.5;transition:opacity .1s,color .1s,transform .1s}.snk-a.u{left:50%;top:5px;transform:translateX(-50%)}.snk-a.d{left:50%;bottom:5px;transform:translateX(-50%)}
.snk-a.l{top:50%;left:7px;transform:translateY(-50%)}.snk-a.r{top:50%;right:7px;transform:translateY(-50%)}.snk-a.on{opacity:1;color:#e0702e}
`;
document.head.appendChild(css);

/* Hoglet snake lives in garden.js since v0.9.7 (3D). */

/* Mushroom memory lives in memory.js since v0.9.7 (3D). */
})();
