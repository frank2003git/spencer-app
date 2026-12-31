/* ===================== Quill & Dagger: history's mysteries, solved by Inspector Spencer (v0.5.6) =====================
   Owner: "a Murdle-like murder solver, based on real history (Caesar, Balthasar Gerards, Khan Krum…), think out of the box".
   A logic-grid detective game: every case is a real moment from history. Read the file, use the clues (and, in the hard
   cases, the statements: the culprit always lies) to fill the grid, accuse, then read what really happened and put the
   case's artefact in your cabinet. Cases: mystcases.js. Logic: mystsolve.js (also proves each case has one answer).
   State: SP.S.myst (travels with the cloud save). Own name and look; the genre's grid is generic. */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), esc = SP.esc;
const CASES = window.SPENCER_CASES || [], SOLVE = window.SPENCER_MYST_SOLVE, HIO = window.SPENCER_HOGIO;   // HIO: the real hedgehog as a hand (hogio.js)
const REG = {rome: ["Rome"], world: ["World"], nl: ["Netherlands"], bg: ["Bulgaria"]}, A = window.SPENCER_MYST_ART;
const LVL = ["", "Easy", "Medium", "Hard"], LANG = {bg: "In Bulgarian", nl: "In Dutch"};
const NOPE = ["Spencer's nose twitches. That doesn't add up.", "Spencer checks his notes again. Not quite.", "Hmm. A good theory, but the clues disagree.", "Spencer shakes his head slowly. Try again."];
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function ST() { const S = SP.S; if (!S.myst || S.myst.v !== 1) S.myst = {v: 1, c: {}, help: 0, liar: 0, auto: true}; return S.myst; }
function rec(id) { const st = ST(); return st.c[id] = st.c[id] || {m: {}, u: [], wrong: 0, hints: 0, done: 0}; }
const solved = () => CASES.filter(C => (ST().c[C.id] || {}).done).length;
const stars = () => CASES.reduce((n, C) => n + ((ST().c[C.id] || {}).done || 0), 0);
const unlocked = i => i < solved() + 3;
const save = () => SP.save();
const models = {}; const M = C => models[C.id] = models[C.id] || SOLVE.make(C);

/* ---------- look ---------- */
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-qd" viewBox="0 0 24 24"><path d="M5 20 19 6" stroke="#8b8f96" stroke-width="2.4" stroke-linecap="round"/><path d="M19 6l1.6-2.6L18 5z" fill="#c9d3dc"/><path d="M4 18.5l3 3" stroke="#6b4a2e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M18.5 19.5C13 17 8.5 11.5 7 3.5c4 2 8.5 6.5 11.5 16z" fill="#f1ecdd" stroke="#6b4a2e" stroke-width="1.2"/><path d="M18.5 19.5 9.5 7" stroke="#6b4a2e" stroke-width="1"/><circle cx="18.5" cy="19.6" r="1.4" fill="#d23a2c"/></symbol>`);
const css = document.createElement("style");
css.textContent = `
.qd{position:absolute;inset:0;padding:0 10px;display:flex;flex-direction:column;--qd-ok:#5b8f2d;--qd-no:#b0412f;--qd-ink2:color-mix(in srgb,var(--ink) 60%,transparent);--qd-paper:light-dark(#fbf4e0,#2a2a20);--qd-line:light-dark(#dcc79a,#4a4634);--qd-man:light-dark(#ecd5a2,#a98d5a);
background:radial-gradient(90% 60% at 50% 6%,#ffd79044,transparent 70%),repeating-linear-gradient(0deg,#0000 0 74px,#0000003d 74px 76px),repeating-linear-gradient(91deg,#0000 0 9px,#00000012 9px 11px,#0000 11px 26px),linear-gradient(170deg,light-dark(#8a5f3a,#4a3220),light-dark(#69442a,#2f1f14))}
.qd-scroll{flex:1;overflow:auto;padding:6px 2px 18px;-webkit-overflow-scrolling:touch;user-select:text;-webkit-user-select:text}
.qd h3{margin:14px 0 8px;font-size:17px;font-weight:600}.qd h3:first-child{margin-top:4px}.qd p{margin:6px 0;font-size:15px}
.qd-lead{color:var(--soft);font-size:14px;margin:2px 0 10px}.qd-desk>h3,.qd-desk>.qd-lead{color:#f8e9c9}.qd-desk>.qd-lead{opacity:.9}
.qd svg.qi{display:block;width:100%;height:100%;background:#f3e4c0;border-radius:8px}.qd svg.who{border-radius:10px}
.qd-map{position:relative;padding:9px;background:#f6ead0;border-radius:4px;box-shadow:0 2px 0 #c9b083,0 10px 24px #0005;transform:rotate(-.5deg);margin:4px 2px 14px;cursor:pointer}.qd-map .qd-mapsvg{display:block;width:100%;height:auto;aspect-ratio:400/372}
.qd-map::before,.qd-map::after{content:"";position:absolute;top:-4px;width:15px;height:15px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a8,#c08a2c);box-shadow:0 2px 3px #0006;z-index:2}.qd-map::before{left:9px}.qd-map::after{right:9px}
.qd-pin{position:absolute;width:26px;height:26px;min-height:0;margin:-25px 0 0 -13px;padding:0;background:none;border:0}.qd-pin svg{width:26px;height:28px;display:block;overflow:visible}.qd-pin.sel{z-index:3}.qd-pin.sel svg{transform:scale(1.4);transform-origin:50% 95%}.qd-pin.open:not(.sel) svg{animation:qdPin 2.6s ease-in-out infinite}@keyframes qdPin{0%,70%,100%{transform:none}80%{transform:translateY(-6px)}90%{transform:translateY(1px)}}
.qd-tag2{position:absolute;left:17px;right:17px;bottom:17px;display:flex;align-items:center;gap:10px;background:#fffaf0;color:#3e2b1e;border-radius:12px;padding:8px 8px 8px 12px;box-shadow:0 3px 12px #0004;z-index:4}.qd-tag2 div{flex:1;min-width:0}.qd-tag2 b{display:block;font:600 16px/1.15 Fredoka,sans-serif}.qd-tag2 small{color:#7a5f42;font-size:12.5px;display:block;line-height:1.25}.qd-tag2 button{background:var(--red);color:#fff;font-weight:600;min-height:42px;padding:0 16px}.qd-tag2 button:disabled{background:#cdbf9f;color:#6b5a44}
.qd-chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 30px}.qd-chips button{min-height:36px;font-size:14px;padding:0 13px;border-radius:99px;background:#fff3;color:#fff3dc}.qd-chips button.on{background:#f8e9c9;color:#3e2b1e;font-weight:600}
.qd-case{position:relative;display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 12px 13px;margin:0 0 27px;border-radius:4px 12px 12px 12px;background:linear-gradient(175deg,color-mix(in srgb,var(--qd-man) 88%,#fff),var(--qd-man));color:#3e2b1e;box-shadow:inset 0 1px 0 #fff8,0 3px 0 #0002,0 8px 16px #0004;min-height:84px;overflow:visible}
.qd-case::before{content:attr(data-r);position:absolute;left:0;top:-17px;height:18px;padding:0 13px;border-radius:9px 9px 0 0;background:color-mix(in srgb,var(--qd-man) 88%,#fff);font:600 12px/19px Nunito,sans-serif;color:light-dark(#6b4c28,#3e2b16)}
.qd-case .ic{position:relative;flex:none;width:60px;height:60px;padding:4px 4px 9px;background:#fffaf0;border-radius:3px;box-shadow:0 2px 5px #0004;transform:rotate(-3deg);box-sizing:border-box}.qd-case:nth-child(odd) .ic{transform:rotate(2.5deg)}.qd-case .ic svg.qi{border-radius:2px}.qd-case .ic::after{content:"";position:absolute;left:50%;top:-8px;width:9px;height:21px;margin-left:-4px;border:2px solid #97a0a6;border-radius:6px;box-sizing:border-box}
.qd-case .tx{flex:1;min-width:0}.qd-case b{display:block;font-weight:600;font-size:17px;line-height:1.2}.qd-case small{display:block;color:#6f5232;font-size:13px;line-height:1.3;margin-top:2px}
.qd-case .st{flex:none;text-align:center;font-size:13px;font-weight:600;color:#6f5232}.qd-stamp{display:inline-block;border:2.5px solid #b0301f;color:#b0301f;border-radius:7px;padding:3px 8px 4px;font:700 13px/1.1 Fredoka,sans-serif;letter-spacing:.08em;transform:rotate(-8deg);opacity:.85;text-transform:uppercase}.qd-stamp i{display:block;margin-top:2px}.qd-stars svg{width:15px;height:15px}.qd-stars .off{opacity:.25;filter:grayscale(1)}
.qd-case.lock{filter:saturate(.35) brightness(.86)}.qd-case.lock::after{content:"";position:absolute;top:0;bottom:0;right:64px;width:5px;background:repeating-linear-gradient(155deg,#cdb58a 0 4px,#a58a5a 4px 7px)}
.qd-case.lock .tx{margin-right:14px}.qd-cab{border-radius:14px;background:linear-gradient(#3a2618,#2a1a10);box-shadow:inset 0 0 0 7px #8a5a34,inset 0 0 0 9px #0005,inset 0 0 40px #000a,0 8px 20px #0005;padding:18px 16px 14px}.qd-shelf{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;border-bottom:8px solid #9a6a3e;border-radius:0 0 3px 3px;box-shadow:0 5px 8px #0008;margin-bottom:14px;padding:0 2px}.qd-shelf:last-child{margin-bottom:4px}
.qd-cab button{min-height:0;height:auto;aspect-ratio:1;padding:0 0 1px;background:none;border:0;border-radius:8px}.qd-cab button svg.qi{background:none;filter:drop-shadow(0 3px 3px #0009)}.qd-cab button.no svg.qi{filter:brightness(0) invert(.55);opacity:.17}.qd-cab button.gold{background:radial-gradient(circle at 50% 60%,#ffd77a66,transparent 68%)}
.qd-top{display:flex;align-items:center;gap:6px;padding:0 0 8px}.qd-top button{min-height:38px;padding:0 12px;font-size:14px;background:#f8e9c9;color:#3e2b1e;font-weight:600}.qd-top .t{flex:1;font-weight:600;font-size:16px;color:#f8e9c9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
.qd-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:0 8px;position:relative;z-index:1}
.qd-tabs button{min-height:40px;border-radius:12px 12px 0 0;background:color-mix(in srgb,var(--qd-man) 80%,#5a3a1c);color:light-dark(#4a3218,#231507);font-weight:600;font-size:15px}.qd-tabs button.on{background:var(--qd-paper);color:var(--ink)}
.qd-sh{background:var(--qd-paper);border-radius:12px;padding:12px 12px 18px;box-shadow:0 6px 18px #0004}.qd-bar{display:flex;gap:8px;padding:9px 0 9px}.qd-bar button{flex:1;font-weight:600;background:#f8e9c9;color:#3e2b1e}.qd-bar .go{background:var(--red);color:#fff;flex:1.4}.qd-bar svg{vertical-align:-3px}
.qd-meta{font-size:13px;color:var(--soft);font-weight:600}.qd-intro{display:flow-root;padding-top:8px}.qd-photo{float:right;width:112px;height:120px;padding:6px 6px 20px;box-sizing:border-box;margin:0 -2px 6px 12px;background:#fffaf0;box-shadow:0 2px 8px #0004;transform:rotate(3deg);position:relative}.qd-photo svg.qi{border-radius:2px}.qd-photo::after{content:"";position:absolute;left:50%;top:-12px;width:12px;height:30px;margin-left:-6px;border:2.5px solid #97a0a6;border-radius:8px;box-sizing:border-box}
.qd-ask{background:light-dark(#fff3a8,#5a5226);color:light-dark(#3e2b1e,#fdf3c8);padding:12px 14px;border-radius:2px;font:400 25px/1.12 "Hand","Segoe Print",cursive;margin:14px 6px 16px;transform:rotate(-.8deg);box-shadow:0 3px 8px #0002}
.qd-cards{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.qd-card{background:light-dark(#fffdf5,#34342a);border-radius:12px;padding:8px;box-shadow:0 1px 0 var(--qd-line),0 0 0 1px var(--qd-line);font-size:13px;line-height:1.32}
.qd-card .e{display:flex;gap:9px;align-items:center;margin-bottom:6px}.qd-card .e>span{flex:none;width:54px;height:54px}.qd-card .e>span.pp{width:56px;height:69px}.qd-card b{font-size:14.5px;line-height:1.16;font-weight:600;min-width:0;overflow-wrap:anywhere}.qd-card .tg{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.qd-card .tg span,.qd-tag{font-size:12px;padding:1px 8px;border-radius:99px;background:light-dark(#efe2c0,#4a4634);color:var(--ink)}
.qd-clue{display:flex;gap:11px;align-items:center;width:100%;text-align:left;padding:11px 13px;margin-bottom:8px;border-radius:10px;background:light-dark(#fffdf5,#34342a);color:var(--ink);box-shadow:0 0 0 1px var(--qd-line),0 2px 0 var(--qd-line);font-size:15.5px;line-height:1.35;min-height:50px;opacity:1}
.qd-clue .n{flex:none;width:27px;height:27px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:14px;background:light-dark(#efe2c0,#4a4634);color:var(--ink)}.qd-clue.used{opacity:.5}.qd-clue.used span:last-child{text-decoration:line-through}.qd-clue .n svg{width:18px;height:18px}
.qd-clue.qd-scene{box-shadow:0 0 0 2px var(--red)}.qd-clue .qd-who{flex:none;width:46px;height:57px}
.qd-grid{display:grid;gap:0;user-select:none;-webkit-user-select:none;margin:2px auto 0;touch-action:manipulation;justify-content:center}
.qd-h{display:grid;place-items:center;background:none;min-height:0;min-width:0;padding:3px;border-radius:8px;overflow:hidden}.qd-h>span{width:100%;height:100%;min-height:0}.qd-h svg.qi{border-radius:7px}.qd-h svg.who{object-fit:cover}
.qd-c{display:grid;place-items:center;min-height:0;padding:0;border-radius:0;background:light-dark(#fffdf5,#34342a);box-shadow:inset 0 0 0 .5px var(--qd-line);color:var(--ink)}.qd-c svg{width:62%;height:62%}
.qd-c.qx{color:light-dark(#b0412f,#ff8a72)}.qd-c.qax{color:light-dark(#b0412f66,#c9604ebb)}.qd-c.qv{color:#fff;background:var(--qd-ok)}
.qd-c.qbad{animation:qdBad .9s ease-in-out 2}.qd-c.qhint{background:#c98a12;color:#fff}.qd-c.qclash{background:color-mix(in srgb,var(--qd-no) 24%,var(--panel))}
@keyframes qdBad{50%{background:color-mix(in srgb,var(--qd-no) 45%,var(--panel))}}
.qd-c.qbl{box-shadow:inset 2px 0 0 var(--ink),inset 0 0 0 .5px var(--qd-line)}.qd-c.qbt{box-shadow:inset 0 2px 0 var(--ink),inset 0 0 0 .5px var(--qd-line)}.qd-c.qbl.qbt{box-shadow:inset 2px 2px 0 var(--ink),inset 0 0 0 .5px var(--qd-line)}
.qd-c.now svg{animation:qdIn .28s cubic-bezier(.3,1.7,.5,1)}@keyframes qdIn{from{transform:scale(.4)}}
.qd-legend{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 10px;font-size:12.5px;margin-top:16px;line-height:1.25}.qd-legend>b{font-weight:600;color:var(--soft)}.qd-legend div{display:flex;gap:6px;align-items:center;min-width:0}.qd-legend div>span{flex:none;width:26px;height:26px}.qd-legend div>span.pp{height:32px}.qd-legend svg.qi{border-radius:5px}
.qd-row{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:12px;flex-wrap:wrap}.qd-row button{min-height:42px;font-size:14.5px}
.qd-modal{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:6px 8px;background:#1c120abf}
.qd-sheet{position:relative;background:var(--qd-paper);color:var(--ink);border-radius:18px;box-shadow:0 10px 40px #0006;padding:18px 16px 16px;width:min(100%,400px);max-height:100%;overflow:auto;box-sizing:border-box;user-select:text;-webkit-user-select:text}
.qd-sheet h3{text-align:center;margin:0 0 10px;font-size:21px}.qd-x{position:absolute;top:8px;right:8px;width:40px;min-height:40px;padding:0;background:none;font-size:18px}
.qd-pk{display:flex;gap:7px;overflow-x:auto;margin:0 -16px 4px;padding:3px 16px 8px;scrollbar-width:none}.qd-pk button{flex:1 0 74px;max-width:96px;min-height:0;height:auto;padding:5px 4px 6px;background:none;border-radius:12px;font-size:12px;line-height:1.15;display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:500}.qd-pk button span{width:56px;height:56px}.qd-pk button span.pp{height:66px;width:54px}
.qd-pk button.on{background:light-dark(#fff3a8,#5a5226);box-shadow:0 0 0 2px #c98a12;font-weight:700}
.qd-let{position:relative;background:light-dark(#fffaf0,#e9dfc4);color:#3e2b1e;border-radius:4px;padding:12px 96px 13px 16px;min-height:104px;box-sizing:border-box;box-shadow:0 2px 0 #d9c69a,0 6px 16px #0003;font:400 23px/1.16 "Hand","Segoe Print",cursive;margin-top:4px}.qd-let u{text-decoration:none;border-bottom:1.5px dotted #a58a5a}.qd-let u.no{color:#a08a62;padding:0 12px}
.qd-wax{position:absolute;right:10px;bottom:10px;width:80px;height:80px;min-height:0;padding:0;border-radius:50%;border:0;background:none;color:#6b4a2e;font:600 14px/1.1 Nunito,sans-serif}.qd-wax:disabled{border:2px dashed #c9b083;opacity:1;color:#8a7048}.qd-wax svg.w{width:80px;height:80px;display:block;filter:drop-shadow(0 3px 3px #0005)}.qd-wax:not(:disabled):active svg.w{transform:scale(.94)}
.qd-wax.st svg.w{animation:qdWax .55s cubic-bezier(.3,1.5,.5,1)}@keyframes qdWax{0%{transform:scale(1)}35%{transform:scale(1.25)}60%{transform:scale(.82)}100%{transform:none}}
.qd-msg{min-height:22px;text-align:center;color:var(--red);font-size:15px;margin:9px 0 0;font-weight:600}
.qd-closed{text-align:center;padding:10px 0 2px}.qd-closed h2{margin:4px 0;font-size:26px;font-weight:600}.qd-big{width:132px;height:132px;margin:0 auto}.qd .qd-big svg.qi{background:radial-gradient(circle,#ffd77a88,transparent 70%)}
.qd-closed .qd-stamp{font-size:30px;padding:8px 18px 9px;border-width:4px;border-radius:12px;margin:12px 0 10px}.qd-closed .qd-stamp.hit{animation:qdHit .5s cubic-bezier(.5,0,.6,1) both .25s}@keyframes qdHit{0%{transform:rotate(-20deg) scale(2.6);opacity:0}60%{transform:rotate(-7deg) scale(.94);opacity:1}100%{transform:rotate(-8deg);opacity:.88}}
.qd-closed .qd-stars svg{width:34px;height:34px}
.qd-art{display:flex;gap:12px;align-items:center;background:light-dark(#fffdf5,#34342a);border-radius:14px;padding:12px;margin:14px 0;box-shadow:0 0 0 1px var(--qd-line)}.qd-art .e{flex:none;width:84px;height:84px}.qd-art small{color:var(--soft);font-size:14px;line-height:1.35;display:block}
.qd-facts{margin:6px 0;padding-left:20px;font-size:15px}.qd-facts li{margin:6px 0}.qd-truth::first-letter{font:700 40px/.8 Fredoka,sans-serif;float:left;margin:5px 7px 0 0;color:var(--red)}
.qd-lang{background:var(--btn);border-radius:14px;padding:10px 12px;margin:12px 0;font-size:15px}.qd-lang b{font-size:18px}
.qd-go{background:var(--red);color:#fff;font-weight:600;padding:0 18px}
.qd-fall{position:absolute;top:-40px;z-index:7;pointer-events:none;width:32px;height:32px}.qd .qd-fall svg{width:100%;height:100%;background:none}
.qd-clue.qd-sealed{background:repeating-linear-gradient(135deg,light-dark(#f6e9c6,#3a382a) 0 12px,light-dark(#ecd9ac,#4a4634) 12px 24px);font-weight:600}
.qd-stage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#f8e9c9}.qd-stage h3{margin:0;font-size:22px}.qd-stage .qd-lead{color:#f0dcb4}
.qd-art .crack{margin-top:8px;min-height:40px;font-size:14px;background:#3b3f45;color:#fff;font-weight:600}
@media (max-width:365px){.qd-card .e{gap:6px}.qd-card .e>span{width:44px;height:44px}.qd-card .e>span.pp{width:44px;height:54px}.qd-card b{font-size:13.500px}.qd-legend{font-size:12px;gap:6px}.qd-pk button{flex-basis:66px}}
@media (prefers-reduced-motion:reduce){.qd-pin svg,.qd-stamp.hit,.qd-wax svg{animation:none!important}}
`;
document.head.appendChild(css);

/* ---------- screens ---------- */
let cur = null, tab = "file", filter = "all", modalOn = false, sel = -1;
const box = () => $("#qd");
const pill = () => { if ($("#g-score")) $("#g-score").innerHTML = `${SP.em("star")} ${stars()}`; };
const X_ = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4.500C8 8 12 12 16 16M16 4C12 8 8 12 4 16.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>`, V_ = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.500 11C5.500 12.500 7 14.500 8 16.500C10 11 13 6.500 17 3.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const star3 = n => `<i class="qd-stars">${[1, 2, 3].map(k => `<span class="${k > n ? "off" : ""}">${SP.em("star")}</span>`).join("")}</i>`;
const wax = `<svg class="w" viewBox="0 0 80 80" aria-hidden="true"><path d="M40 3C52 1 60 8 68 14C78 20 76 32 78 41C80 52 72 60 65 67C57 77 47 75 38 78C27 79 19 72 12 65C2 58 5 47 3 38C1 27 9 20 15 13C22 5 31 6 40 3z" fill="#a8241c"/><path d="M40 12C56 11 68 24 68 40S56 68 40 68S12 56 12 40S24 13 40 12z" fill="#c43a2e"/><circle cx="40" cy="40" r="23" fill="#a8241c"/><path d="M22 47C20 34 28 25 40 25C48 25 53 31 55 38C57 41 60 43 61 45C60 47 57 48 54 48C50 53 44 54 38 54C30 54 24 52 22 47z" fill="#d8564a"/><path d="M27 34l-5-3M31 29l-3-5M37 26l-1-6M43 26l3-5M23 40l-5-1" stroke="#d8564a" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="40" r="2" fill="#7a1712"/><circle cx="61" cy="45" r="2.200" fill="#7a1712"/><path d="M18 22C22 15 30 12 37 12" stroke="#fff" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".4"/></svg>`;
const st_ = C => ST().c[C.id] || {};
function mapHtml() {
  const next = CASES.findIndex((C, i) => unlocked(i) && !st_(C).done); if (sel < 0) sel = next < 0 ? 0 : next;
  const D = CASES.filter(C => st_(C).done).sort((x, y) => (st_(x).at || 0) - (st_(y).at || 0)).map(C => A.pin(C.id)), th = D.map(([x, y], i) => i ? `<path d="M${D[i - 1][0]} ${D[i - 1][1] - 17}Q${(D[i - 1][0] + x) / 2} ${(D[i - 1][1] + y) / 2 + 7} ${x} ${y - 17}"/>` : "").join("");
  const head = (C, i) => { const d = st_(C).done, o = unlocked(i), f = d ? "#4f8526" : o ? "#c8322a" : "#a89a80"; return `<svg viewBox="0 0 26 28" aria-hidden="true"><ellipse cx="15" cy="26" rx="6" ry="1.800" fill="#0003"/><path d="M13 13V26" stroke="#5a4a38" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="8" r="${o ? 7 : 5}" fill="${f}" stroke="#3e2b1e" stroke-width="1.200"/><path d="M9.500 6Q11 3.500 13.500 3.600" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".7"/></svg>`; };
  return `<div class="qd-map" id="qd-map">${A.map(`<g fill="none" stroke="#c8322a" stroke-width="2" stroke-linecap="round">${th}</g>`)}${CASES.map((C, i) => { const [x, y] = A.pin(C.id); return `<button class="qd-pin ${unlocked(i) && !st_(C).done ? "open" : ""}" data-p="${i}" tabindex="-1" aria-label="${esc(C.title)}" style="left:calc(9px + (100% - 18px)*${(x / 400).toFixed(4)});top:calc(9px + (100% - 18px)*${(y / 372).toFixed(4)})">${head(C, i)}</button>`; }).join("")}<div class="qd-tag2" id="qd-tag2"></div></div>`;
}
function pickPin(i) {
  sel = i; const C = CASES[i], o = unlocked(i), r = st_(C), t = $("#qd-tag2"); if (!t) return;
  box().querySelectorAll("[data-p]").forEach(b => b.classList.toggle("sel", +b.dataset.p === i));
  const [, y] = A.pin(C.id); t.style.cssText = y > 262 ? "bottom:auto;top:17px" : "";
  t.innerHTML = `<div><b>${esc(C.title)}</b><small>${esc(C.place)} · ${esc(C.date)}</small></div><button ${o ? "" : "disabled"}>${!o ? "Locked" : r.done ? "Read" : Object.keys(r.m || {}).length ? "Go on" : "Open"}</button>`;
  t.onclick = e => e.stopPropagation(); t.querySelector("button").onclick = () => openCase(i);
}
function casebook() {
  cur = null; closeModal(); pill();
  const st = ST(), list = CASES.map((C, i) => ({C, i})).filter(x => filter === "all" || x.C.region === filter);
  box().innerHTML = `<div class="qd-scroll qd-desk">
    <p class="qd-lead" style="margin-top:0">Real mysteries from history. Find out who did it, then read what really happened.${HIO && HIO.live() ? " Turn your hedgehog to move the magnifier, press his nose to click." : ""}</p>
    ${mapHtml()}
    <div class="qd-chips">${[["all", "All"], ...Object.entries(REG).map(([k, v]) => [k, v[0]])].map(([k, n]) => `<button data-f="${k}" class="${filter === k ? "on" : ""}">${n}</button>`).join("")}</div>
    <div>${list.map(({C, i}) => { const r = st.c[C.id] || {}, open = unlocked(i), cover = A.place(C, C.L.find(l => l.id === C.crime.at));
      return `<button class="qd-case ${open ? "" : "lock"}" data-c="${i}" data-r="${REG[C.region][0]}" ${open ? "" : 'aria-disabled="true"'}><span class="ic">${cover}</span>
        <span class="tx"><b>${esc(C.title)}</b><small>${esc(C.place)} · ${esc(C.date)}</small></span>
        <span class="st">${r.done ? `<span class="qd-stamp">Closed${star3(r.done)}</span>` : open ? (Object.keys(r.m || {}).length ? "in progress" : LVL[C.level]) : "locked"}</span></button>`; }).join("")}</div>
    <h3>Your cabinet</h3><div class="qd-cab">${[0, 5, 10].map(k => `<div class="qd-shelf">${CASES.slice(k, k + 5).map(C => st_(C).done ? `<button data-art="${C.id}" class="${st_(C).safe ? "gold" : ""}" aria-label="${esc(C.art.name)}">${A.art(C.id)}</button>` : `<button class="no" disabled aria-label="Not found yet">${A.art(C.id)}</button>`).join("")}</div>`).join("")}</div>
    <p class="qd-lead" style="text-align:center;margin-top:12px">${solved()} of ${CASES.length} cases closed. New ones open as you solve.</p></div>`;
  box().querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; const y = $(".qd-desk").scrollTop; casebook(); $(".qd-desk").scrollTop = y; });
  box().querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const i = +b.dataset.c; if (!unlocked(i)) return SP.toast("Solve another case to open this one."); openCase(i); });
  box().querySelectorAll("[data-art]").forEach(b => b.onclick = () => artModal(CASES.find(C => C.id === b.dataset.art)));
  const mp = $("#qd-map"); box().querySelectorAll("[data-p]").forEach(b => b.onclick = e => { if (e.clientX) return; e.stopPropagation(); pickPin(+b.dataset.p); });   // a real tap takes the nearest pin (Rome has three), the hedgehog's click the one under the lens
  mp.onclick = e => { const R = mp.getBoundingClientRect(), W = R.width - 18; let bi = -1, bd = 1e9; CASES.forEach((C, i) => { const [x, y] = A.pin(C.id), d = Math.hypot(e.clientX - R.left - 9 - x / 400 * W, e.clientY - R.top - 9 - y / 400 * W + 14); if (d < bd) { bd = d; bi = i; } }); if (bd < 48) pickPin(bi); };
  pickPin(sel);
}
function openCase(i, t) {
  cur = i; const C = CASES[i], r = rec(C.id);
  if (r.done && !t) return reveal(true);
  if (!r.drawer && !t && HIO) return drawer(i);
  tab = t || (Object.keys(r.m).length ? "grid" : "file");
  render();
  const st = ST();
  if (!st.help) { st.help = 1; save(); setTimeout(howModal, 300); }
  else if (C.says && !st.liar) { st.liar = 1; save(); setTimeout(liarModal, 300); }
}
function render() {
  const C = CASES[cur]; if (!C) return casebook();
  pill();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back aria-label="Back to the casebook">‹ Cases</button><span class="t">${esc(C.title)}</span>${wakeBtn()}</div>
    <div class="qd-tabs" role="tablist">${[["file", "Case file"], ["clues", "Clues"], ["grid", "Grid"]].map(([k, n]) => `<button role="tab" data-t="${k}" class="${tab === k ? "on" : ""}" aria-selected="${tab === k}">${n}</button>`).join("")}</div>
    <div class="qd-scroll qd-sh" id="qd-body"></div>
    <div class="qd-bar"><button id="qd-hint">${SP.em("bulb")} Hint</button><button class="go" id="qd-accuse">Accuse</button></div>`;
  $("#qd-back").onclick = casebook; wireWake();
  box().querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
  $("#qd-hint").onclick = hintModal; $("#qd-accuse").onclick = accuseModal;
  ({file: fileTab, clues: cluesTab, grid: gridTab})[tab](C);
}
// the hedgehog rests after 2 idle minutes (so he boops and sleeps normally again); this brings him back as the cursor
const wakeBtn = () => HIO && NET && NET.connected && !HIO.streaming ? `<button id="qd-wake" title="Use the real hedgehog as the cursor">${SP.hogI} Use him</button>` : "";
function wireWake() { const b = $("#qd-wake"); if (b) b.onclick = () => { HIO.wake(); b.remove(); SP.toast("Pick him up and turn him: the magnifier follows."); }; }
const card = (C, k) => c => `<div class="qd-card"><div class="e">${pic(C, k, c)}<b>${esc(c.name)}</b></div>${esc(c.note)}${(c.tags || []).length ? `<div class="tg">${c.tags.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}</div>`;
const pic = (C, k, c) => `<span class="${k === "s" ? "pp" : ""}">${k === "s" ? A.who(C, c) : k === "w" ? A.thing(C, c) : A.place(C, c)}</span>`;
function fileTab(C) {
  $("#qd-body").innerHTML = `<div class="qd-intro"><div class="qd-photo">${A.place(C, C.L.find(l => l.id === C.crime.at))}</div><div class="qd-meta">${esc(C.place)} · ${esc(C.date)} · ${LVL[C.level]}</div>
    <p style="margin-top:8px">${esc(C.intro)}</p></div><div class="qd-ask">${esc(C.ask)}</div>
    <h3>Suspects</h3><div class="qd-cards">${C.S.map(card(C, "s")).join("")}</div>
    <h3>${esc(C.labels.w)}s</h3><div class="qd-cards">${C.W.map(card(C, "w")).join("")}</div>
    <h3>Places</h3><div class="qd-cards">${C.L.map(card(C, "l")).join("")}</div>
    <p class="qd-lead" style="margin-top:12px">Each suspect had exactly one ${esc(C.labels.w.toLowerCase())} and was in exactly one place. The little labels matter: clues use them. One clue is locked in an evidence box: open it with the key.</p>`;
}
function cluesTab(C) {
  const r = rec(C.id), used = new Set(r.u), byId = Object.fromEntries(C.S.map(s => [s.id, s]));
  let h = `<button class="qd-clue qd-scene" disabled><span class="n">${SP.em("search")}</span><span><b>The scene.</b> ${esc(C.crime.text)}</span></button>`;
  h += C.clues.map(([t], k) => k === sealed(C) && !r.open ? `<button class="qd-clue qd-sealed" id="qd-seal"><span class="n">${SP.em("lock")}</span><span>Sealed evidence. Open the lock to read clue ${k + 1}.</span></button>`
    : `<button class="qd-clue ${used.has("c" + k) ? "used" : ""}" data-u="c${k}"><span class="n">${k + 1}</span><span>${esc(t)}</span></button>`).join("");
  if (C.says) h += `<h3>Statements</h3><p class="qd-lead">Everyone tells the truth, except the culprit. The culprit always lies.</p>` +
    C.says.map(([who, t], k) => `<button class="qd-clue ${used.has("s" + k) ? "used" : ""}" data-u="s${k}"><span class="qd-who">${A.who(C, byId[who])}</span><span><b>${esc(byId[who].name)}:</b> “${esc(t)}”</span></button>`).join("");
  h += `<p class="qd-lead" style="text-align:center;margin-top:10px">Tap a clue to cross it off once you've used it.</p>`;
  $("#qd-body").innerHTML = h;
  const sb = $("#qd-seal"); if (sb) sb.onclick = () => lockModal(C);
  $("#qd-body").querySelectorAll("[data-u]").forEach(b => b.onclick = () => { const k = b.dataset.u, s = new Set(rec(C.id).u); s.has(k) ? s.delete(k) : s.add(k); rec(C.id).u = [...s]; save(); b.classList.toggle("used"); });
}

/* ---------- the grid: suspects and places down, things and places across ---------- */
function blocks(C) { const n = C.S.length; return {n, rows: [...C.S.map((c, i) => ["s", i, c]), ...C.L.map((c, i) => ["l", i, c])], cols: [...C.W.map((c, i) => ["w", i, c]), ...C.L.map((c, i) => ["l", i, c])]}; }
const keyOf = (rk, ri, ck, ci) => rk === "s" ? `s${ck}${ri}${ci}` : `lw${ri}${ci}`;     // sw / sl / lw blocks
function derived(C) {   // auto crosses: a tick crosses out the rest of its row and column inside its block; two ticks in a line clash
  const r = rec(C.id), n = C.S.length, ax = new Set(), clash = new Set();
  const tick = k => r.m[k] === 2;
  for (const b of ["sw", "sl", "lw"]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (!tick(b + i + j)) continue;
    for (let k = 0; k < n; k++) { if (k !== j) { const a = b + i + k; tick(a) ? clash.add(a).add(b + i + j) : ax.add(a); } if (k !== i) { const a = b + k + j; tick(a) ? clash.add(a).add(b + i + j) : ax.add(a); } }
  }
  return {ax: ST().auto ? ax : new Set(), clash};
}
function truthOf(C, k) {   // is this cell a tick in the real answer?
  const T = M(C).truth, b = k.slice(0, 2), i = +k[2], j = +k[3];
  return b === "sw" ? T.w[i] === j : b === "sl" ? T.l[i] === j : T.l.some((l, s) => l === i && T.w[s] === j);
}
function gridTab(C, flash, now) {
  const {n, rows, cols} = blocks(C), r = rec(C.id), {ax, clash} = derived(C);
  const W = Math.min(($("#qd-body").clientWidth || 340) - 24, 420), head = 46, cell = Math.floor(Math.min(52, (W - head - 4) / (2 * n)));
  let h = `<div class="qd-grid" style="grid-template-columns:${head}px repeat(${2 * n},${cell}px);grid-auto-rows:${cell}px;grid-template-rows:${head}px">`;
  h += `<span></span>` + cols.map(([k, i, c]) => `<button class="qd-h" data-h="${k}${i}" aria-label="${esc(c.name)}">${pic(C, k, c)}</button>`).join("");
  rows.forEach(([rk, ri, rc], y) => {
    h += `<button class="qd-h" data-h="${rk}${ri}" aria-label="${esc(rc.name)}">${pic(C, rk, rc)}</button>`;
    cols.forEach(([ck, ci, cc], x) => {
      if (rk === "l" && ck === "l") return h += `<span></span>`;
      const k = keyOf(rk, ri, ck, ci), v = r.m[k] || 0, cls = ["qd-c"];
      if (v === 2) cls.push("qv"); else if (v === 1) cls.push("qx"); else if (ax.has(k)) cls.push("qax");
      if (k === now && v) cls.push("now"); if (clash.has(k)) cls.push("qclash"); if (flash && flash.has(k)) cls.push("qbad"); if (r.hk && r.hk.includes(k) && v === 2) cls.push("qhint");
      if (x === n) cls.push("qbl"); if (y === n) cls.push("qbt");
      h += `<button class="${cls.join(" ")}" data-k="${k}" aria-label="${esc(rc.name)} and ${esc(cc.name)}: ${v === 2 ? "yes" : v === 1 || ax.has(k) ? "no" : "unknown"}">${v === 2 ? V_ : v === 1 || ax.has(k) ? X_ : ""}</button>`;
    });
  });
  h += `</div><div class="qd-legend">${["Suspects", C.labels.w + "s", "Places"].map(t => `<b>${esc(t)}</b>`).join("")}${C.S.map((_, i) => [["s", C.S], ["w", C.W], ["l", C.L]].map(([k, cs]) => `<div>${pic(C, k, cs[i])}${esc(cs[i].name)}</div>`).join("")).join("")}</div>
    <p class="qd-lead" style="margin-top:8px">Tap a square once for ✕ (not them), twice for ✓ (them). A ✓ crosses out the rest of its row and column.</p>
    <div class="qd-row"><button id="qd-auto">${ST().auto ? "Auto-cross: on" : "Auto-cross: off"}</button><button id="qd-clear">Clear grid…</button></div>`;
  $("#qd-body").innerHTML = h;
  $("#qd-body").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k, m = rec(C.id).m; m[k] = ((m[k] || 0) + 1) % 3; if (!m[k]) delete m[k]; save(); keepScroll(() => gridTab(C, null, k)); if (navigator.vibrate) navigator.vibrate(6); if (m[k] === 2) SP.tone(620, 780, .08, "triangle", .05); });
  $("#qd-body").querySelectorAll("[data-h]").forEach(b => b.onclick = () => SP.toast(b.getAttribute("aria-label")));
  $("#qd-auto").onclick = () => { ST().auto = !ST().auto; save(); keepScroll(() => gridTab(C)); };
  $("#qd-clear").onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = "Tap again to clear"; return; } rec(C.id).m = {}; rec(C.id).hk = []; save(); gridTab(C); };
}
function keepScroll(f) { const b = $("#qd-body"), y = b ? b.scrollTop : 0; f(); const b2 = $("#qd-body"); if (b2) b2.scrollTop = y; }

/* ---------- modals ---------- */
function modal(html) {
  closeModal();
  const o = document.createElement("div"); o.className = "qd-modal"; o.id = "qd-modal";
  o.innerHTML = `<div class="qd-sheet" role="dialog" aria-modal="true">${html}<button class="qd-x" data-back aria-label="Close">✕</button></div>`;
  box().appendChild(o); modalOn = true;
  o.onclick = e => { if (e.target === o) closeModal(); }; o.querySelector(".qd-x").onclick = closeModal;
  if (!reduced()) o.querySelector(".qd-sheet").animate([{transform: "translateY(20px)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 200, easing: "ease-out"});
  return o;
}
function closeModal() { const o = $("#qd-modal"); if (o) { const w = o.querySelector(".qd-hio"); if (w && w._hioStop) w._hioStop(); o.remove(); } modalOn = false; if (paused) { paused = false; HIO.cursor.pause(false); } }
let paused = false;
const sealed = C => C.clues.length - 1;   // the last clue of every case sits in the evidence box
function widgetModal(title, sub, run, then) {   // a lock / safe inside a modal; the cursor rests meanwhile (the nose is busy)
  modal(`<h3>${title}</h3><p class="qd-lead" style="text-align:center;margin:-4px 0 6px">${sub}</p><div class="qd-hio"></div>`);
  if (HIO.cursor.active || HIO.live()) { HIO.cursor.pause(true); paused = true; }
  run($("#qd-modal .qd-hio")).then(() => { if (!$("#qd-modal")) return; closeModal(); then(); });
}
function lockModal(C) {
  widgetModal("The evidence box", "Inside: the last clue of this case.", HIO.twist, () => { rec(C.id).open = 1; save(); tab = "clues"; render(); SP.toast(`Clue ${sealed(C) + 1} is out of the box.`); });
}
function drawer(i) {
  const C = CASES[i]; closeModal();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back>‹ Cases</button><span class="t">${esc(C.title)}</span></div>
    <div class="qd-stage"><h3>${esc(C.title)}</h3><p class="qd-lead" style="margin:0">${esc(C.place)} · ${esc(C.date)}</p><div class="qd-hio" style="margin-top:6px"></div></div>`;
  $("#qd-back").onclick = casebook;
  const w = $(".qd-stage .qd-hio"); HIO.cursor.pause(true);
  HIO.pull(w, {label: C.title}).then(() => { HIO.cursor.pause(false); if (cur !== i || !box()) return; rec(C.id).drawer = 1; save(); openCase(i); });
  const back = $("#qd-back"); back.onclick = () => { if (w._hioStop) w._hioStop(); HIO.cursor.pause(false); casebook(); };
}
function safeModal(C) {
  widgetModal("Spencer's safe", "The treasure is locked inside. Three numbers, found by feel.", HIO.dial, () => {
    const r = rec(C.id); if (!r.safe) { r.safe = 1; SP.gain(4, 5); SP.SND.coin(); } save(); reveal(lastAgain); SP.toast(`${C.art.name}: in your cabinet, polished. +5 acorns`); });
}
function howModal() {
  modal(`<h3>How it works</h3><p>${SP.hogI} Inspector Spencer is on the case. Each case is a real moment from history.</p>
    <p><b>1. Read the case file.</b> Suspects, things and places, each with little labels.</p>
    <p><b>2. Fill the grid with the clues.</b> Every suspect had exactly one thing and was in exactly one place. Mark ✕ for "no", ✓ for "yes".</p>
    <p><b>3. Accuse.</b> Who, with what, and where. Then read what really happened, and keep the case's treasure in your cabinet.</p>
    <p class="qd-lead">Wrong accusations and hints each cost a star. Stars earn acorns for Spencer.</p>
    <div class="qd-row"><button class="qd-go" id="qd-ok">On the case</button></div>`);
  $("#qd-ok").onclick = closeModal;
}
function liarModal() {
  modal(`<h3>New: statements</h3><p>From now on the suspects talk. <b>Everyone tells the truth, except the culprit, who always lies.</b></p>
    <p>Try a suspect as the culprit: if their statement turns out true, or someone else's turns out false, it wasn't them.</p>
    <div class="qd-row"><button class="qd-go" id="qd-ok">Got it</button></div>`);
  $("#qd-ok").onclick = closeModal;
}
function artModal(C) { modal(`<div class="qd-closed"><div class="qd-big">${A.art(C.id)}</div><h2>${esc(C.art.name)}</h2></div><p style="text-align:center">${esc(C.art.text)}</p><p class="qd-lead" style="text-align:center">${esc(C.title)} · ${esc(C.place)}, ${esc(C.date)}</p>
  <div class="qd-row"><button class="qd-go" id="qd-read">Read the case again</button></div>`); $("#qd-read").onclick = () => { closeModal(); openCase(CASES.indexOf(C)); }; }
function hintModal() {
  const C = CASES[cur];
  modal(`<h3>Ask Spencer</h3><p class="qd-lead" style="text-align:center">Each hint costs a star on this case.</p>
    <div class="qd-row" style="flex-direction:column;align-items:stretch"><button id="qd-check">${SP.em("search")} Check my grid for mistakes</button><button id="qd-fact">${SP.hogI} Sniff out one fact</button></div>`);
  $("#qd-check").onclick = () => {
    const r = rec(C.id), bad = new Set(Object.entries(r.m).filter(([k, v]) => (v === 2) !== truthOf(C, k)).map(([k]) => k));
    r.hints++; save(); closeModal(); tab = "grid"; render(); gridTab(C, bad);
    SP.toast(bad.size ? `Spencer found ${bad.size} mistake${bad.size > 1 ? "s" : ""} (flashing red).` : "No mistakes so far. Carry on, inspector!");
  };
  $("#qd-fact").onclick = () => {
    const r = rec(C.id), T = M(C).truth, n = C.S.length, todo = [];
    for (let s = 0; s < n; s++) { if (r.m[`sw${s}${T.w[s]}`] !== 2) todo.push([`sw${s}${T.w[s]}`, `${C.S[s].name} had ${C.W[T.w[s]].name.replace(/^A /, "a ").replace(/^An /, "an ")}`]);
      if (r.m[`sl${s}${T.l[s]}`] !== 2) todo.push([`sl${s}${T.l[s]}`, `${C.S[s].name} was at ${C.L[T.l[s]].name.replace(/^The /, "the ").replace(/^A /, "a ").replace(/^An /, "an ")}`]); }
    closeModal(); if (!todo.length) return SP.toast("Spencer has nothing to add: your grid already says it all.");
    const culprit = M(C).culprit(T), safe = todo.filter(([k]) => +k[2] !== culprit), pick = (safe.length ? safe : todo)[Math.floor(Math.random() * (safe.length ? safe : todo).length)];
    r.m[pick[0]] = 2; r.hk = [...(r.hk || []), pick[0]]; r.hints++; save(); tab = "grid"; render(); SP.toast(`Sniff sniff… ${pick[1]}.`);
  };
}
/** the accusation is a letter: pick who, what and where, it writes itself; the wax seal sends it */
function accuseModal() {
  const C = CASES[cur], pick = {s: -1, w: -1, l: -1}, L = {s: C.S, w: C.W, l: C.L}; let busy = false;
  const row = (k, t) => `<b>${t}</b><div class="qd-pk" data-p="${k}">${L[k].map((c, i) => `<button data-i="${i}">${pic(C, k, c)}${esc(c.name)}</button>`).join("")}</div>`, low = s => s.replace(/^(The|A|An) /, m => m.toLowerCase());
  modal(`<h3>Accuse</h3>${row("s", "Who?")}${row("w", "With what?")}${row("l", "Where?")}<div class="qd-let"><div id="qd-let"></div><button class="qd-wax" id="qd-do" disabled aria-label="Seal the accusation">seal</button></div><div class="qd-msg" id="qd-msg" role="status"></div>`);
  const u = (k, e) => pick[k] < 0 ? `<u class="no">${e}</u>` : `<u>${esc(low(L[k][pick[k]].name))}</u>`, b = $("#qd-do");
  const write = () => { $("#qd-let").innerHTML = `I accuse ${u("s", "who")}, with ${u("w", "what")}, at ${u("l", "where")}.`; const full = Object.values(pick).every(v => v >= 0); b.disabled = !full; b.innerHTML = full ? wax : "seal"; b.classList.remove("st"); };
  $("#qd-modal").querySelectorAll("[data-p]").forEach(g => g.querySelectorAll("button").forEach(x => x.onclick = () => { if (busy) return; pick[g.dataset.p] = +x.dataset.i; g.querySelectorAll("button").forEach(y => y.classList.toggle("on", y === x)); $("#qd-msg").textContent = ""; write(); }));
  b.onclick = async () => {
    if (busy) return; busy = true; b.classList.add("st"); if (navigator.vibrate) navigator.vibrate(30); SP.tone(170, 90, .16, "sine", .16); await wait(reduced() ? 0 : 700); busy = false; if (!$("#qd-do")) return;
    const T = M(C).truth, k = M(C).culprit(T), ok = pick.s === k && pick.w === T.w[k] && pick.l === T.l[k];
    if (!ok) { const r = rec(C.id); r.wrong++; save(); $("#qd-msg").textContent = NOPE[r.wrong % NOPE.length]; SP.SND.no(); b.classList.remove("st");
      const sh = $("#qd-modal .qd-sheet"); if (sh && !reduced()) sh.animate([0, -8, 8, -5, 5, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 400}); return; }
    solve(C);
  };
  write();
}

/* ---------- solved: what really happened ---------- */
function solve(C) {
  const r = rec(C.id), first = !r.done, s = Math.max(1, 3 - r.wrong - r.hints);
  if (first) {
    r.done = s; r.at = Date.now();
    const acorns = s * (4 + 3 * C.level); r.paid = acorns;
    SP.S.best.myst = solved(); SP.S.fun = SP.clamp(SP.S.fun + 8);
    SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin();
    const cheer = !(SP.S.word && SP.S.word.set && SP.S.word.set.cheer === false);
    if (cheer && NET && NET.myHog && NET.connected) NET.cue("win");   // the real hedgehog: fanfare (not in quiet hours)
  }
  save(); closeModal(); SP.SND.level(); reveal(false); fall(C);
}
let lastAgain = false;
function reveal(again) {
  lastAgain = again;
  const C = CASES[cur], r = rec(C.id), next = CASES.findIndex((X, i) => i > cur && !(ST().c[X.id] || {}).done && unlocked(i));
  pill();
  box().innerHTML = `<div class="qd-top"><button id="qd-back" data-back>‹ Cases</button><span class="t">${esc(C.title)}</span></div><div class="qd-scroll qd-sh">
    <div class="qd-closed"><span class="qd-stamp ${again ? "" : "hit"}">Case closed</span>
      <div>${star3(r.done)}</div>${!again && r.paid ? `<p class="qd-lead">+${r.paid} acorns for Spencer</p>` : ""}</div>
    <div class="qd-art"><span class="e">${A.art(C.id)}</span><div><b>${esc(C.art.name)}</b><br><small>${esc(C.art.text)}</small>${!r.safe && HIO ? `<br><button class="crack" id="qd-crack">Crack the safe to polish it (+5 acorns)</button>` : ""}</div></div>
    <h3>What really happened</h3>${C.truth.map((t, i) => `<p class="${i ? "" : "qd-truth"}">${esc(t)}</p>`).join("")}
    <h3>Did you know?</h3><ul class="qd-facts">${C.facts.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
    ${C.lang ? `<div class="qd-lang">${LANG[C.lang.code]}: <b>${esc(C.lang.word)}</b>${C.lang.say ? ` (${esc(C.lang.say)})` : ""} = ${esc(C.lang.means)}</div>` : ""}
    <div class="qd-row">${next >= 0 ? `<button class="qd-go" id="qd-next">Next case</button>` : ""}<button id="qd-again">Play it again</button><button id="qd-book">Casebook</button></div></div>`;
  $("#qd-back").onclick = casebook; $("#qd-book").onclick = casebook;
  const cb = $("#qd-crack"); if (cb) cb.onclick = () => safeModal(C);
  $("#qd-again").onclick = () => { r.m = {}; r.u = []; r.hk = []; save(); openCase(cur, "file"); };
  const nb = $("#qd-next"); if (nb) nb.onclick = () => openCase(next);
}
function fall(C) {
  if (reduced() || !box()) return;
  for (let k = 0; k < 18; k++) {
    const s = document.createElement("span"); s.className = "qd-fall"; s.innerHTML = [A.art(C.id), SP.em("star"), SP.em("spark"), A.art(C.id), SP.em("leaf")][k % 5];
    s.style.left = Math.random() * 92 + "%"; box().appendChild(s);
    s.animate([{transform: "translateY(0) rotate(0)"}, {transform: `translateY(${box().clientHeight + 40}px) rotate(${Math.random() * 600 - 300}deg)`}],
      {duration: 1900 + Math.random() * 1300, delay: Math.random() * 500, easing: "cubic-bezier(.3,.1,.6,1)"}).onfinish = () => s.remove();
  }
}

/* ---------- start / stop / menu ---------- */
function start() { ST(); filter = "all"; casebook(); if (HIO) { HIO.begin("myst"); HIO.cursor.on(box()); setTimeout(() => { if (HIO.live() && !cur && box() && $(".qd-case")) casebook(); }, 2500); } }
function stop() { closeModal(); cur = null; if (HIO) { HIO.cursor.off(); HIO.end(); } }
function sub() { const n = solved(); return n >= CASES.length ? `all ${n} cases closed!` : n ? `${n} of ${CASES.length} closed` : `${CASES.length} real cases`; }
SP.EXT.myst = {title: "Quill & Dagger", noIntro: true, html: `<div class="qd" id="qd"></div>`, open: () => { SP.startGame("myst"); },
  start, stop, reward: () => 0, _t: {CASES, openCase, casebook, solve, truthOf, rec, accuse: () => accuseModal(), tab: t => { tab = t; render(); }, lock: i => lockModal(CASES[i]), safe: i => safeModal(CASES[i])}};
SP.section({title: "History mysteries", order: -1.8, sleepOk: true, note: () => "Real cases from history, from Rome to Delft to the Balkans. Inspector Spencer needs you.",
  items: () => [{id: "myst", name: "Quill & Dagger", icon: "i-qd", sub}]});
})();
