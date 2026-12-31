/* ===================== Wordhog: a new word every day (v0.5.6, owner: "replace the sword game with Wordle") =====================
   The daily word game everyone knows: find the 5-letter word in 6 tries. Green = right letter in the right spot, gold = in the
   word but somewhere else, grey = not in it. The rules work like the original down to the details (double letters, hard
   mode, streaks, the share grid); the name and the look are the app's own (moss, acorn gold, rounded tiles, Fredoka).
   Extras: you both get the same word and see each other's grid once you're done, you can send each other a word with a
   note (their hedgehog dings), Spencer sniffs out a letter for 10 acorns, practice words, and the real hedgehog plays a
   fanfare when you solve the daily word.
   Words: wordlist.js (made by make_words.py). State: SP.S.word, so it travels with the cloud save.
   Relay (all retained, app/<me>/…): word = my daily progress / result (colours only, never letters),
   wsend = a word for the other one, wres = how I did on their word. */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s), esc = SP.esc;
const WL = window.SPENCER_WORDS || {a: "hello", g: ""};
const ANS = []; for (let i = 0; i < WL.a.length; i += 5) ANS.push(WL.a.slice(i, i + 5));
let VALID = null;
const valid = w => { if (!VALID) { VALID = new Set(ANS); for (let i = 0; i < WL.g.length; i += 5) VALID.add(WL.g.slice(i, i + 5)); } return VALID.has(w); };
const EPOCH = Date.UTC(2026, 11, 22);                 // puzzle 1 (earlier days show as "preview")
const dayNum = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
const ymd = n => new Date(EPOCH + (n - 1) * 864e5).toISOString().slice(0, 10);
const label = n => n >= 1 ? "#" + n : "preview";
const pack = () => window.SPENCER_PACK || {};
// a special word for a special day can come from the private pack: {"words": {"YYYY-MM-DD": "cakes"}, "wordNotes": {"YYYY-MM-DD": "…"}}
function dailyWord(n) { const o = (pack().words || {})[ymd(n)]; return typeof o === "string" && /^[a-z]{5}$/i.test(o) ? o.toLowerCase() : ANS[((n - 1) % ANS.length + ANS.length) % ANS.length]; }
const ORD = ["1st", "2nd", "3rd", "4th", "5th"], ROWS = 6;
const WIN = ["Unbelievable!", "Brilliant!", "Superb!", "Lovely!", "Nice one!", "Phew!"];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const an = l => "aefhilmnorsx".includes(l) ? "an" : "a";              // "an R", "a T"
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const enc = w => btoa([...w].map(c => String.fromCharCode(c.charCodeAt(0) ^ 23)).join(""));   // not secret, just no spoilers at a glance
const dec = s => { try { const w = [...atob(s)].map(c => String.fromCharCode(c.charCodeAt(0) ^ 23)).join(""); return /^[a-z]{5}$/.test(w) ? w : ""; } catch (e) { return ""; } };

/* ---------- the rules ---------- */
function score(guess, ans) {     // 2 = right spot, 1 = elsewhere, 0 = not in it; double letters: greens first, then left to right
  const r = [0, 0, 0, 0, 0], left = {};
  for (let i = 0; i < 5; i++) if (guess[i] === ans[i]) r[i] = 2; else left[ans[i]] = (left[ans[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (r[i] !== 2 && left[guess[i]]) { r[i] = 1; left[guess[i]]--; }
  return r;
}
function hardProblem(guess, prev, ans) {   // hard mode: greens stay put, every revealed letter is used again
  if (!prev) return "";
  const r = score(prev, ans);
  for (let i = 0; i < 5; i++) if (r[i] === 2 && guess[i] !== prev[i]) return `${ORD[i]} letter must be ${prev[i].toUpperCase()}`;
  const need = {}; for (let i = 0; i < 5; i++) if (r[i]) need[prev[i]] = (need[prev[i]] || 0) + 1;
  for (const l in need) if ([...guess].filter(c => c === l).length < need[l]) return `Guess must contain ${l.toUpperCase()}`;
  return "";
}

/* ---------- saved state (SP.S.word) ---------- */
function W() {
  const S = SP.S;
  if (!S.word || S.word.v !== 1) S.word = {v: 1, D: null, P: null, I: null, sent: null, done: [], pal: null, help: 0,
    st: {played: 0, won: 0, cur: 0, max: 0, last: -1e9, dist: [0, 0, 0, 0, 0, 0]}, set: {hard: false, hc: false, cheer: true}};
  return S.word;
}
function daily() { const w = W(), n = dayNum(); if (!w.D || w.D.n !== n) w.D = {k: "d", n, g: [], done: 0, hint: null, hard: !!w.set.hard, paid: 0}; return w.D; }
function practiceGame(fresh) {
  const w = W();
  if (fresh || !w.P || !w.P.a) { const today = dailyWord(dayNum()); let a; do a = ANS[Math.floor(Math.random() * ANS.length)]; while (a === today); w.P = {k: "p", a, g: [], done: 0, hint: null, hard: !!w.set.hard, paid: 0}; }
  return w.P;
}
const curStreak = () => { const st = W().st; return st.last >= dayNum() - 1 ? st.cur : 0; };
let mode = "daily", cur = "", busy = false, tick = 0, cdT = 0, modalOpen = false, toastT = [];
function game() { const w = W(); return mode === "practice" ? practiceGame() : mode === "gift" && w.I ? w.I : daily(); }
function answer(gm = game()) { return gm.k === "i" ? dec(gm.w) : gm.k === "p" ? gm.a : dailyWord(gm.n); }   // by kind, so a cloud-save swap mid-game is harmless
const save = () => SP.save();

/* ---------- partner bits ---------- */
const nm = who => esc(NET.name(who || NET.partner));
const linked = () => !!(NET && NET.me);
const push = (...a) => window.SPENCER_PUSH && window.SPENCER_PUSH.notify(...a);   // a phone notification for the other one
function rowsCode(gm) { const a = answer(gm); return gm.g.map(g => score(g, a).join("")).join(","); }
function pubDaily() {
  if (!linked() || !NET.connected) return;
  const D = daily(); if (!D.g.length) return;
  NET.pub(`app/${NET.me}/word`, {d: D.n, p: D.g.length, done: D.done ? 1 : 0, n: D.done === 1 ? D.g.length : 0, r: rowsCode(D), h: D.hard ? 1 : 0, hi: D.hint ? 1 : 0, s: curStreak(), t: Date.now()}, {retain: true, qos: 1});
}
NET.sub(/^app\/\w+\/word$/, (m, s, parts) => {
  if (parts[1] !== NET.partner) return;
  try { const p = JSON.parse(m.toString()); if (p && typeof p.d === "number") { W().pal = p; save(); if (isOpen()) { palLine(); if (modalOpen === "stats") statsModal(); } } } catch (e) {}
});
NET.sub(/^app\/\w+\/wsend$/, (m, s, parts) => {
  if (parts[1] !== NET.partner) return;
  try {
    const p = JSON.parse(m.toString()), w = W(); if (!p || !p.id || !dec(p.w)) return;
    if (w.done.includes(p.id) || (w.I && w.I.id === p.id)) return;
    w.I = {k: "i", id: String(p.id), w: p.w, note: String(p.note || "").slice(0, 80), from: parts[1], t: p.t || Date.now(), g: [], done: 0, hint: null, hard: !!w.set.hard, paid: 0};
    save(); if (isOpen()) { bar(); toast(`${cap(nm(parts[1]))} sent you a word!`, 2200); }
  } catch (e) {}
});
NET.sub(/^app\/\w+\/wres$/, (m, s, parts) => {
  if (parts[1] !== NET.partner) return;
  try {
    const p = JSON.parse(m.toString()), w = W(); if (!p || !w.sent || p.id !== w.sent.id || (w.sent.res && w.sent.res.t === p.t)) return;
    w.sent.res = {n: p.n || 0, r: String(p.r || ""), t: p.t || Date.now(), seen: 0}; save();
    if (isOpen()) { bar(); toast(p.n ? `${cap(nm(parts[1]))} found your word in ${p.n}!` : `${cap(nm(parts[1]))} didn't find your word`, 2600); }
  } catch (e) {}
});
NET.on("status", s => { if (s === "on") setTimeout(pubDaily, 1500); });

/* ---------- look ---------- */
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-wordhog" viewBox="0 0 24 24"><rect x="2" y="2" width="9.5" height="9.5" rx="2.4" fill="#5b8f2d"/><rect x="12.5" y="2" width="9.5" height="9.5" rx="2.4" fill="#d4a021"/>
<rect x="2" y="12.5" width="9.5" height="9.5" rx="2.4" fill="#8c8374"/><rect x="12.5" y="12.5" width="9.5" height="9.5" rx="2.4" fill="#5b8f2d"/>
<path d="M4.6 9.3 6.75 4.3 8.9 9.3M5.4 7.6h2.7" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.6 19.6V14.8h1.6a1.4 1.4 0 0 1 0 2.8h-1.6" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></symbol>`);
const I = {
  help: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.4a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.9-1.2 1.8v.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.25" fill="currentColor"/></svg>`,
  stats: `<svg viewBox="0 0 24 24"><rect x="3.5" y="12" width="4" height="8" rx="1.2" fill="currentColor"/><rect x="10" y="4" width="4" height="16" rx="1.2" fill="currentColor"/><rect x="16.5" y="8.5" width="4" height="11.5" rx="1.2" fill="currentColor"/></svg>`,
  sniff: `<svg viewBox="0 0 24 24"><path d="M3 15c1-5 5-9 10-9 3.2 0 5.6 1.6 7 4.2.4.8-.1 1.7-1 1.8l-3 .4c-.6 2.9-3.3 5.1-6.5 5.1C6 17.5 3.6 16.6 3 15z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="20" cy="11" r="1.6" fill="currentColor"/><circle cx="12.5" cy="10" r="1.2" fill="currentColor"/><path d="M5 8 3.5 6M8 6.2 7.2 4M11 5.4V3.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  practice: `<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14.3-3.2M20 15a8 8 0 0 1-14.3 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 2.5v4h-4M5 21.5v-4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  mail: `<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 13.3l1.6 1.2-2 3.4-1.9-.7a7.4 7.4 0 0 1-2.2 1.3L14.6 21h-4l-.3-2a7.4 7.4 0 0 1-2.2-1.3l-1.9.7-2-3.4 1.6-1.2a7.6 7.6 0 0 1 0-2.6L4.2 9.5l2-3.4 1.9.7a7.4 7.4 0 0 1 2.2-1.3l.3-2h4l.3 2a7.4 7.4 0 0 1 2.2 1.3l1.9-.7 2 3.4-1.6 1.2a7.6 7.6 0 0 1 0 2.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M9 6H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H9l-6-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m11.5 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};
const css = document.createElement("style");
css.textContent = `
.wh{position:absolute;inset:0 10px;display:flex;flex-direction:column;--wh-ok:#4f8526;--wh-in:#c98a12;--wh-no:light-dark(#857665,#5b5144);--wh-key:light-dark(#f0e2c4,#4a3d2b);--tray1:light-dark(#d9b277,#6b4a2b);--tray2:light-dark(#bd8d50,#4a321c);--hole:light-dark(#a8763e99,#2c1d1099);--gap:6px;--t:58px;--kh:clamp(44px,7.2vh,58px)}
.wh.hc{--wh-ok:#e8672e;--wh-in:#4aa0dd}
.wh-bar{display:flex;align-items:center;gap:2px;padding:0 0 6px;border-bottom:1px solid var(--line)}
.wh-bar button{position:relative;width:42px;min-height:40px;padding:0;display:grid;place-items:center;background:none;border-radius:12px;color:var(--ink)}
.wh-bar button svg{width:24px;height:24px}.wh-bar button.on{background:var(--btn);color:var(--moss)}
.wh-bar button i{position:absolute;top:5px;right:6px;width:9px;height:9px;border-radius:50%;background:var(--red);box-shadow:0 0 0 2px var(--bg)}
.wh-bar .sp{flex:1}
.wh-top{display:flex;align-items:flex-end;gap:8px;height:clamp(46px,9.4vh,74px);margin:0 auto -3px;flex:none;width:calc(var(--t)*5 + 44px);max-width:100%;position:relative;z-index:2;pointer-events:none}
.wh-hog{flex:none;height:100%;aspect-ratio:1.42;margin-left:4px}.wh-hog svg{width:100%;height:100%;display:block;overflow:visible}
.wh-say{position:relative;align-self:center;margin-bottom:8px;background:var(--panel);color:var(--ink);border-radius:15px;padding:7px 13px;font-size:14.5px;line-height:1.25;box-shadow:0 2px 9px #0002;max-width:calc(100% - 100px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.wh-tail{position:relative;align-self:center;width:11px;height:11px;margin:0 -14px 8px 0;background:var(--panel);transform:rotate(45deg);border-radius:2px;flex:none}.wh-say b{font-weight:600}
.wh-mid{flex:1;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0;padding:4px 0}
.wh-board{display:grid;grid-template-rows:repeat(6,var(--t));gap:var(--gap);padding:11px;border-radius:20px;background:repeating-linear-gradient(91deg,#5d391408 0 3px,#5d391400 3px 11px,#5d39140d 11px 13px,#5d391400 13px 23px),linear-gradient(170deg,var(--tray1),var(--tray2));box-shadow:inset 0 2px 0 #fff4,inset 0 -3px 0 #0002,0 6px 18px #0003}
.wh-row{display:grid;grid-template-columns:repeat(5,var(--t));gap:var(--gap);perspective:600px}
.wh-t{display:grid;place-items:center;border-radius:calc(var(--t)*.19);font:700 calc(var(--t)*.56)/1 Fredoka,sans-serif;text-transform:uppercase;color:#4a2f17;background:var(--hole);box-shadow:inset 0 2px 4px #0005,inset 0 -1px 0 #fff3;backface-visibility:hidden}
.wh-t:not([data-s=""]){text-shadow:0 1px 0 #fff5;background:repeating-linear-gradient(93deg,#9a6a3000 0 6px,#9a6a301c 6px 8px,#9a6a3000 8px 15px),linear-gradient(170deg,#f8e8c6,#e4c691);box-shadow:inset 0 2px 0 #fff9,inset 0 -3px 0 #a87b4166,0 2px 3px #0004}
.wh-t[data-s=ok]:not([data-s=""]),.wh-t[data-s=in]:not([data-s=""]),.wh-t[data-s=no]:not([data-s=""]){color:#fff;text-shadow:0 1px 1px #0006;background:repeating-linear-gradient(93deg,#0000 0 6px,#00000012 6px 8px,#0000 8px 15px),linear-gradient(170deg,color-mix(in srgb,var(--c) 88%,#fff),color-mix(in srgb,var(--c) 92%,#000));box-shadow:inset 0 2px 0 #fff4,inset 0 -3px 0 #0003,0 2px 3px #0004}
.wh-t[data-s=ok],.wh-k[data-s=ok]{--c:var(--wh-ok)}.wh-t[data-s=in],.wh-k[data-s=in]{--c:var(--wh-in)}.wh-t[data-s=no],.wh-k[data-s=no]{--c:var(--wh-no)}
.wh-k[data-s=ok],.wh-k[data-s=in],.wh-k[data-s=no]{background:var(--c);color:#fff}.wh-k[data-s=no]{opacity:.62;box-shadow:none}
.wh-kb{padding:6px 0 6px;display:flex;flex-direction:column;gap:7px}
.wh-kr{display:flex;gap:5px}
.wh-k{flex:1;height:var(--kh);min-height:0;padding:0;border-radius:9px;background:var(--wh-key);color:var(--ink);font-weight:600;font-size:19px;text-transform:uppercase;display:grid;place-items:center;touch-action:manipulation;transition:background .15s;box-shadow:inset 0 -3px 0 light-dark(#b98f5440,#0004),0 1px 2px #0002}
.wh-k:active{filter:brightness(.88)}.wh-k.wide{flex:1.55;font-size:13px;letter-spacing:.02em}.wh-k.half{flex:.5;visibility:hidden}.wh-k svg{width:26px;height:26px}
.wh-toasts{position:absolute;top:2px;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:6px;z-index:4;pointer-events:none}
.wh-toast{background:var(--ink);color:var(--panel);padding:10px 15px;border-radius:12px;font-weight:600;font-size:15px;box-shadow:0 4px 18px #0003;max-width:92%;text-align:center}
.wh-modal{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:6px 0;background:color-mix(in srgb,var(--bg) 55%,transparent);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.wh-card{position:relative;background:var(--panel);color:var(--ink);border-radius:22px;box-shadow:0 10px 40px #0004;padding:18px 18px 16px;width:min(100%,390px);max-height:100%;overflow:auto;user-select:text;-webkit-user-select:text}
.wh-card h3{margin:0 0 10px;font-size:20px;font-weight:600;text-align:center}.wh-card h4{margin:16px 0 8px;font-size:15px;font-weight:600;text-align:center}
.wh-card p{margin:6px 0;font-size:15px}.wh-card ul{margin:6px 0;padding-left:20px;font-size:15px}.wh-card small{color:var(--soft)}
.wh-x{position:absolute;top:8px;right:8px;width:40px;min-height:40px;padding:0;background:none;font-size:18px}
.wh-nums{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;gap:4px}.wh-nums b{display:block;font-size:30px;font-weight:600;line-height:1.1}.wh-nums small{font-size:12px;line-height:1.15;display:block}
.wh-dist{display:grid;grid-template-columns:14px 1fr;gap:5px 8px;align-items:center;font-size:14px}
.wh-dist i{display:block;font-style:normal;color:#fff;font-weight:600;text-align:right;padding:2px 8px;border-radius:6px;background:var(--wh-no);min-width:max-content}.wh-dist i.on{background:var(--wh-ok)}
.wh-foot small svg{width:19px;height:19px;vertical-align:-3px}.wh-foot{display:flex;align-items:center;gap:12px;margin-top:16px}.wh-foot>div{flex:1;text-align:center}.wh-foot b{display:block;font-size:24px;font-weight:600;font-variant-numeric:tabular-nums}
.wh-go{background:var(--red);color:#fff;font-weight:600;padding:0 18px;display:inline-flex;align-items:center;gap:8px}.wh-go svg{width:20px;height:20px}
.wh-alt{background:var(--btn);font-weight:600}
.wh-mini{display:inline-grid;grid-template-columns:repeat(5,14px);gap:3px;margin:4px auto}.wh-mini span{width:14px;height:14px;border-radius:3px;background:var(--wh-no)}.wh-mini span[data-c="2"]{background:var(--wh-ok)}.wh-mini span[data-c="1"]{background:var(--wh-in)}
.wh-pals{display:flex;justify-content:center;gap:26px;text-align:center;flex-wrap:wrap}.wh-pals>div{display:flex;flex-direction:column;align-items:center;font-size:14px}
.wh-ex{display:flex;gap:4px;margin:8px 0 4px}.wh-ex .wh-t{width:36px;height:36px;font-size:19px;border-radius:7px}
.wh-opt{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.wh-opt>div{flex:1}.wh-opt b{font-weight:600;display:block}.wh-opt small{font-size:13px}
.wh-sw{width:52px;min-height:30px;height:30px;padding:0;border-radius:99px;background:var(--line);position:relative;flex:none}.wh-sw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}
.wh-sw[aria-checked=true]{background:var(--wh-ok)}.wh-sw[aria-checked=true]::after{transform:translateX(22px)}.wh-sw:disabled{opacity:.45}
.wh-in{font:inherit;font-size:22px;font-weight:600;letter-spacing:.3em;text-transform:uppercase;text-align:center;width:100%;padding:10px;border-radius:14px;border:2px solid var(--line);background:var(--bg);color:var(--ink)}
.wh-note{font:inherit;font-size:16px;width:100%;padding:10px 12px;border-radius:14px;border:2px solid var(--line);background:var(--bg);color:var(--ink);margin-top:8px}
.wh-err{color:var(--red);font-size:14px;min-height:20px;text-align:center;margin:4px 0}
.wh-box{background:var(--btn);border-radius:16px;padding:12px;margin:8px 0;text-align:center}
.wh-duo{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0 4px}.wh-duo>div{background:var(--btn);border-radius:16px;padding:12px 6px 10px;text-align:center;font-size:14px;display:flex;flex-direction:column;align-items:center}.wh-duo .wh-mini{grid-template-columns:repeat(5,min(22px,5.2vw));gap:4px;margin:0 0 8px}.wh-duo .wh-mini span{width:auto;height:auto;aspect-ratio:1;border-radius:5px;box-shadow:inset 0 -2px 0 #0002}.wh-duo .wh-mini.zz span{background:light-dark(#d9cdb2,#3c4a37);box-shadow:none}.wh-duo b{font-weight:600;font-size:16px}
.wh-wd{display:flex;justify-content:center;gap:5px;margin:2px 0 10px;--t:46px}.wh-wd .wh-t{width:46px;height:46px}
.wh-lg{display:grid;grid-template-columns:auto 1fr;gap:10px 12px;align-items:center;font-size:15.5px;margin:12px 0;--t:40px}.wh-lg .wh-t{width:40px;height:40px}
.wh-fall{position:absolute;top:-30px;z-index:3;pointer-events:none;font-size:22px}.wh-fall svg{width:26px;height:26px}
.wh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
`;
document.head.appendChild(css);

/* ---------- screen ---------- */
const isOpen = () => !!$("#wh");
function build() {
  const box = $("#wh"); if (!box) return;
  const keyRow = (keys, pre, post) => `<div class="wh-kr">${pre || ""}${[...keys].map(k => `<button class="wh-k" data-k="${k}" aria-label="${k}">${k}</button>`).join("")}${post || ""}</div>`;
  box.innerHTML = `<div class="wh-bar">
      <button id="wh-help" aria-label="How to play">${I.help}</button><button id="wh-sniff" aria-label="Spencer sniffs out a letter (10 acorns)">${I.sniff}</button>
      <span class="sp"></span>
      <button id="wh-prac" aria-label="Practice words">${I.practice}</button><button id="wh-mail" aria-label="Words between the two of you">${I.mail}</button>
      <button id="wh-stats" aria-label="Statistics">${I.stats}</button><button id="wh-set" aria-label="Settings">${I.gear}</button></div>
    
    <div class="wh-mid" id="wh-mid"><div class="wh-toasts" id="wh-toasts" role="status" aria-live="polite"></div>
      <div class="wh-top"><div class="wh-hog" id="wh-hog"></div><i class="wh-tail"></i><div class="wh-say" id="wh-pal"></div></div>
      <div class="wh-board" id="wh-board">${Array.from({length: ROWS}, (_, r) => `<div class="wh-row" data-r="${r}">${'<div class="wh-t" data-s=""></div>'.repeat(5)}</div>`).join("")}</div></div>
    <div class="wh-kb" id="wh-kb">${keyRow("qwertyuiop")}${keyRow("asdfghjkl", '<span class="wh-k half"></span>', '<span class="wh-k half"></span>')}${keyRow("zxcvbnm", '<button class="wh-k wide" data-k="enter">Enter</button>', `<button class="wh-k wide" data-k="back" aria-label="Delete">${I.back}</button>`)}</div>
    <div class="wh-sr" id="wh-sr" aria-live="polite"></div>`;
  box.querySelectorAll("[data-k]").forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => press(b.dataset.k); });
  $("#wh-help").onclick = helpModal; $("#wh-stats").onclick = () => statsModal(); $("#wh-set").onclick = setModal; $("#wh-mail").onclick = mailModal;
  $("#wh-sniff").onclick = sniff; $("#wh-prac").onclick = () => setMode(mode === "practice" ? "daily" : "practice", !!(W().P && W().P.done));
  fitBoard(); new ResizeObserver(fitBoard).observe($("#wh-mid"));
}
function fitBoard() {
  const mid = $("#wh-mid"), box = $("#wh"); if (!mid || !box) return;
  const gap = 6, t = Math.floor(Math.min(64, (mid.clientWidth - 24 - 4 * gap) / 5, (mid.clientHeight - 30 - ($("#wh-hog") || {offsetHeight: 60}).offsetHeight - 5 * gap) / 6));
  box.style.setProperty("--t", Math.max(30, t) + "px");
}
function bar() {
  if (!isOpen()) return;
  const w = W(), gm = game();
  $("#wh").classList.toggle("hc", !!w.set.hc);
  $("#wh-prac").classList.toggle("on", mode === "practice");
  $("#wh-mail").style.display = linked() ? "" : "none";
  $("#wh-mail").innerHTML = I.mail + ((w.I && !w.I.done && mode !== "gift") || (w.sent && w.sent.res && !w.sent.res.seen) ? "<i></i>" : "");
  $("#wh-sniff").style.opacity = gm.done || gm.hint || gm.hard ? .35 : 1;
  SP.G && ($("#g-score").textContent = mode === "practice" ? "practice" : mode === "gift" ? "gift" : label(gm.n));
  palLine();
}
/* Spencer sits on the edge of the tray: he sees every try, and says what he thinks of it */
let sayT = 0, face = "";
function hogFace(f, ms) { const b = $("#wh-hog"); if (!b) return; if (f !== face || !b.firstChild) { face = f; b.innerHTML = `<svg viewBox="-104 -126 212 136" aria-hidden="true">${SP.miniHog(SP.S.wear || {}, f, true)}</svg>`; } if (ms) setTimeout(() => { if (face === f) hogFace("open"); }, ms); }
function hogDo(k) { const g = $("#wh-hog svg"); if (!g || reduced()) return; g.animate(k === "hop" ? [0, -20, 0, -12, 0].map(y => ({transform: `translateY(${y}px)`})) : k === "no" ? [0, -6, 6, -4, 4, 0].map(x => ({transform: `translateX(${x}px)`})) : [{transform: "none"}, {transform: "rotate(3deg) translateY(2px)"}, {transform: "none"}], {duration: k === "hop" ? 800 : 420, easing: "ease-out"}); }
function say(txt, ms = 3600) { const el = $("#wh-pal"); if (!el) return; el.textContent = txt; clearTimeout(sayT); sayT = setTimeout(palLine, ms); }
function comment(sc, n) {
  const g = sc.filter(x => x === 2).length, y = sc.filter(x => x === 1).length, N = ["No", "One", "Two", "Three", "Four", "Five"], left = ROWS - n;
  if (g + y === 5) return ["happy", "All five are there. Only shuffle them!"];
  if (g === 4) return ["happy", "Four in place. One to go!"];
  if (g >= 2) return ["happy", `${N[g]} in the right place.${y ? ` ${N[y]} more ${y === 1 ? "is" : "are"} in it.` : ""}`];
  if (!g && !y) return ["open", n === 1 ? "None of those. That tells us a lot." : left === 1 ? "None. Take your time, one try left." : "None of those five."];
  const t = g ? `${N[g]} in place${y ? `, ${N[y].toLowerCase()} somewhere else` : ""}.` : `${N[y]} ${y === 1 ? "is" : "are"} in it, just not there.`;
  return ["open", left === 1 ? t + " One try left." : t];
}
function palLine() {
  const el = $("#wh-pal"); if (!el) return;
  const w = W(), h = game().hint; clearTimeout(sayT);
  if (h && !game().done) { el.innerHTML = h.pos ? `The ${ORD[h.i]} letter is <b>${h.l.toUpperCase()}</b>.` : `I smell ${an(h.l)} <b>${h.l.toUpperCase()}</b> in there.`; return; }
  if (mode === "practice") { el.textContent = "Practice: as many words as you like."; return; }
  if (mode === "gift") { el.innerHTML = `A word from <b>${nm(w.I.from)}</b>`; return; }
  if (!linked()) { el.textContent = "A new word every day."; return; }
  const D = daily(), p = w.pal, who = cap(nm());
  if (!p || p.d !== D.n) { el.innerHTML = `<b>${who}</b> hasn't played today's word yet`; return; }
  el.innerHTML = p.done ? (p.n ? `<b>${who}</b> found it in ${p.n}/6${p.h ? "*" : ""}` : `<b>${who}</b> didn't find today's word`) : `<b>${who}</b> is playing: ${p.p}/6`;
}
function tile(r, i) { return $("#wh-board").children[r].children[i]; }
const ST = ["no", "in", "ok"];
function render() {
  if (!isOpen()) return;
  const gm = game(), a = answer(gm);
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < 5; i++) {
    const t = tile(r, i); t.getAnimations().forEach(x => x.cancel());
    if (r < gm.g.length) { const sc = score(gm.g[r], a); t.textContent = gm.g[r][i]; t.dataset.s = ST[sc[i]]; }
    else if (r === gm.g.length && !gm.done) { t.textContent = cur[i] || ""; t.dataset.s = cur[i] ? "tbd" : ""; }
    else { t.textContent = ""; t.dataset.s = ""; }
  }
  keys(); bar();
}
function keyStates(gm = game()) {
  const a = answer(gm), best = {};
  for (const g of gm.g) score(g, a).forEach((s, i) => { const l = g[i]; if (best[l] === undefined || s > best[l]) best[l] = s; });
  if (gm.hint && best[gm.hint.l] === undefined) best[gm.hint.l] = 1;
  return best;
}
function keys() { const b = keyStates(); $("#wh-kb").querySelectorAll("[data-k]").forEach(k => { const s = b[k.dataset.k]; k.dataset.s = s === undefined ? "" : ST[s]; }); }

/* ---------- toasts, modals, effects ---------- */
function toast(txt, ms = 1000) {
  const box = $("#wh-toasts"); if (!box) return;
  const el = document.createElement("div"); el.className = "wh-toast"; el.textContent = txt; box.prepend(el);
  setTimeout(() => { el.animate([{opacity: 1}, {opacity: 0}], {duration: 300}).onfinish = () => el.remove(); }, ms);
}
function modal(html, name) {
  closeModal();
  const o = document.createElement("div"); o.className = "wh-modal"; o.id = "wh-modal";
  o.innerHTML = `<div class="wh-card" role="dialog" aria-modal="true">${html}<button class="wh-x" data-back aria-label="Close">✕</button></div>`;
  $("#wh").appendChild(o); modalOpen = name || true;
  o.onclick = e => { if (e.target === o) closeModal(); }; o.querySelector(".wh-x").onclick = closeModal;
  if (!reduced()) o.querySelector(".wh-card").animate([{transform: "translateY(24px)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 220, easing: "ease-out"});
  return o;
}
function closeModal() { const o = $("#wh-modal"); if (o) o.remove(); modalOpen = false; clearInterval(cdT); }
function shake(r) { const row = $("#wh-board").children[r]; if (reduced()) return; row.animate([0, -9, 9, -7, 7, -4, 4, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 520}); if (navigator.vibrate) navigator.vibrate(25); }
function pop(t) { if (!reduced()) t.animate([{transform: "scale(.85)"}, {transform: "scale(1.1)", offset: .45}, {transform: "scale(1)"}], {duration: 120}); }
function bounce(r) { if (reduced()) return; for (let i = 0; i < 5; i++) tile(r, i).animate([0, -28, 4, -14, 2, 0].map(y => ({transform: `translateY(${y}px)`})), {duration: 900, delay: i * 90, easing: "ease-out"}); }
function fall() {
  if (reduced()) return; const box = $("#wh"); if (!box) return;
  for (let k = 0; k < 22; k++) {
    const s = document.createElement("span"); s.className = "wh-fall"; s.innerHTML = [SP.em("leaf"), SP.ico("i-acorn"), SP.em("leaf"), SP.em("spark"), SP.ico("i-toad")][k % 5];
    s.style.left = Math.random() * 92 + "%"; s.style.fontSize = 16 + Math.random() * 14 + "px"; box.appendChild(s);
    s.animate([{transform: "translateY(0) rotate(0)", opacity: 1}, {transform: `translateY(${box.clientHeight + 40}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: .9}],
      {duration: 1800 + Math.random() * 1400, delay: Math.random() * 500, easing: "cubic-bezier(.3,.1,.6,1)"}).onfinish = () => s.remove();
  }
}
function sound(s) { if (s === 2) SP.tone(880, 990, .09, "triangle", .07); else if (s === 1) SP.tone(660, 700, .08, "triangle", .06); else SP.tone(300, 260, .07, "triangle", .05); }
async function reveal(r, sc) {
  const fast = reduced();
  for (let i = 0; i < 5; i++) {
    const t = tile(r, i);
    if (fast) { t.dataset.s = ST[sc[i]]; continue; }
    setTimeout(() => {
      t.animate([{transform: "rotateX(0)"}, {transform: "rotateX(-90deg)"}], {duration: 230, easing: "ease-in"}).onfinish = () => {
        t.dataset.s = ST[sc[i]]; sound(sc[i]);
        t.animate([{transform: "rotateX(-90deg)"}, {transform: "rotateX(0)"}], {duration: 230, easing: "ease-out"});
      };
    }, i * 300);
  }
  await wait(fast ? 0 : 4 * 300 + 480);
}

/* ---------- playing ---------- */
function press(k) {
  if (busy || modalOpen || !isOpen()) return;
  const gm = game(); if (gm.done) return;
  const r = gm.g.length;
  if (k === "enter") return submit();
  if (k === "back") { if (!cur.length) return; cur = cur.slice(0, -1); const t = tile(r, cur.length); t.textContent = ""; t.dataset.s = ""; return; }
  if (!/^[a-z]$/.test(k) || cur.length >= 5) return;
  cur += k; const t = tile(r, cur.length - 1); t.textContent = k; t.dataset.s = "tbd"; pop(t);
}
async function submit() {
  const gm = game(), r = gm.g.length, a = answer(gm);
  if (cur.length < 5) { shake(r); return toast("Not enough letters"); }
  if (!valid(cur) && cur !== a) { shake(r); hogDo("no"); say("I don't know that word.", 2200); return toast("Not in word list"); }
  if (gm.hard) { const why = hardProblem(cur, gm.g[r - 1], a); if (why) { shake(r); return toast(why); } }
  const g = cur, sc = score(g, a); cur = ""; busy = true;
  gm.g.push(g);
  const won = g === a, lost = !won && gm.g.length >= ROWS;
  if (won || lost) gm.done = won ? 1 : 2;
  save(); if (gm.k === "d") pubDaily();
  await reveal(r, sc);
  keys(); bar();
  $("#wh-sr").textContent = `${g.toUpperCase()}: ` + sc.map((s, i) => `${g[i].toUpperCase()} ${["not in the word", "in the word, other spot", "right spot"][s]}`).join(", ");
  if (won) { toast(WIN[r], 1800); bounce(r); hogFace("happy", 6000); hogDo("hop"); say(["In one?! You can smell words!", "Two tries. I'm speechless.", "Three. That was quick!", "You found it!", "Got it. I never doubted you.", "Just in time. Phew!"][r], 6000); }
  else if (lost) { toast(a.toUpperCase(), 4000); hogFace("closed", 5000); say("So close. We get the next one.", 6000); }
  else { const [f, t] = comment(sc, gm.g.length); hogFace(f, 2600); hogDo(f === "happy" ? "hop" : "nod"); say(t); }
  if (won || lost) await finish(gm, won);
  busy = false;
}
async function finish(gm, won) {
  const w = W(), n = gm.g.length;
  let acorns = 0;
  if (gm.k === "d") {
    const st = w.st, D = gm;
    if (!D.counted) {
      D.counted = 1; st.played++;
      if (won) { st.won++; st.cur = st.last === D.n - 1 ? st.cur + 1 : 1; st.last = D.n; st.max = Math.max(st.max, st.cur); st.dist[n - 1]++; }
      else st.cur = 0;
      SP.S.best.word = st.max;
      acorns = won ? 8 + (7 - n) * 4 + Math.min(st.cur, 7) * 2 : 4;
      if (won && w.set.cheer && NET.myHog && NET.connected) NET.cue("win");   // the real hedgehog: fanfare + giggle + gold sparkle (not in quiet hours)
    }
    pubDaily();
  } else if (gm.k === "i") {
    if (!gm.paid) { acorns = won ? 10 : 3; w.done = [...w.done, gm.id].slice(-30);
      if (NET.connected) { NET.pub(`app/${NET.me}/wres`, {id: gm.id, n: won ? n : 0, r: rowsCode(gm), t: Date.now()}, {retain: true, qos: 1}); NET.cmd(NET.partnerHog, "alert word");
        push(gm.from, "wordres", won ? `${NET.name(NET.me)} found your word in ${n}` : `${NET.name(NET.me)} didn't find your word`, "Open Wordhog to see how it went."); } }
  } else if (!gm.paid) acorns = won ? 3 : 1;
  if (acorns && !gm.paid) { gm.paid = acorns; SP.S.fun = SP.clamp(SP.S.fun + 10); SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin(); }
  save();
  if (won) { SP.SND.level(); fall(); }
  await wait(won ? 1900 : 2300);
  if (!isOpen() || game().k !== gm.k) return;
  if (gm.k === "i") giftDoneModal(); else if (gm.k === "p") practiceDoneModal(won); else doneModal();
}

/* ---------- Spencer sniffs out a letter (10 acorns, once a word, not in hard mode) ---------- */
function sniff() {
  if (busy) return;
  const gm = game(), a = answer(gm);
  if (gm.done) return toast("This word is done");
  if (gm.hard) return toast("No sniffing in hard mode");
  if (gm.hint) return toast("One sniff per word");
  if (SP.S.acorns < 10) return toast("Spencer needs 10 acorns for a sniff", 1600);
  const green = new Set(); gm.g.forEach(g => score(g, a).forEach((s, i) => { if (s === 2) green.add(i); }));
  const open = [0, 1, 2, 3, 4].filter(i => !green.has(i)), known = keyStates(gm);
  if (!open.length) return;
  const fresh = open.filter(i => known[a[i]] === undefined || known[a[i]] === 0);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const i = fresh.length ? pick(fresh) : pick(open);
  gm.hint = {i, l: a[i], pos: !fresh.length};
  SP.S.acorns -= 10; save(); SP.render(); SP.SND.giggle();
  if (gm.k === "d") pubDaily();
  keys(); bar(); toast("Sniff sniff…", 900); hogFace("happy", 1500); hogDo("nod");
  const k = $(`#wh-kb [data-k="${a[i]}"]`); if (k && !reduced()) k.animate([{transform: "scale(1)"}, {transform: "scale(1.25)"}, {transform: "scale(1)"}], {duration: 500, iterations: 2});
}

/* ---------- statistics ---------- */
function shareText(gm) {
  const a = answer(gm), w = W();
  const sq = [dark() ? "⬛" : "⬜", w.set.hc ? "🟦" : "🟨", w.set.hc ? "🟧" : "🟩"];
  const head = gm.k === "i" ? `Wordhog: a word from ${NET.name(gm.from)}` : gm.k === "p" ? "Wordhog practice" : `Wordhog ${label(gm.n)}`;
  return `${head} ${gm.done === 1 ? gm.g.length : "X"}/6${gm.hard ? "*" : ""}${gm.hint ? " 🦔" : ""}\n\n` + gm.g.map(g => score(g, a).map(s => sq[s]).join("")).join("\n");
}
async function share(gm) {
  const txt = shareText(gm);
  try { if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({text: txt}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(txt); toast("Copied: paste it anywhere"); } catch (e) { toast("Couldn't copy here"); }
}
const mini = code => `<div class="wh-mini">${String(code || "").split(",").filter(Boolean).map(r => [...r].map(c => `<span data-c="${c}"></span>`).join("")).join("")}</div>`;
function countdown() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.round((m - n) / 1000)); return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, "0")).join(":"); }
const wood = (word, st) => `<div class="wh-wd">${[...word].map((c, i) => `<div class="wh-t" data-s="${st || "tbd"}">${c}</div>`).join("")}</div>`;
/** after today's word: the word itself, and the two grids side by side */
function doneModal() {
  if (!isOpen()) return; const w = W(), D = daily(); if (!D.done) return statsModal();
  const p = w.pal, pal = linked() && p && p.d === D.n, who = nm(), both = pal && p.done, empty = `<div class="wh-mini zz">${"<span></span>".repeat(5 * Math.max(1, D.g.length))}</div>`;
  const say = !both ? "" : D.done === 1 && p.n ? (D.g.length === p.n ? "Exactly as many tries. Of course." : D.g.length < p.n ? `You were ${p.n - D.g.length === 1 ? "one try" : p.n - D.g.length + " tries"} faster today.` : `${cap(who)} was ${D.g.length - p.n === 1 ? "one try" : D.g.length - p.n + " tries"} faster today.`) : !p.n && D.done !== 1 ? "A hard one: neither of you got it." : "";
  modal(`<h3>${D.done === 1 ? `Found in ${D.g.length}!` : "Tomorrow a new one"}</h3>${wood(answer(D), D.done === 1 ? "ok" : "tbd")}
    ${linked() ? `<div class="wh-duo"><div>${mini(rowsCode(D))}<b>You</b><small>${D.done === 1 ? D.g.length : "X"}/6</small></div><div>${both ? mini(p.r) : empty}<b>${cap(who)}</b><small>${both ? `${p.n || "X"}/6${p.h ? "*" : ""}` : pal ? `still playing: ${p.p}/6` : "hasn't played yet"}</small></div></div>${say ? `<p style="text-align:center">${say}</p>` : ""}${both ? "" : `<div class="row" style="justify-content:center;margin-top:8px"><button class="wh-alt" id="wh-nudge">Nudge ${who}</button></div>`}` : `<div style="text-align:center">${mini(rowsCode(D))}</div>`}
    <div class="wh-foot"><div><small>Next word in</small><b id="wh-cd">${countdown()}</b></div><div><small>Streak</small><b>${curStreak()}${D.paid ? ` <small style="font-weight:500">+${D.paid} ${SP.ico("i-acorn")}</small>` : ""}</b></div></div>
    <div class="row" style="justify-content:center;margin-top:14px"><button class="wh-go" id="wh-share">Share</button><button class="wh-alt" id="wh-more">Practice</button><button class="wh-alt" id="wh-all">Numbers</button></div>`, "done");
  $("#wh-share").onclick = () => share(D); $("#wh-more").onclick = () => { closeModal(); setMode("practice", true); }; $("#wh-all").onclick = () => statsModal(); tickDown(D);
  const nb = $("#wh-nudge"); if (nb) nb.onclick = () => { NET.cmd(NET.partnerHog, "alert word"); push(NET.partner, "wordnudge", `${NET.name(NET.me)} found today's word`, "Your turn! Open Wordhog."); nb.disabled = true; nb.textContent = "Nudged!"; };
}
function tickDown(D) { cdT = setInterval(() => { const c = $("#wh-cd"); if (c) c.textContent = countdown(); if (dayNum() !== D.n) { closeModal(); rollover(); } }, 1000); }
function statsModal() {
  if (!isOpen()) return;
  const w = W(), st = w.st, D = daily(), max = Math.max(1, ...st.dist), today = D.done === 1 ? D.g.length - 1 : -1, p = w.pal, pal = linked() && p && p.d === D.n && p.done && !D.done;
  modal(`<h3>Your numbers</h3>
    <div class="wh-nums"><div><b>${st.played}</b><small>Played</small></div><div><b>${st.played ? Math.round(st.won / st.played * 100) : 0}%</b><small>Found</small></div><div><b>${curStreak()}</b><small>Streak now</small></div><div><b>${st.max}</b><small>Longest</small></div></div>
    <h4>Found in how many tries</h4><div class="wh-dist">${st.dist.map((v, i) => `<span>${i + 1}</span><div><i class="${i === today ? "on" : ""}" style="width:${Math.max(7, v / max * 100)}%">${v}</i></div>`).join("")}</div>
    ${pal ? `<div class="wh-box">${cap(nm())} already ${p.n ? `found it in ${p.n}` : "played"}. You see each other's grid once you're done.</div>` : ""}
    ${D.done ? `<div class="row" style="justify-content:center;margin-top:16px"><button class="wh-alt" id="wh-tod">Today's word</button></div>` : ""}`, "stats");
  const t = $("#wh-tod"); if (t) t.onclick = doneModal;
}
function practiceDoneModal(won) {
  const P = W().P;
  modal(`<h3>${won ? "Got it!" : "Not this time"}</h3>${wood(P.a, won ? "ok" : "tbd")}
    <p style="text-align:center"><small>Practice words don't touch your streak.${P.paid ? ` +${P.paid} acorns.` : ""}</small></p>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="wh-go" id="wh-next">Next word</button><button class="wh-alt" id="wh-daily">Today's word</button></div>`, "practice");
  $("#wh-next").onclick = () => { closeModal(); practiceGame(true); save(); cur = ""; render(); };
  $("#wh-daily").onclick = () => { closeModal(); setMode("daily"); };
}
function giftDoneModal() {
  const G = W().I, won = G.done === 1;
  modal(`<h3>${won ? `Found in ${G.g.length}!` : "So close"}</h3><div class="wh-box"><small>${cap(nm(G.from))}'s word</small>${wood(dec(G.w), won ? "ok" : "tbd")}
    ${G.note ? `<p style="font-size:17px;margin-top:10px">“${esc(G.note)}”</p>` : ""}</div>
    <p style="text-align:center"><small>${cap(nm(G.from))} sees how you did${G.paid ? ` · +${G.paid} acorns` : ""}.</small></p>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="wh-go" id="wh-share">Share</button><button class="wh-alt" id="wh-daily">Today's word</button></div>`, "gift");
  $("#wh-share").onclick = () => share(G); $("#wh-daily").onclick = () => { closeModal(); setMode("daily"); };
}

/* ---------- words between the two of you ---------- */
function mailModal() {
  if (!linked()) return;
  const w = W(), who = nm(), G = w.I, S1 = w.sent;
  if (S1 && S1.res) S1.res.seen = 1;
  let inbox = `<div class="wh-box">Nothing from ${who} yet. When ${who} sends you a word, it waits here.</div>`;
  if (G) inbox = G.done ? `<div class="wh-box">${cap(nm(G.from))}'s word was <b>${dec(G.w).toUpperCase()}</b>: you ${G.done === 1 ? `found it in ${G.g.length}` : "didn't find it"}.${mini(rowsCode(G))}</div>`
    : `<div class="wh-box">${cap(nm(G.from))} sent you a word${G.note ? " with a note (you'll see it once you're done)" : ""}.<div style="margin-top:10px"><button class="wh-go" id="wh-play">Play it</button></div></div>`;
  let sent = "";
  if (S1) { const sw = dec(S1.w).toUpperCase(); sent = `<p style="text-align:center;margin-top:12px"><small>Your last word, ${sw}: ${S1.res ? (S1.res.n ? `${who} found it in ${S1.res.n}` : `${who} didn't find it`) : "not played yet"}</small></p>${S1.res ? `<div style="text-align:center">${mini(S1.res.r)}</div>` : ""}`; }
  modal(`<h3>Words for two</h3><h4 style="margin-top:4px">From ${who}</h4>${inbox}
    <h4>Send ${who} a word</h4><input class="wh-in" id="wh-w" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="•••••" aria-label="Your 5-letter word">
    <input class="wh-note" id="wh-n" maxlength="80" placeholder="a note for when they find it (optional)" aria-label="A note"><div class="wh-err" id="wh-e"></div>
    <div class="row" style="justify-content:center"><button class="wh-go" id="wh-send">${I.mail}Send</button></div>${sent}`, "mail");
  bar();
  const pl = $("#wh-play"); if (pl) pl.onclick = () => { closeModal(); setMode("gift"); };
  const inp = $("#wh-w"); inp.oninput = () => { inp.value = inp.value.replace(/[^a-z]/gi, "").slice(0, 5); $("#wh-e").textContent = ""; };
  $("#wh-send").onclick = () => {
    const v = inp.value.toLowerCase(), note = $("#wh-n").value.trim().slice(0, 80);
    if (v.length !== 5) return $("#wh-e").textContent = "Five letters, please";
    if (!valid(v)) return $("#wh-e").textContent = "That one isn't in the word list";
    if (!NET.connected) return $("#wh-e").textContent = "Not connected right now. Try again in a moment.";
    const id = Date.now().toString(36), m = {id, w: enc(v), note, t: Date.now()};
    if (!NET.pub(`app/${NET.me}/wsend`, m, {retain: true, qos: 1})) return $("#wh-e").textContent = "Couldn't send. Try again.";
    NET.cmd(NET.partnerHog, "cue letter 80 80");   // their hedgehog dings and blushes
    push(NET.partner, "word", `${NET.name(NET.me)} sent you a word`, "Five letters, six tries. Open Wordhog to find it.");
    w.sent = {id, w: m.w, note, t: m.t, res: null}; save(); closeModal(); toast(`Sent! ${cap(who)}'s hedgehog just dinged.`, 2200);
  };
}

/* ---------- help + settings ---------- */
function helpModal() {
  const L = (c, s, t) => `<div class="wh-t" data-s="${s}">${c}</div><div>${t}</div>`;
  modal(`<h3>Find the word in six tries</h3><div class="wh-lg">${L("a", "ok", "<b>Green:</b> right letter, right place.")}${L("c", "in", "<b>Gold:</b> it's in the word, somewhere else.")}${L("o", "no", "<b>Brown:</b> not in the word.")}</div>
    <p>A new word every day${linked() ? `, the same one for ${nm()}` : ""}. Stuck? Tap the nose: Spencer sniffs out a letter for 10 acorns.</p>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="wh-go" id="wh-ok">Let's play</button></div>`, "help");
  $("#wh-ok").onclick = closeModal;
  if (!W().help) { W().help = 1; save(); }
}
function setModal() {
  const w = W(), gm = game(), canHard = !gm.g.length || gm.done;
  const opt = (id, on, t, s, dis) => `<div class="wh-opt"><div><b>${t}</b><small>${s}</small></div><button class="wh-sw" role="switch" id="${id}" aria-checked="${!!on}" aria-label="${t}" ${dis ? "disabled" : ""}></button></div>`;
  modal(`<h3>Settings</h3>
    ${opt("wh-o-hard", w.set.hard, "Hard mode", canHard ? "Revealed letters must be used in the next guesses" : "Changes before your first guess", false)}
    ${opt("wh-o-hc", w.set.hc, "High contrast colours", "Orange and blue, easier with colour blindness")}
    ${NET.myHog ? opt("wh-o-cheer", w.set.cheer, "Hedgehog cheers", "The real hedgehog plays a fanfare when you find today's word (not in quiet hours)") : ""}
    <div class="row" style="justify-content:center;margin-top:14px"><button class="wh-alt" id="wh-howto">How to play</button></div>`, "settings");
  $("#wh-o-hard").onclick = e => {
    const g2 = game(); if (g2.g.length && !g2.done) return toast("Hard mode can change before your first guess");
    w.set.hard = !w.set.hard; e.currentTarget.setAttribute("aria-checked", w.set.hard);
    if (!g2.g.length) g2.hard = w.set.hard; save(); bar();
  };
  $("#wh-o-hc").onclick = e => { w.set.hc = !w.set.hc; e.currentTarget.setAttribute("aria-checked", w.set.hc); save(); bar(); };
  const ch = $("#wh-o-cheer"); if (ch) ch.onclick = e => { w.set.cheer = !w.set.cheer; e.currentTarget.setAttribute("aria-checked", w.set.cheer); save(); };
  $("#wh-howto").onclick = helpModal;
}

/* ---------- modes, day change, start / stop ---------- */
function setMode(m, fresh) {
  if (busy) return;
  if (m === "gift" && !W().I) m = "daily";
  mode = m; cur = "";
  if (m === "practice") practiceGame(fresh);
  closeModal(); render();
}
function rollover() {
  const before = W().D && W().D.n; daily();
  if (before !== dayNum() && mode === "daily" && !busy && isOpen()) { cur = ""; closeModal(); render(); toast("A new word is here!", 1800); }
}
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (modalOpen) { if (e.key === "Escape") closeModal(); return; }
  if (e.key === "Enter") { e.preventDefault(); press("enter"); } else if (e.key === "Backspace") press("back"); else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase());
}
function start() {
  const w = W(); daily(); mode = w.I && !w.I.done && mode === "gift" ? "gift" : "daily"; cur = ""; busy = false;
  face = ""; build(); hogFace("open"); render(); SP.G.key = onKey;
  clearInterval(tick); tick = setInterval(rollover, 20000);
  if (!w.help) setTimeout(() => $("#wh") && helpModal(), 250);
  else if (daily().done) setTimeout(() => { if (isOpen() && !modalOpen && mode === "daily") doneModal(); }, 450);
  else if (w.I && !w.I.done) setTimeout(() => toast(`${cap(nm(w.I.from))} sent you a word: tap the envelope`, 2400), 400);
}
function stop() { clearInterval(tick); clearInterval(cdT); modalOpen = false; busy = false; cur = ""; }
function sub() {
  const w = W(), D = daily();
  if (linked() && w.I && !w.I.done) return `a word from ${nm(w.I.from)}!`;
  if (D.done === 1) return `found in ${D.g.length} · streak ${curStreak()}`;
  if (D.done === 2) return "missed today's word";
  return D.g.length ? `playing: ${D.g.length}/6` : "today's word is waiting";
}
SP.EXT.word = {title: "Wordhog", noIntro: true, html: `<div class="wh" id="wh"></div>`, open: () => { SP.startGame("word"); },
  start, stop, reward: () => 0,
  _t: {score, hardProblem, dayNum, dailyWord, valid, ANS, enc, dec, shareText, game: () => game(), mode: () => mode, press, setMode}};   // for tests
SP.section({title: "Today", order: -2, sleepOk: true, note: () => linked() ? `A new word and a new question every day, the same for you and ${nm()}.` : "A new word and a new question every day.",   // v0.8.0: with the question of the day
  items: () => [{id: "word", name: "Wordhog", icon: "i-wordhog", sub}, ...(window.SPENCER_QUESTION ? [SPENCER_QUESTION.card()] : [])]});
})();
