/* ===================== Spencer's school v3 (v0.6): four courses, taught like a good teacher would =====================
   Owner (v0.5.2): "build up knowledge in small steps – not learn 'apple' and 'shoe' and then have to translate 'Ik ga een kip
   kopen'". Owner (v0.6): expand both courses, add German and Spanish, a skip test like Duolingo's, and none of the things
   people hate about Duolingo: no nonsense sentences, not too fast or too slow, real grammar like at school, not a
   pseudo-learning tool.
   How it teaches:
   - Every sentence is something a person would actually say. Words are always taught before they are used (the tests
     check every sentence and story line of every course).
   - Grammar is explained, like at school: each unit has notes (open them with "Notes" on the unit), and lessons that bring
     a new rule start with a short rule card, often with a table. Wrong answers say why, not only what.
   - Recognition first, then production: a word is picked from choices until it is strong, then typed; sentences go from
     tiles to typing the whole thing, dictation and (if the phone can) saying it out loud.
   - Real spaced repetition: every word has a box (0–5); a right answer moves it up once per session, a wrong one down, and
     each box has its own waiting time before the word is due again. Review takes the due ones first.
   - Pace is hers: short / normal / long lessons; a shaky lesson offers a redo, an easy one points at the jump test.
   - Jump test: on a later unit, one lesson-length test made of the hardest sentences of everything in between. Pass it
     (at most 2 mistakes) and those lessons count as done.
   - Every unit ends with a short story: a real conversation to read and hear, with a few questions.
   - No hearts and no guilt: the streak forgives one missed day a week.
   Content lives in school_nl.js, school_bg.js, school_de.js and school_es.js (window.SCHOOL_DATA). Lesson keys stay
   `unit-lesson`, so progress from v0.5 carries over; new units are only ever appended. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), EXT = SP.EXT, esc = SP.esc;
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-nl" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><path d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5V9.7H2V7.5A2.5 2.5 0 0 1 4.5 5z" fill="#ae1c28"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#21468b"/></symbol>
<symbol id="i-bg" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><rect x="2" y="9.7" width="20" height="4.6" fill="#00966e"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#d62612"/></symbol>
<symbol id="i-de" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#ffce00"/><path d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5V9.7H2V7.5A2.5 2.5 0 0 1 4.5 5z" fill="#1a1a1a"/><rect x="2" y="9.7" width="20" height="4.6" fill="#dd0000"/></symbol>
<symbol id="i-es" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#c60b1e"/><rect x="2" y="8.5" width="20" height="7" fill="#ffc400"/><rect x="6" y="10.5" width="2.6" height="3" rx=".6" fill="#c60b1e" opacity=".8"/></symbol>
<symbol id="i-fr" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><path d="M4.5 5H8.7v14H4.5A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5z" fill="#002395"/><path d="M15.3 5h4.2A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-4.2z" fill="#ed2939"/></symbol>
<symbol id="i-cap" viewBox="0 0 24 24"><path d="M6 10.800V16C6 17.700 9 18.800 12 18.800C15 18.800 18 17.700 18 16V10.800z" fill="#3a3236"/><path d="M1.500 9.300L12 4.500L22.500 9.300V10.300L12 15L1.500 10.300z" fill="#2a2326"/><path d="M1.500 9.300L12 4.500L22.500 9.300L12 14z" fill="#5d5257"/><path d="M4.500 9.200L12 5.800L16.500 7.900" stroke="#8d8086" stroke-width=".7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9.300C15 8.900 18.500 9.500 20 10.600V15" stroke="#f2c04a" stroke-width="1.200" fill="none" stroke-linecap="round"/><path d="M19 15H21L21.600 19.300Q20 20 18.400 19.300z" fill="#f2c04a"/></symbol>`);
document.head.insertAdjacentHTML("beforeend", `<style>
.crs,.ls,.sc-ov{--pp:var(--red);--pp2:light-dark(#fbeae3,#3a221d);--pp3:light-dark(#9c2015,#f5b5a8);--ok:#4f8f2f;--okbg:light-dark(#e5f2da,#1f3319);--badc:light-dark(#a8620c,#d98a2a);--badbg:light-dark(#fbefd8,#33281a)}
.crs{position:absolute;inset:0;overflow:auto;padding:0 12px 40px;scroll-behavior:smooth}
.crs-head{position:sticky;top:0;z-index:3;padding:6px 2px 10px;background:linear-gradient(var(--bg) 82%,transparent)}
.crs-row{display:flex;gap:8px;align-items:center}.crs-row svg{width:30px;height:30px;flex:none}.crs-row b{font-size:19px}
.crs-row .sp{flex:1}.crs-ic{min-height:40px;width:40px;padding:0;border-radius:50%;font-size:18px;background:var(--btn)}
.crs-pill{background:var(--btn);border-radius:99px;padding:6px 11px;font-weight:600;font-size:13.5px;white-space:nowrap;display:inline-flex;gap:4px;align-items:center}
.crs-act{display:flex;gap:8px;margin-top:8px}.crs-act button{flex:1;min-height:44px;border-radius:14px;font-weight:600;font-size:14.5px;background:var(--panel);box-shadow:inset 0 0 0 2px var(--line),0 3px 0 var(--line)}
.crs-act button.due{box-shadow:inset 0 0 0 2px var(--pp),0 3px 0 var(--pp);color:var(--pp3)}.crs-act button .n{display:inline-block;min-width:20px;padding:0 6px;border-radius:10px;background:var(--pp);color:#fff;font-size:12px;margin-left:4px}
.crs-prog{height:6px;border-radius:4px;background:var(--line);overflow:hidden;margin-top:8px}.crs-prog i{display:block;height:100%;background:linear-gradient(90deg,#f0a640,#d23a2c);border-radius:4px}
.unit{position:relative;border-radius:22px;padding:14px 14px 12px;color:#fff;margin:18px 0 6px;overflow:hidden;box-shadow:0 5px 0 #0002}
.unit::after{content:"";position:absolute;right:-30px;top:-40px;width:140px;height:140px;border-radius:50%;background:#ffffff14}
.unit small{opacity:.9;font-size:12.5px;letter-spacing:.04em;text-transform:uppercase}.unit b{font-size:20px;display:block;line-height:1.15;margin:1px 0 3px}
.unit .can{font-size:13.5px;opacity:.95;display:block}.unit .ub{display:flex;gap:8px;margin-top:10px;position:relative;z-index:1}
.unit .ub button{background:#ffffff2e;color:#fff;min-height:36px;border-radius:18px;font-size:13.5px;padding:0 14px;font-weight:600}
.unit .ub button.jump{background:#fff;color:#8f2116}
.unit.lock{background:light-dark(#a69f90,#3a382f)!important}
.unit-notes{display:none;background:var(--panel);border-radius:18px;padding:14px;box-shadow:inset 0 0 0 2px var(--line);margin:8px 0;animation:lsIn .25s}
.unit-notes.on{display:block}
.sc-note p{margin:0 0 8px;line-height:1.45}.sc-note b{color:var(--pp3)}.sc-note i{font-style:normal;font-weight:600;color:var(--pp3)}
.sc-note table{border-collapse:collapse;margin:4px 0 10px;width:100%;font-size:15px}.sc-note td{padding:5px 8px;border-bottom:1px solid var(--line)}.sc-note td:first-child{font-weight:600}
.sc-note .cul{background:var(--pp2);border-radius:12px;padding:8px 10px;font-size:14px}
.path{display:flex;flex-direction:column;align-items:center;gap:18px;padding:14px 0 8px}
.node{position:relative;width:72px;height:66px;border-radius:50%;padding:0;min-height:0;font-size:24px;font-weight:700;color:#fff;box-shadow:0 7px 0 var(--sh,#0003);transition:transform .12s,box-shadow .12s}
.node:active:not(:disabled){transform:var(--tx) translateY(5px)!important;box-shadow:0 2px 0 var(--sh,#0003)}
.node.lock{background:var(--line)!important;color:var(--soft);box-shadow:0 7px 0 light-dark(#0000001c,#00000055)!important}.node.done{background:linear-gradient(160deg,#f1c94a,#e0a826)!important;--sh:#b9821a}
.node.cur{outline:4px solid var(--pp);outline-offset:5px;animation:crsPulse 1.8s ease-in-out infinite}
@keyframes crsPulse{50%{outline-offset:9px;outline-color:color-mix(in srgb,var(--pp) 45%,transparent)}}
.node .st{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);font-size:12px;color:#e0a826;white-space:nowrap;letter-spacing:1px}
.node .go{position:absolute;top:50%;left:calc(100% + 14px);transform:translateY(-50%);background:var(--pp);color:#fff;font-size:13px;font-weight:600;border-radius:11px;padding:5px 11px;white-space:nowrap;animation:goBob 1.6s ease-in-out infinite}
.node .go::after{content:"";position:absolute;right:100%;top:50%;margin-top:-6px;border:6px solid transparent;border-right-color:var(--pp)}
.node.right .go{left:auto;right:calc(100% + 14px)}.node.right .go::after{right:auto;left:100%;border-right-color:transparent;border-left-color:var(--pp)}
@keyframes goBob{50%{transform:translate(4px,-50%)}}
.node.story{border-radius:20px;width:64px;height:60px;font-size:28px}
.crs-end{background:var(--panel);border-radius:18px;padding:16px;box-shadow:inset 0 0 0 2px var(--line);margin:18px 0;text-align:center}
.ls{position:absolute;inset:0;display:flex;flex-direction:column;padding:0 12px}
.ls-top{display:flex;align-items:center;gap:10px;padding:4px 0 10px}.ls-top>button{min-height:38px;width:38px;padding:0;border-radius:50%;flex:none}
.ls-bar{flex:1;height:14px;border-radius:9px;background:var(--line);overflow:hidden;position:relative}
.ls-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#f0a640,#d23a2c);border-radius:9px;transition:width .45s cubic-bezier(.3,1.4,.5,1)}
.ls-bar i::after{content:"";position:absolute;left:8px;right:8px;top:3px;height:4px;border-radius:3px;background:#ffffff55}
.ls-combo{font-weight:700;font-size:14px;color:var(--pp3);min-width:0;white-space:nowrap;transition:transform .2s}.ls-combo.pop{animation:lsPop .4s}
.ls-lives{font-size:14px;letter-spacing:2px;color:var(--pp)}
.ls-main{flex:1;overflow:auto;display:flex;flex-direction:column;gap:12px;padding-bottom:14px;animation:lsIn .3s ease-out}
@keyframes lsIn{from{opacity:0;transform:translateY(12px)}}
.ls-q{font-size:15px;color:var(--soft);margin:0;font-weight:600}.ls-q .rv{color:var(--pp3);font-weight:600}
.ls-card{background:var(--panel);border-radius:22px;padding:18px 16px;box-shadow:inset 0 0 0 2px var(--line);text-align:center}
.ls-pic{font-size:56px;line-height:1.1}.ls-big{font-size:34px;font-weight:600;line-height:1.18}.ls-big.mid{font-size:25px}.ls-big.letter{font-size:76px}
.ls-tr{color:var(--soft);font-size:15px;margin-top:2px}.ls-en{font-size:18px;margin-top:6px}
.ls-say{min-height:38px;padding:0 14px;font-size:14px;margin-top:10px;border-radius:19px;background:var(--pp2);color:var(--pp3);font-weight:600}
.ls-opts{display:grid;gap:9px}.ls-opts button{min-height:56px;text-align:left;padding:8px 15px;font-size:19px;border:2px solid var(--line);background:var(--panel);border-radius:16px;box-shadow:0 3px 0 var(--line);animation:lsIn .3s backwards;animation-delay:var(--d,0s)}
.ls-opts button:active{transform:translateY(2px);box-shadow:0 1px 0 var(--line)}
.ls-opts.two{grid-template-columns:1fr 1fr}.ls-opts button small{display:block;color:var(--soft);font-size:13px}
.ls-match{display:grid;grid-template-columns:1fr 1fr;gap:9px}.ls-match button{min-height:54px;font-size:17px;border:2px solid var(--line);background:var(--panel);border-radius:14px;padding:4px 8px;box-shadow:0 3px 0 var(--line);transition:opacity .25s,transform .25s}
.ls-match button.sel,.tiles button.sel{border-color:var(--pp);background:var(--pp2);color:var(--ink)}.ls-match button.gone{opacity:0;transform:scale(.85);pointer-events:none}
:where(.ls) .ok{border-color:var(--ok)!important;background:var(--okbg)!important;color:var(--ink)!important;animation:lsPop .35s}
:where(.ls) .bad{border-color:var(--badc)!important;background:var(--badbg)!important;color:var(--ink)!important;animation:lsShake .4s}
@keyframes lsPop{40%{transform:scale(1.06)}}@keyframes lsShake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.tiles{display:flex;flex-wrap:wrap;gap:8px;min-height:54px;align-content:flex-start;justify-content:center}
.tiles button{min-height:46px;font-size:18px;border:2px solid var(--line);background:var(--panel);padding:0 13px;border-radius:12px;box-shadow:0 3px 0 var(--line);animation:tileIn .2s}
@keyframes tileIn{from{transform:scale(.8);opacity:.3}}
.slot{border-bottom:2px dashed var(--line);padding-bottom:10px;min-height:64px;justify-content:flex-start}
.ls-gap{font-size:24px;font-weight:600;line-height:1.5}.ls-gap span{display:inline-block;min-width:70px;border-bottom:3px solid var(--pp);margin:0 4px}
.ls-in{font:inherit;font-size:20px;width:100%;box-sizing:border-box;padding:14px;border-radius:16px;border:2px solid var(--line);background:var(--panel);color:var(--ink);user-select:text;-webkit-user-select:text}
.ls-in:focus{outline:none;border-color:var(--pp)}
.ls-foot{padding:10px 0 12px;border-radius:22px 22px 0 0;margin:0 -12px;padding-left:12px;padding-right:12px;transition:background .2s}
.ls-foot.ok{background:var(--okbg)!important;animation:footUp .3s ease-out;border:0!important}.ls-foot.bad{background:var(--badbg)!important;animation:footUp .3s ease-out;border:0!important}
@keyframes footUp{from{transform:translateY(40px);opacity:.4}}
.ls-fb{padding:0 2px 10px;color:var(--ink)}.ls-fb b{display:block;font-size:18px;margin-bottom:2px}.ls-foot.ok .ls-fb b{color:var(--ok)}.ls-foot.bad .ls-fb b{color:var(--badc)}
.ls-fb .why{display:block;margin-top:6px;font-size:14.5px;line-height:1.4;background:light-dark(#ffffff88,#ffffff12);border-radius:10px;padding:7px 9px}.ls-fb mark{background:none;color:var(--badc);font-weight:700;text-decoration:underline}
.ls-fb .ans{font-size:17px}.ls-fb .ls-say{margin:6px 0 0;min-height:32px;font-size:13px}
.ls-go{background:var(--pp)!important;color:#fff!important;font-weight:700;width:100%;min-height:54px;border-radius:16px;font-size:17px;box-shadow:0 4px 0 #8f2116;letter-spacing:.02em}
.ls-foot.bad .ls-go{background:#a8620c!important;box-shadow:0 4px 0 #6f3f06}.ls-foot.ok .ls-go{background:var(--ok)!important;box-shadow:0 4px 0 #346826}
.ls-go:active{transform:translateY(3px);box-shadow:0 1px 0 #8f2116}.ls-go:disabled{opacity:.4;box-shadow:none}
.ls-ghost{background:none!important;color:var(--soft)!important;min-height:40px;font-size:14px;width:100%}
.ls-rule{text-align:left}.ls-rule h3{margin:0 0 8px;font-size:20px;color:var(--pp3)}
.ls-mic{width:96px;height:96px;border-radius:50%;margin:8px auto 0;display:grid;place-items:center;font-size:40px;background:var(--pp);color:#fff;box-shadow:0 6px 0 #8f2116}
.ls-mic.on{animation:micPulse 1s infinite}@keyframes micPulse{50%{box-shadow:0 0 0 14px color-mix(in srgb,var(--pp) 25%,transparent),0 6px 0 #8f2116}}
.ls-play{width:84px;height:84px;border-radius:24px;font-size:36px;background:var(--pp);color:#fff;box-shadow:0 6px 0 #8f2116;margin:4px auto}
.ls-play.slow{width:56px;height:56px;font-size:20px;border-radius:18px;background:var(--pp2);color:var(--pp3);box-shadow:0 4px 0 var(--line)}
.ls-story{display:flex;flex-direction:column;gap:10px}.ls-line{display:flex;gap:8px;align-items:flex-end;animation:lsIn .35s backwards}
.ls-line.r{flex-direction:row-reverse}.ls-line .av{width:34px;height:34px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:13px;font-weight:700;color:#fff}
.ls-line .bub{background:var(--panel);box-shadow:inset 0 0 0 2px var(--line);border-radius:16px;padding:9px 12px;max-width:78%;text-align:left;font-size:17px;cursor:pointer}
.ls-line.r .bub{background:var(--pp2);box-shadow:none}.ls-line .bub small{display:block;color:var(--soft);font-size:13.5px;margin-top:3px}.ls-line .bub small[hidden]{display:none}.ls-line .bub small b{color:var(--pp3)}
.ls-line .bub u{text-decoration:underline dotted var(--pp);text-underline-offset:3px}
.ls-done{text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;flex:1;position:relative}
.ls-done .big{font-size:72px;animation:lsPop .6s}.ls-stats{display:flex;gap:10px}
.ls-stats div{background:var(--panel);border-radius:16px;padding:10px 14px;box-shadow:inset 0 0 0 2px var(--line);min-width:72px}.ls-stats b{display:block;font-size:24px;color:var(--pp3)}
.ls-stars span{display:inline-block;font-size:36px;color:#e0a826;animation:starIn .45s backwards}.ls-stars span.off{opacity:.2}@keyframes starIn{from{transform:scale(0) rotate(-60deg)}}
.ls-conf{position:absolute;inset:0;pointer-events:none;z-index:5}
.sc-ov{position:absolute;inset:0;z-index:6;background:var(--bg);display:flex;flex-direction:column;padding:0 12px;animation:lsIn .25s}
.sc-ov .hd{display:flex;align-items:center;gap:10px;padding:6px 0 10px}.sc-ov .hd b{flex:1;font-size:20px}.sc-ov .bd{flex:1;overflow:auto;padding-bottom:20px}
.sc-set{display:flex;flex-direction:column;gap:16px}.sc-set h4{margin:0 0 6px;font-size:15px;color:var(--soft)}.sc-seg{display:flex;gap:6px}
.sc-seg button{flex:1;min-height:44px;border-radius:12px;font-size:14px;background:var(--panel);box-shadow:inset 0 0 0 2px var(--line)}.sc-seg button.on{box-shadow:inset 0 0 0 2px var(--pp);background:var(--pp2);color:var(--pp3);font-weight:700}
.sc-set p{margin:4px 0 0;font-size:13px;color:var(--soft)}
.sc-tabs{display:flex;gap:6px;margin-bottom:10px}.sc-tabs button{flex:1;min-height:40px;border-radius:12px;background:var(--panel);box-shadow:inset 0 0 0 2px var(--line);font-weight:600}.sc-tabs button.on{background:var(--pp);color:#fff;box-shadow:none}
.sc-w{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid var(--line);cursor:pointer}.sc-w .t{font-size:18px;font-weight:600}.sc-w .e{flex:1;color:var(--soft);font-size:14px;text-align:right}
.sc-w .dots{display:flex;gap:2px}.sc-w .dots i{width:6px;height:6px;border-radius:3px;background:var(--line)}.sc-w .dots i.on{background:var(--pp)}
.sc-h{margin:16px 0 4px;font-size:14px;color:var(--soft);text-transform:uppercase;letter-spacing:.05em}
@media (prefers-reduced-motion:reduce){.crs *,.ls *,.ls{animation:none!important;transition:none!important}}
</style>`);

/* ---------- reading the course data ---------- */
const DATA = window.SCHOOL_DATA || {};
const COURSES = {};
const tokNorm = s => s.toLowerCase().normalize("NFC").replace(/[.,!?¿¡;:"«»„“”()…–—]/g, " ").replace(/\s+/g, " ").trim();
const ELIDE = /^(l|j|n|c|d|qu|m|t|s)['’](.+)$/i;   // French elision: l'eau → l' + eau (aujourd'hui stays whole)
const words = (C, text, lower) => { const w = (lower ? tokNorm(text) : text.normalize("NFC").replace(/[.,!?¿¡;:"«»„“”()…–—]/g, " ").replace(/\s+/g, " ").trim()).split(" ").filter(Boolean);
  return C.elide ? w.flatMap(x => { const m = x.replace("’", "'").match(ELIDE); return m ? [m[1] + "'", m[2]] : [x]; }) : w; };
const keyOf = (C, t) => words(C, t, true).join(" ");
const splitItems = s => s.split("|").map(x => x.trim()).filter(Boolean).map(x => x.split("=").map(y => y.trim()));
function parseSentence(x) {   // "Target ~ alt | English ~ alt | why"  or the v0.5 form [[words], English, "Written."]
  if (Array.isArray(x)) { const e = x[1], p = (x[2].match(/[.!?]$/) || [""])[0]; return {w: x[0], en: /[.!?]$/.test(e) ? e : e[0].toUpperCase() + e.slice(1) + p, t: x[2], alts: [], enAlts: []}; }
  const [tg, en, why] = x.split("|").map(y => (y || "").trim()), ts = tg.split("~").map(y => y.trim()), es = en.split("~").map(y => y.trim());
  return {t: ts[0], alts: ts.slice(1), en: es[0], enAlts: es.slice(1), why: why || ""};
}
function tokenize(C, text, upto, extra) {   // greedy: the longest taught item (or name) that fits at each spot
  const ws = words(C, text, true), orig = words(C, text, false), out = [], bad = [];
  for (let i = 0; i < ws.length;) {
    let hit = null;
    for (let k = Math.min(5, ws.length - i); k >= 1 && !hit; k--) {
      const key = ws.slice(i, i + k).join(" "), it = C.byKey[key];
      if (it && (it.lesson <= upto || (extra && extra.has(it.t)))) hit = [it.t, k];
      else if (extra && extra.has("~" + key)) hit = [C.gloss[key].t, k];
    }
    if (!hit && C.names.has(ws[i])) hit = [orig[i], 1];
    if (!hit) { bad.push(orig[i]); hit = [orig[i], 1]; }
    out.push(hit[0]); i += hit[1];
  }
  return {w: out, bad};
}
for (const code in DATA) {
  const D = DATA[code], C = COURSES[code] = {code, name: D.name, flag: D.flag, voice: D.voice, cheer: D.cheer, units: D.units, lessons: [], items: {}, byKey: {}, gloss: {},
    names: new Set((D.names || []).map(n => n.toLowerCase())), fams: (D.fams || []).map(f => f.split("|").map(x => x.trim())), problems: [], tr: !!D.tr, elide: !!D.elide, alt: D.alt || (() => []), opt: new Set(D.opt || []), clit: new Set(D.clit || []), variants: D.variants || (() => []), phr: D.phr || []};
  C.units.forEach((u, ui) => {
    u.lessons.forEach((l, li) => {
      const key = `${ui}-${li}`, n = Array.isArray(l.n) ? l.n : splitItems(l.n);
      const L = {key, ui, li, unit: u, n: [], s: [], g: l.g || null, idx: C.lessons.length, letters: !!u.letters};
      n.forEach(([t, en, pic, tr]) => {
        if (C.items[t]) { C.problems.push(`duplicate item "${t}" (unit ${ui + 1})`); return; }
        const it = C.items[t] = {t, en, pic: pic || "", tr: tr || "", lesson: L.idx, letter: !!u.letters && /^\S \S$/.test(t)};
        if (!it.letter) C.byKey[keyOf(C, t)] = it; L.n.push(t);
      });
      C.lessons.push(L); L._s = l.s || [];
    });
  });
  for (const L of C.lessons) {   // sentences are read after all items exist, each only with what was taught up to it
    L.s = L._s.map(x => {
      const s = parseSentence(x);
      if (!s.w) { const r = tokenize(C, s.t, L.idx); s.w = r.w; if (r.bad.length) C.problems.push(`unit ${L.ui + 1} lesson ${L.li + 1}: "${s.t}" uses untaught ${r.bad.join(", ")}`); }
      for (const a of s.alts) { const r = tokenize(C, a, L.idx); if (r.bad.length) C.problems.push(`unit ${L.ui + 1}: alternative "${a}" uses untaught ${r.bad.join(", ")}`); }
      s.lesson = L.idx; return s;
    });
    delete L._s;
  }
  C.units.forEach((u, ui) => {   // stories: what the unit taught, plus a few glossed words
    if (!u.story) return;
    const st = u.story, last = Math.max(...C.lessons.filter(L => L.ui === ui).map(L => L.idx)), extra = new Set();
    st.gmap = {};
    if (st.gl) splitItems(st.gl).forEach(([t, en]) => { const k = keyOf(C, t); C.gloss[k] = st.gmap[k] = {t, en, gloss: true}; extra.add("~" + k); });
    st.lines = st.l.map(x => { const [sp, rest] = [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)], [t, en] = rest.split("|").map(y => y.trim()), r = tokenize(C, t, last, extra);
      if (r.bad.length) C.problems.push(`story of unit ${ui + 1}: "${t}" uses untaught ${r.bad.join(", ")}`);
      const gls = r.w.filter(w => { const k = keyOf(C, w), it = C.byKey[k]; return st.gmap[k] && !(it && it.lesson <= last); });
      return {who: sp.trim(), t, en, w: r.w, gls}; });
    st.qs = (st.q || []).map(x => { const [q, ...o] = x.split("|").map(y => y.trim()); return {q, right: o[0], opts: o}; });
    st.ui = ui; st.last = last;
  });
  if (C.problems.length) console.warn(`school ${code}:`, C.problems);
}

/* ---------- small helpers ---------- */
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\u0400-\u04ff0-9ßæøåœ' ]/g, " ").replace(/'/g, "").replace(/\s+/g, " ").trim();
const clean = s => s.toLowerCase().normalize("NFC").replace(/[.,!?¿¡;:"«»„“”()…–—]/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b) { const d = Array.from({length: a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
let voices = []; const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch (e) {} };
loadVoices(); try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
const hasVoice = C => voices.some(v => v.lang.toLowerCase().replace("_", "-").startsWith(C.voice.slice(0, 2)));
function speak(text, C, slow) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = C.voice; const v = voices.find(x => x.lang.replace("_", "-") === C.voice) || voices.find(x => x.lang.toLowerCase().startsWith(C.voice.slice(0, 2))); if (v) u.voice = v;
    u.rate = slow ? 0.6 : 0.88; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const set = () => { const S = SP.S; S.schoolSet = Object.assign({len: "m", speak: true, listen: true, hints: "auto", hap: true}, S.schoolSet || {}); return S.schoolSet; };
const buzz = p => { try { if (set().hap && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
function fmt(s) {   // notes text: **bold**, _target-language word_
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(“"'])_(.+?)_(?=$|[\s.,;:!?)”"'])/g, "$1<i>$2</i>");
}
function blocks(list) {
  return (Array.isArray(list) ? list : [list]).map(b => Array.isArray(b) ? `<table>${b.map(r => `<tr>${r.split("|").map(c => `<td>${fmt(c.trim())}</td>`).join("")}</tr>`).join("")}</table>`
    : typeof b === "object" && b.c ? `<p class="cul">${fmt(b.c)}</p>` : `<p>${fmt(b)}</p>`).join("");
}

function prog(code) {
  const S = SP.S; S.course = S.course || {};
  const P = S.course[code] = S.course[code] || {done: {}, str: {}, xp: 0, streak: {d: "", n: 0}};
  P.story = P.story || {}; P.days = P.days || {};
  S.lang = S.lang || {}; S.lang[code] = S.lang[code] || {skill: 1, st: {}, lessons: 0}; return P;
}
const curIdx = code => { const C = COURSES[code], P = prog(code); const i = C.lessons.findIndex(L => !P.done[L.key]); return i < 0 ? C.lessons.length : i; };
const known = (code, upto) => Object.values(COURSES[code].items).filter(it => it.lesson <= upto);
const showTr = (code, it) => { const C = COURSES[code], h = set().hints; if (!C.tr || !it.tr || it.letter || h === "off") return false; return h === "always" || C.lessons[it.lesson].ui <= 3; };
const dstr = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const today = () => dstr(Date.now());
const week = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dstr(d); };
/* spaced repetition: box 0–5, waiting time per box in days */
const WAIT = [0, 0.4, 1, 3, 7, 18];
const box = (P, it) => (P.str[it.t] || [0, 0])[0];
const dueIn = (P, it) => { const s = P.str[it.t]; if (!s) return -1; return s[1] + WAIT[Math.min(5, Math.round(s[0]))] * 864e5 - Date.now(); };
const learnt = code => { const C = COURSES[code], P = prog(code); return Object.values(C.items).filter(it => P.str[it.t] || P.done[C.lessons[it.lesson].key]); };
const dueList = code => { const P = prog(code); return learnt(code).filter(it => dueIn(P, it) <= 0).sort((a, b) => dueIn(P, a) - dueIn(P, b)); };

/* ---------- the path ---------- */
let curCode = "nl", openNotes = new Set();
function path(code) {
  curCode = code; const C = COURSES[code], P = prog(code), cur = curIdx(code), body = $("#g-body"), due = dueList(code).length;
  $("#g-score").textContent = P.xp;
  const doneN = C.lessons.filter(L => P.done[L.key]).length;
  let h = `<div class="crs"><div class="crs-head"><div class="crs-row"><svg viewBox="0 0 24 24"><use href="#${C.flag}"/></svg><b>${esc(C.name)}</b><span class="sp"></span>
      <span class="crs-pill" title="Streak">${SP.em("flame")} ${P.streak.n}</span><span class="crs-pill">${SP.em("star")} ${P.xp}</span><button class="crs-ic" id="crs-set" aria-label="Settings"><svg viewBox="0 0 24 24" style="width:24px;height:24px"><use href="#i-gear"/></svg></button></div>
    <div class="crs-prog" title="${doneN} of ${C.lessons.length} lessons"><i style="width:${doneN / C.lessons.length * 100}%"></i></div>
    <div class="crs-act"><button id="crs-book">${SP.em("book")} Notebook</button><button id="crs-rev" class="${due ? "due" : ""}" ${cur < 1 && !due ? "disabled" : ""}>${SP.em("again")} Review${due ? `<span class="n">${due > 20 ? "20+" : due}</span>` : ""}</button></div></div>`;
  const curUi = cur < C.lessons.length ? C.lessons[cur].ui : C.units.length;
  C.units.forEach((u, ui) => {
    const ls = C.lessons.filter(L => L.ui === ui), open = ls.some(L => L.idx <= cur), allDone = ls.every(L => P.done[L.key]);
    const notes = u.notes || (u.tip ? [u.tip] : null);
    h += `<div class="unit ${open ? "" : "lock"}" style="background:linear-gradient(135deg,${u.col},color-mix(in srgb,${u.col} 70%,#2a1640))"><small>Unit ${ui + 1}</small><b>${esc(u.title)}</b>${u.can ? `<span class="can">${esc(u.can)}</span>` : ""}
      <div class="ub">${notes ? `<button data-notes="${ui}">${openNotes.has(ui) ? "Hide notes" : "Notes"}</button>` : ""}${!open && ui > curUi ? `<button class="jump" data-jump="${ui}">Jump here</button>` : ""}</div></div>`;
    if (notes) h += `<div class="unit-notes sc-note ${openNotes.has(ui) ? "on" : ""}" id="un-${ui}">${blocks(notes)}${u.culture ? `<p class="cul">${fmt(u.culture)}</p>` : ""}</div>`;
    const SA = window.SPENCER_SCHOOLART, OFF = [0, 44, 66, 44, 0, -44, -66, -44], J = SA.L[code] || SA.L.nl, dn = ls.filter(L => P.done[L.key]).length + (allDone && P.story[ui] ? 1 : 0), n = ls.length + (u.story ? 1 : 0), rd = SA.road(code, ui, OFF, n, dn);
    h += `<div class="path" style="background:linear-gradient(light-dark(${J.sky[0]},#26313a),light-dark(${J.sky[1]},#2a3328) 90px,light-dark(${J.land},#2f3d2a) 200px);min-height:${rd.H}px">${rd.html}`;
    ls.forEach((L, k) => {
      const st = P.done[L.key], isCur = L.idx === cur, off = [0, 44, 66, 44, 0, -44, -66, -44][k % 8];
      h += `<button class="node ${st ? "done" : isCur ? "cur" : L.idx > cur ? "lock" : ""} ${off > 0 ? "right" : ""}" data-l="${L.idx}" style="background:${u.col};--sh:color-mix(in srgb,${u.col} 60%,#000);--tx:translateX(${off}px);transform:translateX(${off}px)" ${L.idx > cur ? "disabled" : ""} aria-label="Lesson ${k + 1}${st ? ", done" : ""}">
        ${st ? SP.em("star") : L.letters ? "Аб" : L.g ? "✎" : k + 1}${isCur ? `<span class="go">${cur === 0 ? "Start" : "Next"}</span>` : ""}${st ? `<span class="st">${SP.em("star").repeat(st)}</span>` : ""}</button>`;
    });
    if (u.story) { const sd = P.story[ui], off = [0, 44, 66, 44, 0, -44, -66, -44][ls.length % 8];
      h += `<button class="node story ${sd ? "done" : allDone ? "" : "lock"}" data-story="${ui}" style="--tx:translateX(${off}px);transform:translateX(${off}px)" ${allDone ? "" : "disabled"} aria-label="Story: ${esc(u.story.t)}">${SA.storyHouse(u.col, allDone)}</button>`; }
    h += `</div>`;
  });
  h += cur >= C.lessons.length ? `<div class="crs-end"><div style="font-size:40px">${SP.em("grad")}</div><b>You finished the whole path!</b><br>Review keeps it all fresh. The stories are there to reread any time.</div>` : "";
  body.innerHTML = h + `</div>`;
  body.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { SP.SND.pop(); buzz(8); lesson(code, C.lessons[+b.dataset.l]); });
  body.querySelectorAll("[data-story]").forEach(b => b.onclick = () => { SP.SND.pop(); story(code, +b.dataset.story); });
  body.querySelectorAll("[data-notes]").forEach(b => b.onclick = () => { const ui = +b.dataset.notes, el = $("#un-" + ui); el.classList.toggle("on"); const on = el.classList.contains("on");
    on ? openNotes.add(ui) : openNotes.delete(ui); b.textContent = on ? "Hide notes" : "Notes"; buzz(6); if (on) setTimeout(() => el.scrollIntoView({block: "nearest", behavior: "smooth"}), 30); });
  body.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => jumpAsk(code, +b.dataset.jump));
  $("#crs-rev").onclick = () => review(code);
  $("#crs-book").onclick = () => notebook(code);
  $("#crs-set").onclick = () => settings(code);
  const c = body.querySelector(".node.cur"); if (c) setTimeout(() => c.scrollIntoView({block: "center", behavior: "instant"}), 30);
}
function overlay(title, html, onClose) {
  const o = document.createElement("div"); o.className = "sc-ov";
  o.innerHTML = `<div class="hd"><b>${title}</b><button class="crs-ic" data-back aria-label="Close">✕</button></div><div class="bd">${html}</div>`;
  $("#g-body").appendChild(o); o.querySelector(".hd button").onclick = () => { o.remove(); if (onClose) onClose(); }; return o;
}
function settings(code) {
  const st = set(), C = COURSES[code];
  const seg = (k, opts) => `<div class="sc-seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(st[k]) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const o = overlay("Settings", `<div class="sc-set">
    <div><h4>Lesson length</h4>${seg("len", [["s", "Short"], ["m", "Normal"], ["l", "Long"]])}<p>Short ≈ 3 min, normal ≈ 6, long ≈ 10 with more typing and review.</p></div>
    <div><h4>Listening exercises</h4>${seg("listen", [[true, "On"], [false, "Off"]])}<p>${hasVoice(C) ? "Your phone has a " + esc(C.name) + " voice." : "Your phone has no " + esc(C.name) + " voice yet, so these are skipped. Add one in the phone's text-to-speech settings."}</p></div>
    <div><h4>Speaking exercises</h4>${seg("speak", [[true, "On"], [false, "Off"]])}<p>${SR ? "Say a sentence out loud; the phone checks it. You can always skip one." : "This browser can't listen, so these are skipped."}</p></div>
    ${C.tr ? `<div><h4>Latin letters under ${esc(C.name)}</h4>${seg("hints", [["auto", "First units"], ["always", "Always"], ["off", "Never"]])}</div>` : ""}
    <div><h4>Vibration</h4>${seg("hap", [[true, "On"], [false, "Off"]])}</div></div>`);
  o.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; st[k] = v === "true" ? true : v === "false" ? false : v; SP.save(); buzz(8);
    o.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.toggle("on", x === b)); });
}
function notebook(code, tab) {
  const C = COURSES[code], P = prog(code), cur = curIdx(code); tab = tab || "w";
  let html = `<div class="sc-tabs"><button data-t="w" class="${tab === "w" ? "on" : ""}">Words</button><button data-t="g" class="${tab === "g" ? "on" : ""}">Grammar</button></div>`;
  if (tab === "w") {
    const L = learnt(code);
    if (!L.length) html += `<p style="color:var(--soft)">Words you learn show up here, with how well you know them. Tap one to hear it.</p>`;
    C.units.forEach((u, ui) => { const its = L.filter(it => C.lessons[it.lesson].ui === ui); if (!its.length) return;
      html += `<div class="sc-h">${esc(u.title)}</div>` + its.map(it => `<div class="sc-w" data-say="${esc(it.t)}"><span class="t" lang="${code}">${esc(it.t)}</span>${it.tr ? `<small style="color:var(--soft)">${esc(it.tr)}</small>` : ""}<span class="e">${esc(it.en)}</span><span class="dots">${[1, 2, 3, 4, 5].map(k => `<i class="${box(P, it) >= k ? "on" : ""}"></i>`).join("")}</span></div>`).join(""); });
  } else {
    C.units.forEach((u, ui) => { const ls = C.lessons.filter(L => L.ui === ui); if (!ls.some(L => L.idx <= cur)) return; const notes = u.notes || (u.tip ? [u.tip] : []);
      html += `<div class="sc-h">Unit ${ui + 1} · ${esc(u.title)}</div><div class="sc-note">${blocks(notes)}${u.culture ? `<p class="cul">${fmt(u.culture)}</p>` : ""}</div>`; });
  }
  const o = overlay("Notebook", html);
  o.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { o.remove(); notebook(code, b.dataset.t); });
  o.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say, C));
}

/* ---------- building a lesson ---------- */
function pickOthers(code, it, n, upto, field) {   // distractors: forms of the same word first, then known items close by
  const C = COURSES[code], kn = known(code, upto), fam = C.fams.find(f => f.includes(it.t));
  const famIt = fam ? shuffle(fam.filter(t => t !== it.t && C.items[t] && C.items[t].lesson <= upto).map(t => C.items[t])) : [];
  const pool = kn.filter(x => x.t !== it.t && x.letter === it.letter && x[field] !== it[field] && !famIt.includes(x));
  const close = pool.filter(x => Math.abs(x.lesson - it.lesson) <= 3);
  return famIt.concat(shuffle(close.length >= n ? close : pool)).filter((x, i, a) => a.findIndex(y => y[field] === x[field]) === i && x[field] !== it[field]).slice(0, n);
}
const sentItems = (C, s) => s.w.map(t => C.items[t]).filter(Boolean);
const canListen = C => set().listen && hasVoice(C);
const canSpeak = () => set().speak && SR && !(set().mute > Date.now());
function sentenceSteps(code, L, s, i, len) {   // a sentence climbs: tiles → gap or meaning → typing it
  const C = COURSES[code], out = [{k: "build", s}];
  const fam = s.w.find(t => C.fams.some(f => f.includes(t) && f.filter(x => C.items[x] && C.items[x].lesson <= L.idx).length >= 2));
  if (fam) out.push({k: "gap", s, at: s.w.indexOf(fam)}); else out.push({k: i % 2 ? "translate" : (s.w.length >= 3 ? "gap" : "translate"), s});
  if (len !== "s" && i === 0 && s.w.length >= 2) out.push({k: "write", s});
  if (len === "l") { if (canListen(C)) out.push({k: "dictate", s}); if (canSpeak()) out.push({k: "speak", s}); }
  else if (len === "m" && i === 1 && canSpeak()) out.push({k: "speak", s});
  return out;
}
function buildSteps(code, L) {
  const C = COURSES[code], P = prog(code), len = set().len, steps = [], newIt = L.n.map(t => C.items[t]).filter(Boolean);
  if (L.g) steps.push({k: "rule", L});
  for (const it of newIt) {
    steps.push({k: "intro", it});
    if (box(P, it) >= 2 && !it.letter) continue;   // a replayed lesson: no need to recognise it again
    if (it.letter || pickOthers(code, it, 3, L.idx, "en").length >= 3) steps.push({k: it.letter ? "sound" : "meaning", it});
  }
  const kn = known(code, L.idx);
  if (kn.length >= 4 && newIt.length) steps.push({k: "match", items: shuffle(newIt.concat(shuffle(kn.filter(x => !L.n.includes(x.t) && x.letter === newIt[0].letter)).slice(0, Math.max(0, 4 - newIt.length)))).slice(0, 5)});
  const words = shuffle(newIt.slice());
  words.forEach((it, j) => {
    if (it.letter) { if (pickOthers(code, it, 3, L.idx, "en").length >= 3) steps.push({k: "sound", it}); return; }
    const strong = box(P, it) >= 3;
    if (strong || (len === "l" && j % 2 === 0)) steps.push({k: "type", it});
    else if (canListen(C) && j === 1 && pickOthers(code, it, 3, L.idx, "t").length >= 3) steps.push({k: "listen", it});
    else if (pickOthers(code, it, 3, L.idx, "t").length >= 3) steps.push({k: "word", it});
  });
  if (L.letters) for (const it of newIt.filter(x => !x.letter)) { steps.push({k: "read", it}); if (pickOthers(code, it, 3, L.idx, "en").length >= 3) steps.push({k: "meaning", it}); }
  L.s.forEach((s, i) => steps.push(...sentenceSteps(code, L, s, i, len)));
  if (len !== "s" && newIt.some(x => !x.letter) && !L.letters) { const it = pick(newIt.filter(x => !x.letter)); if (!steps.some(x => x.k === "type" && x.it === it)) steps.push({k: "type", it}); }
  const nOld = {s: 1, m: 2, l: 4}[len];
  const old = kn.filter(x => !L.n.includes(x.t) && P.str[x.t]).sort((a, b) => dueIn(P, a) - dueIn(P, b)).slice(0, nOld);
  for (const it of old) steps.push({k: it.letter ? "sound" : box(P, it) >= 3 ? "type" : pick(["meaning", "word"]), it, review: true});
  if (len === "s") return trim(steps, 11);
  return steps;
}
function trim(steps, max) {   // short lessons: keep every intro and rule, at least one practice per new word and per sentence
  const asked = () => steps.filter(x => x.k !== "intro" && x.k !== "rule").length;
  const drop = ["speak", "dictate", "write", "translate", "listen", "word", "meaning"];
  for (const k of drop) for (let j = steps.length - 1; j >= 0 && asked() > max; j--) {
    const x = steps[j]; if (x.k !== k) continue;
    const same = steps.filter(y => y !== x && ((y.it && y.it === x.it) || (y.s && y.s === x.s)) && y.k !== "intro");
    if (same.length || x.review) steps.splice(j, 1);
  }
  return steps;
}
function review(code) {
  const C = COURSES[code], P = prog(code), len = set().len, n = {s: 6, m: 10, l: 14}[len];
  let its = dueList(code).filter(it => !it.letter || true);
  const fresh = its.length;
  if (its.length < n) its = its.concat(learnt(code).filter(it => !its.includes(it)).sort((a, b) => box(P, a) - box(P, b) || dueIn(P, a) - dueIn(P, b))).slice(0, n);
  its = its.slice(0, n); if (!its.length) return SP.toast("Do a lesson first, then there is something to review.");
  const upto = Math.max(...its.map(it => it.lesson));
  const steps = [];
  const plain = its.filter(it => !it.letter);
  if (plain.length >= 4) steps.push({k: "match", items: shuffle(plain.slice()).slice(0, 5), review: true});
  its.forEach((it, i) => {
    const b = box(P, it);
    steps.push({k: it.letter ? "sound" : b >= 3 ? "type" : b >= 2 && canListen(C) && i % 3 === 0 ? "listen" : i % 2 ? "word" : "meaning", it, review: true});
  });
  const dueSet = new Set(its.map(it => it.t));
  const sents = shuffle(C.lessons.filter(L => L.idx <= upto && P.done[L.key]).flatMap(L => L.s)).sort((a, b) => b.w.filter(t => dueSet.has(t)).length - a.w.filter(t => dueSet.has(t)).length).slice(0, {s: 2, m: 3, l: 5}[len]);
  sents.forEach((s, i) => steps.push({k: ["build", "write", "translate", canListen(C) ? "dictate" : "build", "gap"][i % 5], s, review: true}));
  run(code, {key: "review", idx: Math.max(upto, curIdx(code) - 1), n: [], s: [], practice: true, fresh}, steps);
}
function lesson(code, L) { run(code, L, buildSteps(code, L)); }

/* ---------- the jump test ---------- */
function jumpAsk(code, ui) {
  const C = COURSES[code], cur = curIdx(code), fromUi = C.lessons[cur].ui, t = jumpSteps(code, ui);
  const o = overlay("Jump ahead?", `<div class="ls-card" style="text-align:left"><div style="font-size:44px;text-align:center">${SP.hogI}${SP.em("bolt")}</div>
    <p>Already know this? Take one test with the hardest bits of <b>${ui - fromUi === 1 ? `unit ${fromUi + 1}` : `units ${fromUi + 1}–${ui}`}</b> (${esc(C.units.slice(fromUi, ui).map(u => u.title).join(", "))}).</p>
    <p>${t.steps.length} questions, mostly typing and building sentences. Up to ${t.lives - 1} mistake${t.lives - 1 === 1 ? "" : "s"} is fine. Pass and you start at <b>unit ${ui + 1}: ${esc(C.units[ui].title)}</b>; the skipped lessons count as done and their words go into your reviews.</p>
    <p style="color:var(--soft);font-size:14px">Don't pass? Nothing is lost; you'll see what tripped you up.</p></div>
    <button class="ls-go" id="jt-go" style="margin-top:14px">Start the test</button><button class="ls-ghost" id="jt-no" data-back>Not now</button>`);
  $("#jt-go").onclick = () => { o.remove(); run(code, {key: "jump", idx: C.lessons.filter(L => L.ui < ui).slice(-1)[0].idx, n: [], s: [], test: true, toUi: ui, lives: t.lives}, t.steps); };
  $("#jt-no").onclick = () => o.remove();
}
function jumpSteps(code, ui) {   // the advanced end of every skipped unit, condensed to one lesson
  const C = COURSES[code], cur = curIdx(code), fromUi = C.lessons[cur].ui, units = [];
  for (let u = fromUi; u < ui; u++) units.push(C.lessons.filter(L => L.ui === u));
  const want = {s: 10, m: 14, l: 18}[set().len], perUnit = Math.max(2, Math.ceil(want / units.length)), steps = [];
  units.forEach((ls, k) => {
    const tail = ls.slice(-2), sents = shuffle(tail.flatMap(L => L.s).filter(s => s.w.length >= 2)), its = shuffle(tail.flatMap(L => L.n).map(t => C.items[t]).filter(it => it && !it.letter));
    const mine = [];
    sents.slice(0, Math.ceil(perUnit * 0.7)).forEach((s, i) => mine.push({k: ["write", "build", "gap", "write", canListen(C) ? "dictate" : "translate"][i % 5], s, test: true}));
    if (ls[0].letters) its.length = 0, ls.flatMap(L => L.n).map(t => C.items[t]).filter(it => it && !it.letter).slice(-4).forEach(it => mine.push({k: "type", it, test: true}));
    its.slice(0, perUnit - mine.length).forEach(it => mine.push({k: "type", it, test: true}));
    if (ls[0].letters) shuffle(ls.flatMap(L => L.n).map(t => C.items[t]).filter(it => it && it.letter)).slice(0, 3).forEach(it => mine.push({k: "sound", it, test: true}));
    steps.push(...mine.slice(0, perUnit + (ls[0].letters ? 3 : 0)));
  });
  const cut = steps.length > want ? shuffle(steps).slice(0, want) : shuffle(steps);
  return {steps: cut, lives: Math.max(3, Math.round(cut.length * 0.18) + 1)};
}

/* ---------- stories ---------- */
function story(code, ui) {
  const C = COURSES[code], st = C.units[ui].story, P = prog(code), body = $("#g-body"), cols = ["#7a4fc9", "#2f8a8f", "#d0703a", "#c2457a"];
  const who = Object.keys(st.who || {}), first = st.lines[0] && st.lines[0].who;
  let shown = 0;
  const line = (l, k) => { const right = l.who !== first, ci = Math.max(0, who.indexOf(l.who)) % cols.length, nm = (st.who && st.who[l.who]) || l.who;
    const gl = l.gls.map(t => `<b>${esc(t)}</b> = ${esc(st.gmap[keyOf(C, t)].en)}`);
    return `<div class="ls-line ${right ? "r" : ""}" style="animation-delay:${k ? 0 : 0}s"><span class="av" style="background:${cols[ci]}">${esc(nm.slice(0, 2))}</span><div class="bub" data-k="${k}" lang="${code}">${esc(l.t)}<small hidden>${esc(l.en)}${gl.length ? `<br>${gl.join(" · ")}` : ""}</small></div></div>`; };
  function draw() {
    body.innerHTML = `<div class="ls"><div class="ls-top"><button id="ls-x" data-back aria-label="Close">✕</button><div class="ls-bar"><i style="width:${shown / st.lines.length * 60}%"></i></div></div>
      <div class="ls-main"><p class="ls-q">${SP.em("book")} ${esc(st.t)} <span style="font-weight:400">· tap a line for its meaning</span></p><div class="ls-story" id="sty">${st.lines.slice(0, shown + 1).map(line).join("")}</div></div>
      <div class="ls-foot"><button class="ls-go" id="ls-go">${shown + 1 < st.lines.length ? "Next line" : "Questions"}</button></div></div>`;
    $("#ls-x").onclick = () => path(code);
    body.querySelectorAll(".bub").forEach(b => b.onclick = () => { const s = b.querySelector("small"); s.hidden = !s.hidden; speak(st.lines[+b.dataset.k].t, C); buzz(6); });
    const last = st.lines[shown]; if (SP.S.sound && hasVoice(C)) speak(last.t, C);
    const m = body.querySelector(".ls-main"); m.scrollTop = m.scrollHeight;
    $("#ls-go").onclick = () => { if (shown + 1 < st.lines.length) { shown++; SP.tone(660, 880, .05, "sine", .05); draw(); } else questions(); };
  }
  function questions() {
    const steps = st.qs.map(q => ({k: "quiz", q}));
    const longLine = st.lines.filter(l => l.w.length >= 3 && !l.gls.length && l.w.every(t => (C.items[t] && C.items[t].lesson <= st.last) || C.names.has(t.toLowerCase())));
    if (longLine.length) { const l = pick(longLine); steps.push({k: "build", s: {w: l.w, en: l.en, t: l.t, alts: [], enAlts: []}}); }
    run(code, {key: "story", idx: st.last, n: [], s: [], story: ui, practice: true}, steps);
  }
  draw();
}

/* ---------- running a lesson ---------- */
function run(code, L, steps) {
  const C = COURSES[code], P = prog(code), body = $("#g-body"), upto = L.idx;
  let i = 0, mistakes = 0, firstTry = 0, combo = 0, best = 0, lives = L.lives || 0, failed = false;
  const retried = new Set(), bumped = new Set(), t0 = Date.now(), missed = [];
  const asked = () => steps.filter(x => x.k !== "intro" && x.k !== "rule").length;
  const sayBtn = (text, label) => hasVoice(C) ? `<button class="ls-say" data-say="${esc(text)}">${SP.em("hear")} ${label || "Hear it"}</button>` : "";
  const trOf = it => showTr(code, it) ? `<div class="ls-tr">${esc(it.tr)}</div>` : "";
  const textOf = s => s.t || s.w.join(" ");
  function frame(inner, canCheck, q) {
    const total = steps.length;
    body.innerHTML = `<div class="ls"><div class="ls-top"><button id="ls-x" data-back aria-label="Stop">✕</button><div class="ls-bar"><i style="width:${Math.max(3, i / total * 100)}%"></i></div>
      ${L.test ? `<span class="ls-lives" title="Mistakes left">${"●".repeat(Math.max(0, lives - 1))}<span style="opacity:.25">${"●".repeat(Math.max(0, (L.lives || 0) - Math.max(1, lives)))}</span></span>` : `<span class="ls-combo" id="ls-combo">${combo >= 3 ? `${SP.em("flame")}${combo}` : ""}</span>`}</div>
      <div class="ls-main">${q ? `<p class="ls-q">${q}</p>` : ""}${inner}<div class="ls-tea" id="ls-tea">${steps[i] ? window.SPENCER_SCHOOLART.forStep(steps[i]) : ""}</div></div>
      <div class="ls-foot" id="ls-foot"><div id="ls-fb"></div><button class="ls-go" id="ls-go" ${canCheck ? "disabled" : ""}>${canCheck ? "Check" : "Continue"}</button></div></div>`;
    $("#ls-x").onclick = () => { if (confirmX()) path(code); };
    wireSay(body);
  }
  const wireSay = el => el.querySelectorAll("[data-say]").forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say, C, b.dataset.slow); });
  let sure = 0; const confirmX = () => { if (Date.now() - sure < 2500) return true; sure = Date.now(); SP.toast(L.test ? "Tap ✕ again to stop the test." : "Tap ✕ again to stop. Your progress in this lesson is lost."); return false; };
  function mark(it, ok) {
    if (!it || it.gloss) return; const s = P.str[it.t] = P.str[it.t] || [0, 0], k = it.t + (ok ? "+" : "-");
    if (!bumped.has(k)) { bumped.add(k); s[0] = ok ? Math.min(5, s[0] + 1) : Math.max(0, s[0] - 1); }
    s[1] = Date.now();
  }
  function feedback(ok, correct, st, its, extra) {
    (its || (st.it ? [st.it] : [])).forEach(x => mark(x, ok));
    const foot = $("#ls-foot");
    if (ok) { if (!retried.has(st)) firstTry++; combo++; best = Math.max(best, combo); SP.SND.pop(); buzz(12);
      if (combo === 5 || combo === 10 || combo === 15) { SP.tone(660, 990, .08, "sine", .07); SP.tone(990, 1320, .1, "sine", .06, .09); buzz([10, 40, 10]); } }
    else { mistakes++; combo = 0; SP.SND.no(); buzz([30, 50, 30]); missed.push(correct);
      if (L.test) { lives--; if (lives <= 0) failed = true; }
      else if (!retried.has(st)) { retried.add(st); steps.push(st); } }
    const cb = $("#ls-combo"); if (cb) { cb.innerHTML = combo >= 3 ? `${SP.em("flame")}${combo}` : ""; if (ok && combo >= 3) { cb.classList.remove("pop"); void cb.offsetWidth; cb.classList.add("pop"); } }
    foot.classList.add(ok ? "ok" : "bad"); const tea = $("#ls-tea"); if (tea) tea.innerHTML = window.SPENCER_SCHOOLART.react(ok, combo);
    const head = ok ? (extra && extra.note ? "Almost!" : pick(C.cheer)) : L.test ? "Not this time" : "Not quite";
    const why = !ok && st.s && st.s.why ? st.s.why : "";
    $("#ls-fb").innerHTML = `<div class="ls-fb"><b ${ok ? `lang="${code}"` : ""}>${esc(head)}</b>${!ok || (extra && extra.note) ? `<span class="ans">${extra && extra.html ? extra.html : `<span lang="${code}">${esc(correct)}</span>`}</span>` : ""}
      ${extra && extra.note ? `<span class="why">${esc(extra.note)}</span>` : ""}${extra && extra.hint ? `<span class="why">${esc(extra.hint)}</span>` : ""}${why ? `<span class="why">${SP.em("bulb")} ${fmt(why)}</span>` : ""}
      ${!ok && !L.test ? `<small style="display:block;margin-top:4px;color:var(--soft)">It comes back before the end.</small>` : ""}${extra && extra.say && hasVoice(C) ? sayBtn(extra.say, "Hear the right one") : ""}</div>`;
    wireSay(foot);
    body.querySelectorAll(".ls-opts button,.tiles button,.ls-in,.ls-match button").forEach(x => x.disabled = true);
    const go = $("#ls-go"); go.disabled = false; go.textContent = failed ? "See result" : "Continue"; go.onclick = () => { i++; next(); };
    go.focus({preventScroll: true});
  }
  function opts(list, correct, show, two) {
    return `<div class="ls-opts ${two ? "two" : ""}">${list.map((x, k) => `<button data-v="${x === correct ? "1" : "0"}" style="--d:${k * 0.05}s">${show(x)}</button>`).join("")}</div>`;
  }
  function wireOpts(st, correctText, its, extra) {
    body.querySelectorAll(".ls-opts button").forEach(b => b.onclick = () => {
      body.querySelectorAll(".ls-opts button").forEach(x => { if (x.dataset.v === "1") x.classList.add("ok"); });
      const ok = b.dataset.v === "1"; if (!ok) b.classList.add("bad"); feedback(ok, correctText, st, its, extra);
    });
  }
  function checkText(ans, targets, flex) {   // exact, then accents, then a small typo; returns {ok, note}
    const a = clean(ans); if (!a) return null;
    for (const t of targets) if (a === clean(t)) return {ok: true};
    for (const t of targets) if (norm(a) === norm(t)) return {ok: true, note: "Watch the accents and special letters: " + t};
    for (const t of targets) {   // a typo is forgiven only inside a longer word (so 'suis' never passes for 'sais')
      const x = norm(a).split(" "), y = norm(t).split(" "); if (x.length !== y.length) continue;
      let typos = 0, okw = true; x.forEach((w, k) => { if (w === y[k]) return; if (y[k].length >= 5 && lev(w, y[k]) <= 1) typos++; else okw = false; });
      if (okw && typos && typos <= 2) return {ok: true, note: "Small typo. It's spelled: " + t}; }
    if (flex) for (const t of expand(targets)) if (flexMatch(a, clean(t))) return {ok: true, note: "Also correct! The lesson's version: " + targets[0]};
    return {ok: false};
  }
  function expand(targets) {   // other correct ways to say it: the course's phrase swaps and word-order variants
    const out = new Set(targets.map(clean));
    for (const t of targets) { for (const v of C.variants(t)) out.add(clean(v));
      for (const [from, to] of C.phr) for (const x of [...out]) { const r = (" " + x + " ").replace(" " + from + " ", " " + to + " ").trim(); if (r !== x) out.add(r); } }
    return [...out];
  }
  function flexMatch(ans, target) {   // word by word: each word may be a course-approved alternative; optional words (Spanish yo / tú…) may be left out or added
    const a = ans.split(" ").filter(Boolean), t = target.split(" ").filter(Boolean), memo = new Map();
    const same = (x, j) => { const y = t[j]; if (norm(x) === norm(y)) return true; if (C.alt(t.map(norm), j).includes(norm(x))) return true; return norm(y).length > 5 && lev(norm(x), norm(y)) <= 1; };
    const drop = (arr, k) => C.opt.has(arr[k]) && !(k === 0 && C.clit.has(arr[k + 1]));
    const go = (i, j) => { const key = i * 1000 + j; if (memo.has(key)) return memo.get(key); let r = false;
      if (i === a.length && j === t.length) r = true;
      else r = (i < a.length && j < t.length && same(a[i], j) && go(i + 1, j + 1)) || (j < t.length && drop(t, j) && go(i, j + 1)) || (i < a.length && drop(a, i) && go(i + 1, j));
      memo.set(key, r); return r; };
    return go(0, 0);
  }
  function diffHtml(ans, target) {   // the right answer, with the words she missed marked
    const got = new Set(norm(ans).split(" "));
    return `<span lang="${code}">${target.split(" ").map(w => got.has(norm(w)) ? esc(w) : `<mark>${esc(w)}</mark>`).join(" ")}</span>`;
  }
  const latinOf = s => s.w.map(t => C.items[t] ? C.items[t].tr || t : t).join(" ");
  const sentTargets = s => [textOf(s)].concat(s.alts || []).concat(C.tr && s.w.every(t => !C.items[t] || C.items[t].tr) ? [latinOf(s)] : []);
  function orderHint(gotWords, s) { const a = gotWords.map(norm).sort().join("|"), b = s.w.map(norm).sort().join("|"); return a === b ? "All the right words; only the order is off." : ""; }
  function inputStep(st, inner, q, targets, correct, its, say, flex = true) {
    frame(`${inner}<input class="ls-in" id="ls-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="${code}" placeholder="Type in ${esc(C.name)}${C.tr ? " (or Latin letters)" : ""}">`, true, q);
    const inp = $("#ls-in"), go = $("#ls-go"); inp.oninput = () => { go.disabled = !inp.value.trim(); }; setTimeout(() => inp.focus(), 60);
    const check = () => { const r = checkText(inp.value, targets, flex); if (!r) return; inp.classList.add(r.ok ? "ok" : "bad");
      const ex = r.ok ? {note: r.note} : {html: diffHtml(inp.value, correct), hint: st.s ? orderHint(inp.value.split(/\s+/), st.s) : "", say};
      if (r.ok) ex.say = say; feedback(r.ok, correct, st, its, ex); };
    go.onclick = check; inp.onkeydown = e => { if (e.key === "Enter" && !go.disabled && go.textContent === "Check") check(); };
  }
  function next() {
    if (failed) return finish();
    if (i >= steps.length) return finish();
    const st = steps[i]; window.SPENCER_COURSE.now = {st, i, steps};
    const rv = st.review ? ` <span class="rv">· review</span>` : "";
    if (st.k === "rule") {
      frame(`<div class="ls-card ls-rule sc-note"><h3>✎ How it works</h3>${blocks(st.L.g)}</div>`, false, "A new rule");
      $("#ls-go").textContent = "Got it"; $("#ls-go").onclick = () => { i++; next(); }; return;
    }
    if (st.k === "intro") {
      const it = st.it;
      frame(`<div class="ls-card"><div class="ls-pic">${SP.wordPic(it.pic)}</div><div class="ls-big ${it.letter ? "letter" : it.t.length > 14 ? "mid" : ""}" lang="${code}">${esc(it.t)}</div>${C.tr && it.tr ? `<div class="ls-tr">${esc(it.tr)}</div>` : ""}<div class="ls-en">${esc(it.en)}</div>${sayBtn(it.t)}</div>`,
        false, it.letter ? "A new letter" : "A new word");
      if (hasVoice(C) && SP.S.sound) speak(it.t, C);
      $("#ls-go").onclick = () => { i++; next(); }; return;
    }
    if (st.k === "read") {   // the alphabet: how do you read this word? (wrong readings swap in letters she knows)
      const it = st.it, lettersKnown = known(code, upto).filter(x => x.letter), fake = new Set();
      for (let g = 0; g < 60 && fake.size < 3; g++) { const chars = [...it.t]; const j = Math.floor(Math.random() * chars.length), o = lettersKnown[Math.floor(Math.random() * lettersKnown.length)];
        const tr = chars.map((ch, k) => { const L2 = lettersKnown.find(x => x.t.endsWith(k === j ? o.t.slice(-1) : ch)); return L2 ? L2.tr : ch; }).join("").replace("'", ""); if (tr !== it.tr) fake.add(tr); }
      const list = shuffle([it.tr, ...fake]);
      frame(`<div class="ls-card"><div class="ls-big" lang="${code}">${esc(it.t)}</div><div class="ls-en">${SP.wordPic(it.pic)} ${esc(it.en)}</div></div>` + opts(list, it.tr, esc), true, "Read it: how does it sound?");
      wireOpts(st, it.tr, null, {say: it.t}); return;
    }
    if (st.k === "meaning") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "en")]);
      frame(`<div class="ls-card"><div class="ls-big ${it.letter ? "letter" : it.t.length > 14 ? "mid" : ""}" lang="${code}">${esc(it.t)}</div>${trOf(it)}${sayBtn(it.t)}</div>` + opts(list, it, x => esc(x.en)), true, "What does it mean?" + rv);
      wireOpts(st, it.en); return;
    }
    if (st.k === "sound") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "en")]);
      frame(`<div class="ls-card"><div class="ls-big letter" lang="${code}">${esc(it.t)}</div></div>` + opts(list, it, x => esc(x.en)), true, "How does this letter sound?" + rv);
      wireOpts(st, it.en); return;
    }
    if (st.k === "word") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "t")]);
      frame(`<div class="ls-card"><div class="ls-pic">${SP.wordPic(it.pic)}</div><div class="ls-big mid">${esc(it.en)}</div></div>` +
        opts(list, it, x => `<span lang="${code}">${esc(x.t)}</span>${showTr(code, x) ? `<small>${esc(x.tr)}</small>` : ""}`), true, `How do you say this in ${esc(C.name)}?` + rv);
      wireOpts(st, it.t, null, {say: it.t}); return;
    }
    if (st.k === "listen") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "t")]);
      frame(`<div class="ls-card"><button class="ls-play" data-say="${esc(it.t)}" aria-label="Play">${SP.em("hear")}</button> <button class="ls-play slow" data-say="${esc(it.t)}" data-slow="1" aria-label="Play slowly">${SP.em("slow")}</button></div>` +
        opts(list, it, x => `<span lang="${code}">${esc(x.t)}</span>`, true), true, "What do you hear?" + rv);
      setTimeout(() => speak(it.t, C), 250); wireOpts(st, `${it.t} = ${it.en}`); return;
    }
    if (st.k === "type") {
      const it = st.it;
      inputStep(st, `<div class="ls-card"><div class="ls-pic">${SP.wordPic(it.pic)}</div><div class="ls-big mid">${esc(it.en)}</div></div>`, `Type it in ${esc(C.name)}` + rv,
        [it.t].concat(it.tr && C.tr ? [it.tr] : []), it.t + (it.tr && C.tr ? ` (${it.tr})` : ""), [it], it.t); return;
    }
    if (st.k === "write") {
      const s = st.s;
      inputStep(st, `<div class="ls-card"><div class="ls-big mid">${esc(s.en)}</div></div>`, `Write it in ${esc(C.name)}` + rv, sentTargets(s), textOf(s), sentItems(C, s), textOf(s)); return;
    }
    if (st.k === "dictate") {
      const s = st.s;
      inputStep(st, `<div class="ls-card"><button class="ls-play" data-say="${esc(textOf(s))}" aria-label="Play">${SP.em("hear")}</button> <button class="ls-play slow" data-say="${esc(textOf(s))}" data-slow="1" aria-label="Play slowly">${SP.em("slow")}</button></div>`,
        "Type what you hear" + rv, sentTargets(s), textOf(s), sentItems(C, s), textOf(s), false);
      setTimeout(() => speak(textOf(s), C), 300); return;
    }
    if (st.k === "speak") {
      const s = st.s; let tries = 0;
      frame(`<div class="ls-card"><div class="ls-big mid" lang="${code}">${esc(textOf(s))}</div><div class="ls-en">${esc(s.en)}</div>${sayBtn(textOf(s), "Hear it first")}
        <button class="ls-mic" id="ls-mic" aria-label="Tap and speak">${SP.em("mic")}</button><p class="ls-q" id="ls-heard" style="margin-top:10px">Tap the mic and say it.</p></div>
        <button class="ls-ghost" id="ls-skip">Can't talk now (skips speaking for an hour)</button>`, false, "Say it out loud");
      const go = $("#ls-go"); go.style.display = "none";
      $("#ls-skip").onclick = () => { set().mute = Date.now() + 3600e3; SP.save(); steps.splice(i, 1); steps.forEach((x, j) => { if (j >= i && x.k === "speak") x.k = "build"; }); next(); };
      $("#ls-mic").onclick = () => {
        const mic = $("#ls-mic"), heard = $("#ls-heard");
        try { speechSynthesis.cancel(); const r = new SR(); r.lang = C.voice; r.interimResults = false; r.maxAlternatives = 4; mic.classList.add("on"); heard.textContent = "Listening…";
          r.onresult = e => { mic.classList.remove("on"); const alts = [...e.results[0]].map(a => a.transcript), want = norm(textOf(s));
            const good = alts.some(a => { const n = norm(a); return n === want || lev(n, want) <= Math.max(1, Math.round(want.length * 0.22)); });
            tries++; go.style.display = "";
            if (good) { heard.textContent = `Heard: “${alts[0]}”`; feedback(true, textOf(s), st, sentItems(C, s)); return; }
            heard.innerHTML = `Heard: “${esc(alts[0] || "…")}”. Try again${tries >= 2 ? ", or" : ""}`;
            go.style.display = "none";
            if (tries >= 2 && !$("#ls-self")) { const b = document.createElement("button"); b.id = "ls-self"; b.className = "ls-ghost"; b.textContent = "I said it right, the phone misheard"; b.onclick = () => { go.style.display = ""; feedback(true, textOf(s), st, []); }; heard.after(b); } };
          r.onerror = e => { mic.classList.remove("on"); if (e.error === "not-allowed" || e.error === "service-not-allowed") { set().speak = false; SP.save(); SP.toast("No microphone access: speaking exercises are off (Settings)."); steps.splice(i, 1); next(); } else heard.textContent = "Didn't catch that. Tap and try again."; };
          r.onend = () => mic.classList.remove("on"); r.start(); buzz(10);
        } catch (e) { steps.splice(i, 1); next(); }
      };
      return;
    }
    if (st.k === "match") {
      const its = st.items, L1 = shuffle(its.slice()), L2 = shuffle(its.slice());
      frame(`<div class="ls-match">${L1.map((x, k) => `<button data-a="${esc(x.t)}" lang="${code}">${esc(x.t)}</button><button data-b="${esc(L2[k].t)}">${esc(L2[k].en)}</button>`).join("")}</div>`, false, "Tap the pairs" + rv);
      const go = $("#ls-go"); go.disabled = true; let a = null, b = null, left = its.length, miss = false;
      const tryPair = () => { if (!a || !b) return;
        if (a.dataset.a === b.dataset.b) { a.classList.add("gone"); b.classList.add("gone"); SP.tone(880 + (its.length - left) * 90, 1320, .06, "sine", .06); buzz(8); mark(C.items[a.dataset.a], true); left--;
          if (hasVoice(C) && SP.S.sound) speak(a.dataset.a, C);
          if (!left) { if (!miss) { firstTry++; combo++; } go.disabled = false; go.textContent = "Continue"; $("#ls-foot").classList.add("ok"); { const tea = $("#ls-tea"); if (tea) tea.innerHTML = window.SPENCER_SCHOOLART.react(true, combo); } $("#ls-fb").innerHTML = `<div class="ls-fb"><b>${esc(pick(C.cheer))}</b></div>`; } }
        else { a.classList.add("bad"); b.classList.add("bad"); miss = true; mistakes++; combo = 0; SP.SND.no(); buzz([25, 40, 25]); const x = a, y = b; setTimeout(() => { x.classList.remove("bad", "sel"); y.classList.remove("bad", "sel"); }, 450); }
        a.classList.remove("sel"); b.classList.remove("sel"); a = b = null; };
      body.querySelectorAll("[data-a]").forEach(x => x.onclick = () => { if (a) a.classList.remove("sel"); a = x; x.classList.add("sel"); buzz(5); tryPair(); });
      body.querySelectorAll("[data-b]").forEach(x => x.onclick = () => { if (b) b.classList.remove("sel"); b = x; x.classList.add("sel"); buzz(5); tryPair(); });
      go.onclick = () => { i++; next(); }; return;
    }
    if (st.k === "build" || st.k === "translate") {
      const s = st.s, toTarget = st.k === "build";
      const want = toTarget ? s.w : s.en.replace(/[?!,.]/g, "").split(" ").filter(Boolean);
      const lower = w => /^(I|I'm|I'll|I've|I'd)$/.test(w) ? w : w;
      const extra = toTarget ? shuffle(known(code, upto).filter(x => !x.letter && !s.w.includes(x.t) && x.t.split(" ").length <= 2 && x.t.length > 1)).sort((a, b) => (C.fams.some(f => f.includes(a.t) && f.some(t => s.w.includes(t))) ? -1 : 0) - (C.fams.some(f => f.includes(b.t) && f.some(t => s.w.includes(t))) ? -1 : 0)).slice(0, 3).map(x => x.t)
                             : shuffle([...new Set(known(code, upto).filter(x => !x.letter).flatMap(x => x.en.replace(/\(.*?\)/g, " ").replace(/[?!,.\/]/g, " ").split(" ")).filter(w => w && w.length > 1 && !want.map(v => v.toLowerCase()).includes(w.toLowerCase())))]).slice(0, 3);
      const pieces = shuffle(want.map(lower).concat(extra));
      frame(`<div class="ls-card"><div class="ls-big mid" ${toTarget ? "" : `lang="${code}"`}>${esc(toTarget ? s.en : textOf(s))}</div>${!toTarget ? sayBtn(textOf(s)) : ""}</div>
        <div class="slot tiles" id="slot" ${toTarget ? `lang="${code}"` : ""}></div><div class="tiles" id="pool" ${toTarget ? `lang="${code}"` : ""}>${pieces.map(p => `<button data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>`, true,
        (toTarget ? `Build it in ${esc(C.name)}` : "What does it mean?") + rv);
      if (!toTarget && hasVoice(C) && SP.S.sound) speak(textOf(s), C);
      const slot = $("#slot"), pool = $("#pool"), go = $("#ls-go");
      body.querySelectorAll("#pool button").forEach(b => b.onclick = () => { (b.parentNode === pool ? slot : pool).appendChild(b); SP.tone(700, 900, .04, "sine", .05); buzz(5); go.disabled = !slot.children.length; });
      go.onclick = () => { const got = [...slot.children].map(b => b.dataset.p), g = norm(got.join(" "));
        const ok = toTarget ? [s.w.join(" ")].concat(s.alts || []).some(t => norm(t) === g) : [s.en].concat(s.enAlts || []).some(t => norm(t) === g);
        feedback(ok, toTarget ? textOf(s) : s.en, st, toTarget ? sentItems(C, s) : [], {hint: !ok && toTarget ? orderHint(got, s) : "", say: toTarget ? textOf(s) : ""}); };
      return;
    }
    if (st.k === "gap") {
      const s = st.s, cand = s.w.map((w, j) => j).filter(j => C.items[s.w[j]] && s.w[j].length > 1);
      const k = st.at != null && C.items[s.w[st.at]] ? st.at : cand.length ? cand.sort((a, b) => s.w[b].length - s.w[a].length)[0] : -1;
      if (k < 0) { st.k = "build"; return next(); }
      const it = C.items[s.w[k]], others = pickOthers(code, it, 3, upto, "t").filter(x => !x.letter), isForm = C.fams.some(f => f.includes(it.t) && others.some(o => f.includes(o.t)));
      if (others.length < 2) { st.k = "build"; return next(); }
      const list = shuffle([it, ...others]).slice(0, 4);
      frame(`<div class="ls-card"><div class="ls-gap" lang="${code}">${s.w.map((w, j) => j === k ? "<span>&nbsp;</span>" : esc(w)).join(" ")}</div><div class="ls-en">${esc(s.en)}</div></div>` +
        opts(list, it, x => `<span lang="${code}">${esc(x.t)}</span>`, true), true, (isForm ? "Pick the right form" : "Fill the gap") + rv);
      wireOpts(st, textOf(s), [it], {say: textOf(s)}); return;
    }
    if (st.k === "quiz") {
      const q = st.q, list = shuffle(q.opts.slice());
      frame(`<div class="ls-card"><div class="ls-big mid">${esc(q.q)}</div></div>` + opts(list, q.right, esc), true, "About the story");
      wireOpts(st, q.right, []); return;
    }
    i++; next();
  }
  function confetti(box) {
    if (reduced()) return; const cv = document.createElement("canvas"); cv.className = "ls-conf"; box.appendChild(cv);
    const w = cv.width = box.clientWidth * 2, h = cv.height = box.clientHeight * 2, g = cv.getContext("2d"), cols = ["#d23a2c", "#f0a640", "#e0a826", "#5fbf4a", "#f2f2f2", "#7a4fc9"];
    const ps = Array.from({length: 90}, () => ({x: w / 2 + (Math.random() - .5) * w * .3, y: h * .32, vx: (Math.random() - .5) * 22, vy: -Math.random() * 26 - 8, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, c: pick(cols), s: 8 + Math.random() * 10}));
    let n = 0; const tick = () => { g.clearRect(0, 0, w, h); for (const p of ps) { p.vy += .9; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
      if (++n < 110 && cv.isConnected) requestAnimationFrame(tick); else cv.remove(); };
    requestAnimationFrame(tick);
  }
  function countUp(el, to) { if (reduced()) { el.textContent = "+" + to; return; } let v = 0; const st = Date.now(); const f = () => { const k = Math.min(1, (Date.now() - st) / 700); v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = "+" + v; if (k < 1) requestAnimationFrame(f); }; f(); }
  function streakTick() {
    const d = today(); if (P.streak.d === d) return "";
    const y = dstr(Date.now() - 864e5), y2 = dstr(Date.now() - 2 * 864e5); let note = "";
    if (P.streak.d === y) P.streak.n++;
    else if (P.streak.d === y2 && P.streak.fz !== week()) { P.streak.n++; P.streak.fz = week(); note = "You missed a day, but one free day a week keeps the streak going."; }
    else P.streak.n = 1;
    P.streak.d = d; return note;
  }
  function finish() {
    const n = Math.max(1, asked()), acc = Math.round(firstTry / n * 100), mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    let title, big, stars = 0, xp, acorns, extra = "";
    if (L.test) {
      const pass = !failed;
      if (pass) {
        const toFirst = C.lessons.find(x => x.ui === L.toUi).idx;
        for (const x of C.lessons) if (x.idx < toFirst && !P.done[x.key]) { P.done[x.key] = 1; x.n.forEach(t => { const s = P.str[t] = P.str[t] || [0, 0]; s[0] = Math.max(s[0], 2); s[1] = Date.now(); }); }
        xp = 25; acorns = 15; title = "You passed!"; big = SP.em("rocket");
        extra = `<p class="ls-q">You jump to unit ${L.toUi + 1}: ${esc(C.units[L.toUi].title)}. The skipped words now come up in Review.</p>`;
      } else { xp = 5; acorns = 2; title = "Not yet"; big = SP.em("seed");
        extra = `<p class="ls-q">Nothing is lost; your path stays where it was. These tripped you up:</p><div class="ls-card" style="text-align:left;font-size:16px" lang="${code}">${missed.slice(0, 5).map(esc).join("<br>")}</div>`; }
    } else if (L.story != null) {
      xp = 15; acorns = 8; title = "Story read!"; big = SP.em("book"); P.story[L.story] = 1; stars = mistakes === 0 ? 3 : mistakes <= 1 ? 2 : 1;
    } else {
      stars = mistakes === 0 ? 3 : acc >= 75 ? 2 : 1; xp = 10 + (L.practice ? Math.min(10, L.fresh || 0) : L.n.length) + (stars === 3 ? 5 : 0);
      acorns = (L.practice ? 3 : 4 + L.n.length) + (stars === 3 ? 3 : 0);
      title = L.practice ? "Review done!" : "Lesson complete!"; big = SP.em(stars === 3 ? "cup" : "party");
      if (!L.practice) P.done[L.key] = Math.max(P.done[L.key] || 0, stars);
      if (!L.practice && acc < 65) extra = `<p class="ls-q">That one was tough. Doing it again tomorrow makes it stick, or do it once more now.</p><button class="ls-ghost" id="ls-again" style="color:var(--pp3)!important;font-weight:700">${SP.em("again")} Do this lesson again</button>`;
      else if (!L.practice && acc === 100 && mins <= 4) { const nu = C.lessons[curIdx(code)]; if (nu && nu.ui + 1 < C.units.length && nu.li === 0) extra = `<p class="ls-q">Too easy? You can take the jump test on a later unit.</p>`; }
      if (!L.practice && L.n.length) extra += `<p class="ls-q">New: <span lang="${code}">${L.n.map(esc).join(", ")}</span></p>`;
      if (!L.practice && L.s && L.s.length) { const can = L.s.filter(s => s.w && s.en).sort((a, b) => b.w.length - a.w.length).slice(0, 3); if (can.length) extra += `<div class="ls-can"><h4>You can say this now</h4>${can.map(s => `<button data-say="${esc(textOf(s))}">${SP.em("hear")}<span><b lang="${code}">${esc(textOf(s))}</b><small>${esc(s.en)}</small></span></button>`).join("")}</div>`; }
    }
    P.xp += xp; const sn = streakTick(); P.days[today()] = (P.days[today()] || 0) + xp;
    SP.S.lang[code].lessons++; SP.gain(Math.round(xp / 2), acorns); SP.save(); if (window.NET) NET.flushSave();
    SP.SND.level(); buzz([15, 40, 15, 40, 40]);
    body.innerHTML = `<div class="ls"><div class="ls-done" id="ls-done">${window.SPENCER_SCHOOLART.big(L.test && failed ? "comfort" : "cheer")}<h3 style="margin:0;font-size:27px">${title}</h3>
      ${stars ? `<div class="ls-stars">${[0, 1, 2].map(k => `<span class="${k < stars ? "" : "off"}" style="animation-delay:${.2 + k * .18}s">${SP.em("star")}</span>`).join("")}</div>` : ""}
      <div class="ls-stats"><div>XP<b id="ls-xp">+${xp}</b></div><div>acorns<b>+${acorns}</b></div>${L.test ? `<div>right<b>${n - mistakes}/${n}</b></div>` : `<div>first try<b>${acc}%</b></div>`}${best >= 5 ? `<div>best run<b>${SP.em("flame")}${best}</b></div>` : ""}</div>
      ${sn ? `<p class="ls-q">${sn}</p>` : ""}${extra}</div>
      <div class="ls-foot"><button class="ls-go" id="ls-back" data-back>Continue</button></div></div>`;
    countUp($("#ls-xp"), xp); if (!L.test || !failed) confetti($("#ls-done"));
    $("#ls-back").onclick = () => path(code); wireSay(body);
    const ag = $("#ls-again"); if (ag) ag.onclick = () => lesson(code, L);
    $("#g-score").textContent = P.xp;
  }
  next();
}
for (const code in COURSES) {
  const C = COURSES[code];
  EXT[code] = {title: `Learn ${C.name}`, noIntro: true, start: () => path(code), reward: () => 0};
}
/** the language you did last, for "Today" in the Play menu (nothing until a first lesson is done) */
function nowCourse() {
  const S = SP.S, last = code => Object.keys(((S.course || {})[code] || {}).days || {}).sort().pop() || "", code = ORDER.filter(last).sort((a, b) => last(b).localeCompare(last(a)))[0]; if (!code) return null;
  const C = COURSES[code], c = curIdx(code), n = C.lessons.length, d = dueList(code).length; if (c >= n && !d) return null;
  return {id: code, name: C.name, icon: C.flag, sub: (c >= n ? "path complete" : `lesson ${c + 1} of ${n}`) + (d ? ` · ${d} to review` : "")};
}
window.SPENCER_COURSE = {speak: (t, C, slow) => speak(t, C, slow), now: nowCourse, COURSES, prog, buildSteps, known, curIdx, run, jumpSteps, dueList, tokenize, review, story};
const ORDER = ["nl", "bg", "de", "es", "fr"].filter(c => COURSES[c]);
SP.section({title: "School", note: () => "Learn each other's language properly, step by step. German, Spanish and French too.", items: () => ORDER.map(code => ({
  id: code, name: `Learn ${COURSES[code].name}`, icon: COURSES[code].flag,
  sub: () => { const c = curIdx(code), n = COURSES[code].lessons.length, d = dueList(code).length; return c >= n ? "path complete!" : `lesson ${c + 1} of ${n}${d ? ` · ${d} to review` : ""}`; }}))});
})();
