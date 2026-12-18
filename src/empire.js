/* ============================================================================================================
   empire.js – Hazelnut Empire v2 (v0.5.2; v0.5.4 renamed from Acorn Empire, owner: nuts vs acorns was confusing – the
   Empire makes hazelnuts, the rest of the app pays in acorns, and only the Nut Market turns one into the other): a forest tycoon in the spirit of the idle-business games.
   A clearing of plots. Each kind of building can be placed once (like the businesses in those games); the free plots take
   decorations (flowerbeds, fountains, a Spencer statue) that boost their neighbours, so where things go matters.
   v0.5.4 (owner: "the flowerbed adds %, but the rest only makes nuts when you tap – and why a stash AND a burrow if you can
   only tap one?"): every building works by itself from the moment it stands, all at once, also while the app is closed
   (up to 12 h, half speed). Tapping is a bonus: Spencer lends a paw and pushes that building's cycle a quarter forward –
   worth most on the big, slow buildings. Managers are gone. Level a building up (more nuts per cycle; at levels 10, 25,
   50, 100, 200 … the cycle gets twice as fast). Neighbours matter: every building likes
   the one before it in the list (+20 % for each liked neighbour, left / right / up / down). Buy more land as you grow.
   Kept from v1: golden hazelnuts, the Nut Market (sell nuts for acorns at a clock-driven price, the same for both of you),
   planting a new forest for permanent Oak Seeds, the partner's "trade route" bonus, and S.emp in the cloud save.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const OFFLINE_CAP = 12 * 3600, OFFLINE_RATE = 0.5, SEED_BONUS = 0.04, LIKE = 0.2, COLS = 4;
const B = [   // id, name, place cost, cost growth per level, nuts per cycle (level 1), cycle seconds, the animal working there, blurb
  ["stash", "Squirrel stash", 4, 1.07, 1, 1, "Squirrel", "A squirrel who hides nuts and sometimes remembers where."],
  ["burrow", "Hedgehog burrow", 60, 1.15, 60, 3, "Hoglet", "Little hoglets on a night shift."],
  ["grove", "Oak grove", 720, 1.14, 540, 6, "Badger", "Trees that grow acorns. The classic."],
  ["shroom", "Mushroom farm", 8640, 1.13, 4320, 12, "Toad", "Glowing caps that trade spores for nuts."],
  ["owl", "Owl bank", 103680, 1.12, 51840, 24, "Owl", "Wise owls lend nuts at night and take interest."],
  ["dam", "Beaver dam", 1.24e6, 1.11, 622080, 48, "Beaver", "Water power, nut power."],
  ["firefly", "Firefly factory", 1.49e7, 1.10, 7.46e6, 96, "Firefly", "Works all night, lights included."],
  ["moon", "Moon orchard", 1.79e8, 1.09, 8.96e7, 192, "Moth", "Nuts that only ripen in moonlight."],
  ["comet", "Comet mill", 2.15e9, 1.08, 1.07e9, 384, "Fox", "Grinds stardust into hazelnuts."],
  ["portal", "Mushroom portal", 2.58e10, 1.07, 2.97e10, 768, "Stag", "Nuts from forests in other worlds."],
];
const SPEEDUPS = [10, 25, 50, 100, 200, 300, 400, 500];     // each one halves the cycle
const LAND = [[8, 0], [12, 2.5e4], [16, 5e7], [20, 1e11]];   // plots, price of that expansion
const GLOBAL = [[1e6, "Golden sacks", 2], [1e9, "Moonlit ledger", 2], [1e12, "Forest guild", 3], [1e15, "World tree", 3]];
const DECO = [   // id, name, base price, boost for every neighbouring building, art
  ["flowers", "Flowerbed", 2500, 0.15, `<ellipse cx="24" cy="36" rx="18" ry="7" fill="#6b4a2e"/><g fill="#ff9fb0"><circle cx="14" cy="30" r="4"/><circle cx="34" cy="31" r="4"/></g><g fill="#f2c94c"><circle cx="24" cy="27" r="4.5"/><circle cx="19" cy="34" r="3"/><circle cx="30" cy="35" r="3"/></g><g fill="#fffaf0"><circle cx="14" cy="30" r="1.4"/><circle cx="34" cy="31" r="1.4"/></g>`],
  ["fountain", "Fountain", 2.5e6, 0.3, `<ellipse cx="24" cy="38" rx="18" ry="6" fill="#b8b0a2"/><ellipse cx="24" cy="36" rx="14" ry="4" fill="#6fc0e8"/><rect x="21" y="20" width="6" height="16" fill="#cfc7b8"/><path d="M24 20q-8-10-14 4M24 20q8-10 14 4" stroke="#9fdcff" stroke-width="2.5" fill="none"/>`],
  ["statue", "Spencer statue", 5e9, 0.6, `<rect x="14" y="34" width="20" height="9" fill="#b8b0a2"/><path d="M13 34q1-14 11-14t11 14z" fill="#d8cfc0"/><ellipse cx="32" cy="27" rx="5" ry="4" fill="#e6ded0"/><circle cx="35" cy="26" r="1" fill="#6b6255"/><path d="M15 26l2-4 2 3 2-5 2 5 2-3 2 4" stroke="#a89f90" fill="none" stroke-width="1.5"/>`],
];

const blankPlot = () => ({k: -1, lv: 0, p: 0, d: -1});   // k = building, d = decoration
function blank() { return {v: 2, nuts: 10, total: 0, all: 0, land: 8, plots: Array.from({length: 20}, blankPlot), up: [], seeds: 0, forests: 0, t: Date.now(), inv: 0, day: "", sold: 0, gold: 0, best: 0, taps: 0}; }
function migrate(o) {   // v1 (counts of each building) → v2: one building per owned type, its level = how many she had
  const e = blank(); Object.assign(e, {nuts: Math.max(10, o.nuts || 0), all: o.all || 0, total: o.total || 0, seeds: o.seeds || 0, forests: o.forests || 0, inv: o.inv || 0, gold: o.gold || 0, best: o.best || 0, day: o.day || "", sold: o.sold || 0});
  let n = 0; B.forEach(([id], i) => { const c = (o.b || {})[id] || 0; if (c > 0 && n < 10) { const p = e.plots[n++]; p.k = i; p.lv = Math.min(400, c); } });
  e.land = n > 8 ? 12 : 8; e.migrated = true; return e;
}
function E() { const S = SP.S; if (!S.emp || S.emp.v !== 2) S.emp = S.emp && S.emp.v === 1 ? migrate(S.emp) : blank(); return S.emp; }

/* ---------- numbers ---------- */
const U = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function fmt(n) {
  if (!isFinite(n)) return "∞";
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const k = Math.min(U.length - 1, Math.floor(Math.log10(n) / 3)); if (k >= U.length - 1 && n >= 1e36) return n.toExponential(2).replace("+", "");
  const v = n / Math.pow(1000, k); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + U[k];
}
const fmtT = s => s < 1 ? s.toFixed(2) + " s" : s < 60 ? (s < 10 ? s.toFixed(1) : Math.round(s)) + " s" : s < 3600 ? Math.round(s / 60) + " min" : (s / 3600).toFixed(1) + " h";

/* ---------- economy ---------- */
const count = k => E().plots.filter((p, i) => i < E().land && p.k === k).length;
const placeCost = k => B[k][2];                                                  // each kind once
const decoCount = d => E().plots.filter((p, i) => i < E().land && p.d === d).length;
const decoCost = d => DECO[d][2] * Math.pow(5, decoCount(d));
const lvCost = (k, lv, n = 1) => { const c = B[k][2], r = B[k][3]; return c * Math.pow(r, lv) * (Math.pow(r, n) - 1) / (r - 1); };
const maxLv = (k, lv, cash) => { let n = 0; while (n < 1000 && lvCost(k, lv, n + 1) <= cash) n++; return n; };
const speedups = lv => SPEEDUPS.filter(m => lv >= m).length;
const nextSpeed = lv => SPEEDUPS.find(m => m > lv);
const cycle = p => B[p.k][5] / Math.pow(2, speedups(p.lv));
const typeMult = k => Math.pow(3, E().up.filter(u => u.startsWith(`x3:${k}:`)).length);
const globalMult = () => GLOBAL.reduce((m, [c, , x]) => E().up.includes("g" + c) ? m * x : m, 1);
function partnerBonus() { const p = NET && NET.partnerSave && NET.partnerSave.emp; return p && Date.now() - (p.t || 0) < 864e5 ? 0.10 : 0; }
const nb = i => { const r = Math.floor(i / COLS), c = i % COLS, out = []; if (c > 0) out.push(i - 1); if (c < COLS - 1) out.push(i + 1); if (r > 0) out.push(i - COLS); out.push(i + COLS); return out.filter(j => j < E().land); };
const likes = k => k === 0 ? 2 : k - 1;                                          // the stash likes the oak grove; every other one the building before it
const likeBonus = i => { const e = E(), p = e.plots[i]; if (p.k < 0) return 0; return nb(i).reduce((s, j) => { const q = e.plots[j]; return s + (q.k === likes(p.k) ? LIKE : 0) + (q.d >= 0 ? DECO[q.d][3] : 0); }, 0); };
let golden = {until: 0, x: 1};
const gold = () => Date.now() < golden.until ? golden.x : 1;
function perCycle(i) { const e = E(), p = e.plots[i]; return B[p.k][4] * p.lv * typeMult(p.k) * globalMult() * (1 + likeBonus(i)) * (1 + e.seeds * SEED_BONUS + partnerBonus()); }
const perSec = i => perCycle(i) / cycle(E().plots[i]);
function nps(noGold) { const e = E(); let s = 0; e.plots.forEach((p, i) => { if (i < e.land && p.k >= 0) s += perSec(i); }); return s * (noGold ? 1 : gold()); }   // nuts / s, every building
const seedsFor = all => Math.floor(Math.sqrt(all / 1e9));   // v2: the economy runs bigger numbers (tuned with a simulated player: first seed after ~12 min of active play)
function worth(e) { e = e || E(); return (e.nuts || 0) + (e.seeds || 0) * 1e7; }

/* ---------- the market (unchanged): price per 1 000 nuts, the same for both players (UTC hour) ---------- */
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967295; }
function price(h) {
  h = h === undefined ? Date.now() / 3.6e6 : h;
  const a = Math.floor(h), f = h - a, s = f * f * (3 - 2 * f);
  const p = k => 0.4 + 1.2 * hash(k * 7919 + 13) + (hash(k * 104729 + 7) > 0.94 ? 0.9 : 0);
  return p(a) * (1 - s) + p(a + 1) * s;
}
const dailyCap = () => 60 + 20 * Math.min(E().forests, 10);   // v0.5.4 (owner: acorns came too easily): was 150 × 2^forests a day
function today() { return new Date().toISOString().slice(0, 10); }
function soldToday() { const e = E(); if (e.day !== today()) { e.day = today(); e.sold = 0; } return e.sold; }
const investRate = () => 20 * (1 + E().seeds * SEED_BONUS) * Math.max(1, Math.sqrt(nps(true) / 5));

/* ---------- ticking: every building's cycle fills by itself and pays out ---------- */
function gain(n) { const e = E(); e.nuts += n; e.total += n; e.all += n; if (e.nuts > e.best) e.best = e.nuts; }
const pops = [];   // payouts to show over the plots
function tick(dt) {
  const e = E(), g = gold();
  e.plots.forEach((p, i) => {
    if (i >= e.land || p.k < 0) return;
    const cy = cycle(p); p.p += dt / cy;
    if (p.p >= 1) {
      const n = Math.floor(p.p), pay = perCycle(i) * n * g;
      gain(pay); if (open && (cy > 0.6 || Math.random() < 0.15)) pops.push([i, pay, Date.now()]);
      p.p -= n;
    }
  });
}
function offline() {
  const e = E(), dt = Math.min(OFFLINE_CAP, Math.max(0, (Date.now() - (e.t || Date.now())) / 1000));
  if (dt > 60) { const n = nps(true) * dt * OFFLINE_RATE; if (n >= 1) { gain(n); awayN += n; showAway(); } }
  e.t = Date.now();
}
// v0.5.6 (owner: "not on the home screen, it gets in the way of update notifications"): the nuts gathered while away
// are told inside the Empire, the next time it's opened
let awayN = 0;
function showAway() {
  const box = $("#em-away"); if (!box || awayN < 1) return;
  box.textContent = `While you were away, your clearing gathered ${fmt(awayN)} nuts.`; box.hidden = false; awayN = 0;
  clearTimeout(showAway.t); showAway.t = setTimeout(() => { if (box.isConnected) box.animate([{opacity: 1}, {opacity: 0}], {duration: 400}).onfinish = () => { box.hidden = true; }; }, 8000);
}
let last = Date.now();
setInterval(() => {
  const e = E(), now = Date.now(), dt = Math.min(5, (now - last) / 1000); last = now;
  if (!document.hidden) { tick(dt); e.t = now; }
  if (open) paint();
}, 100);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { offline(); last = Date.now(); } else { E().t = Date.now(); SP.save(); } });
offline();
if (NET) NET.on("cloud", () => offline());

/* ---------- golden hazelnuts (only while the Empire is open) ---------- */
let goldT = 0, goldEl = null;
function maybeGold() {
  if (!open || goldEl || Date.now() < goldT) return;
  goldT = Date.now() + 90000 + Math.random() * 150000;
  const box = $("#em-field"); if (!box) return;
  goldEl = document.createElement("button"); goldEl.className = "em-gold"; goldEl.setAttribute("aria-label", "Golden hazelnut");
  goldEl.innerHTML = SP.ico("i-hazel"); goldEl.style.left = (8 + Math.random() * 74) + "%"; goldEl.style.top = (8 + Math.random() * 70) + "%";
  goldEl.onclick = ev => {
    ev.stopPropagation(); const e = E(); e.gold++;
    if (Math.random() < 0.5) { golden = {until: Date.now() + 30000, x: 7}; SP.toast("Golden hazelnut! ×7 nuts for 30 seconds."); }
    else { const n = Math.max(nps(true) * 900, 50 + e.plots.reduce((s, p, i) => s + (p.k >= 0 ? perCycle(i) : 0), 0) * 3); gain(n); SP.toast(`Golden hazelnut! +${fmt(n)} nuts.`); }
    SP.SND.level(); goldEl.remove(); goldEl = null; SP.save();
  };
  box.appendChild(goldEl); setTimeout(() => { if (goldEl) { goldEl.remove(); goldEl = null; } }, 11000);
}

/* ---------- building art (48×48) ---------- */
const ART = [
  `<path d="M14 44V22q0-10 10-10t10 10v22z" fill="#8a5a33"/><ellipse cx="24" cy="27" rx="5" ry="6" fill="#3b2a1c"/><path d="M33 40q10-4 8-16-6 4-6 10" fill="#d9822b"/><circle cx="24" cy="12" r="11" fill="#5c8a3a"/><circle cx="16" cy="16" r="7" fill="#6f9b45"/><circle cx="32" cy="15" r="7" fill="#6f9b45"/>`,
  `<ellipse cx="24" cy="38" rx="20" ry="9" fill="#8a6a45"/><ellipse cx="24" cy="36" rx="16" ry="11" fill="#a7835c"/><ellipse cx="24" cy="38" rx="7" ry="6" fill="#2a1c12"/><path d="M15 27l3-5 3 4 3-6 3 6 3-4 3 5" fill="none" stroke="#5a3d24" stroke-width="2"/>`,
  `<rect x="21" y="26" width="6" height="18" rx="2" fill="#6b4a2e"/><circle cx="24" cy="18" r="13" fill="#4f7a2c"/><circle cx="14" cy="22" r="8" fill="#5f8a34"/><circle cx="34" cy="22" r="8" fill="#5f8a34"/><circle cx="19" cy="15" r="2.4" fill="#c98a3c"/><circle cx="29" cy="20" r="2.4" fill="#c98a3c"/>`,
  `<rect x="13" y="30" width="5" height="12" fill="#f3ead8"/><path d="M6 31q2-11 9-11t9 11z" fill="#d23a2c"/><circle cx="11" cy="26" r="1.6" fill="#fff"/><rect x="29" y="25" width="6" height="17" fill="#f3ead8"/><path d="M21 26q3-14 11-14t11 14z" fill="#e0533a"/><circle cx="28" cy="19" r="2" fill="#fff"/><circle cx="35" cy="21" r="1.6" fill="#fff"/>`,
  `<rect x="10" y="34" width="28" height="10" rx="2" fill="#8a5a33"/><ellipse cx="24" cy="24" rx="10" ry="12" fill="#a7835c"/><circle cx="20" cy="21" r="3.6" fill="#fff"/><circle cx="28" cy="21" r="3.6" fill="#fff"/><circle cx="20" cy="21" r="1.7" fill="#1d1712"/><circle cx="28" cy="21" r="1.7" fill="#1d1712"/><path d="M22 26l2 3 2-3z" fill="#e8b830"/><circle cx="38" cy="30" r="4" fill="#f2c94c"/>`,
  `<rect x="2" y="36" width="44" height="8" fill="#5aa0d8"/><rect x="6" y="20" width="36" height="5" rx="2.5" fill="#8a5a33"/><rect x="4" y="26" width="40" height="5" rx="2.5" fill="#7a4e2c"/><rect x="7" y="32" width="34" height="5" rx="2.5" fill="#8a5a33"/><path d="M8 40q4-2 8 0t8 0 8 0 8 0" stroke="#cde9ff" fill="none" stroke-width="1.5"/>`,
  `<rect x="14" y="14" width="20" height="28" rx="5" fill="#cfe8f0" opacity=".55" stroke="#8fb4c0" stroke-width="2"/><rect x="16" y="10" width="16" height="5" rx="1.5" fill="#8a5a33"/><circle cx="21" cy="24" r="2.6" fill="#ffe36a"/><circle cx="28" cy="31" r="2.4" fill="#ffe36a"/><circle cx="23" cy="36" r="2" fill="#fff3a8"/><circle cx="24" cy="28" r="9" fill="#ffe36a" opacity=".18"/>`,
  `<circle cx="32" cy="12" r="7" fill="#f6f0d2"/><circle cx="35" cy="10" r="6" fill="#2a3560"/><rect x="21" y="28" width="5" height="16" fill="#6b4a2e"/><circle cx="23" cy="24" r="11" fill="#5b6fb0"/><circle cx="18" cy="22" r="2.2" fill="#e8e3ff"/><circle cx="27" cy="27" r="2.2" fill="#e8e3ff"/>`,
  `<rect x="20" y="20" width="8" height="24" fill="#d8cfc0"/><path d="M18 20h12l-6-8z" fill="#8a5a33"/><g transform="translate(24 20)"><rect x="-1" y="-16" width="2" height="16" fill="#f1ecdd"/><rect x="-16" y="-1" width="16" height="2" fill="#f1ecdd"/><rect x="-1" y="0" width="2" height="16" fill="#f1ecdd"/><rect x="0" y="-1" width="16" height="2" fill="#f1ecdd"/></g><path d="M38 6l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" fill="#ffe36a"/>`,
  `<ellipse cx="24" cy="26" rx="15" ry="18" fill="none" stroke="#b46cff" stroke-width="5"/><ellipse cx="24" cy="26" rx="10" ry="13" fill="#2a1840"/><ellipse cx="24" cy="26" rx="6" ry="8" fill="#6fd0ff" opacity=".6"/><circle cx="20" cy="22" r="1.5" fill="#fff"/><circle cx="27" cy="30" r="1.2" fill="#fff"/>`,
];
const art = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ART[k]}</svg>`;

/* ---------- UI ---------- */
const css = document.createElement("style");
css.textContent = `
.em-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin:4px 0 8px}
.em-top b{font:600 30px Fredoka,Nunito,sans-serif;line-height:1}.em-top small{color:var(--soft)}
#em-field{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px;border-radius:22px;background:radial-gradient(circle at 50% 0%,#8bb04a,#5f7a2c 70%,#4a6223);margin-bottom:10px}
.em-plot{position:relative;aspect-ratio:1;border-radius:16px;padding:0;min-height:0;background:#6f9b45;box-shadow:inset 0 -4px 0 #0002;overflow:hidden;display:grid;place-items:center;touch-action:manipulation}
.em-plot svg{width:72%;height:72%;margin-bottom:10%}.em-plot.empty{background:#7da84a;border:2px dashed #ffffff55}.em-plot.empty::after{content:"+";font:600 26px Fredoka,sans-serif;color:#ffffffaa}
.em-plot.deco{background:#86b052}.em-plot.locked{background:#4a6223;opacity:.75;font-size:11px;color:#f1ecdd;line-height:1.15;text-align:center}.em-plot.sel{box-shadow:inset 0 0 0 3px #fff3b0,0 0 0 2px #e8b830}
.em-plot .lv{position:absolute;left:5px;top:4px;font:600 11px Fredoka,sans-serif;color:#fff;text-shadow:0 1px 2px #0008}
.em-plot .bar{position:absolute;left:6px;right:6px;bottom:6px;height:7px;border-radius:4px;background:#0005;overflow:hidden}.em-plot .bar i{display:block;height:100%;background:#ffd84a;border-radius:4px}
.em-plot .bar.auto i{background:repeating-linear-gradient(90deg,#ffd84a 0 6px,#ffb03a 6px 12px);animation:emRun .5s linear infinite;background-size:24px 100%}@keyframes emRun{to{background-position:24px 0}}
.em-plot .mg{position:absolute;right:4px;top:3px;font-size:13px}.em-plot .lk{position:absolute;right:4px;bottom:15px;font:600 10px Fredoka,sans-serif;color:#fff3b0;text-shadow:0 1px 2px #000a}
.em-plot:not(.empty):not(.locked):active svg{transform:scale(.92)}
.em-pop{position:absolute;pointer-events:none;font:600 14px Fredoka,sans-serif;color:#fffbe8;text-shadow:0 2px 2px #0008;animation:emPop .9s ease-out forwards;z-index:2}
@keyframes emPop{to{transform:translateY(-40px);opacity:0}}
.em-gold{position:absolute;width:54px;height:54px;min-height:0;padding:0;border-radius:50%;background:#f2c63288;animation:emGold 1.2s ease-in-out infinite alternate;z-index:3}
.em-gold svg{width:40px;height:40px;filter:drop-shadow(0 0 6px #ffd84a)}@keyframes emGold{to{transform:scale(1.18) rotate(12deg)}}
.em-tabs{display:flex;gap:6px;margin:0 0 10px}.em-tabs button{flex:1;padding:0 6px;font-weight:600}.em-tabs button.on{background:var(--red);color:#fff}
.em-panel{border-radius:18px;background:var(--btn);padding:12px;margin-bottom:10px}.em-panel h4{margin:0;font-size:17px;font-weight:600;display:flex;gap:8px;align-items:center}.em-panel h4 svg{width:34px;height:34px}
.em-panel small{color:var(--soft)}.em-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0;font-size:13px}.em-stats div{background:var(--panel);border-radius:10px;padding:6px 8px}.em-stats b{display:block;font-size:15px}
.em-act{display:flex;gap:6px;flex-wrap:wrap}.em-act button{flex:1 1 30%;font-weight:600;font-size:14px;padding:6px 8px}.em-act button.go{background:var(--red);color:#fff}.em-act button:disabled{opacity:.35}
.em-b{display:grid;grid-template-columns:44px 1fr auto;gap:2px 10px;align-items:center;padding:8px 10px;border-radius:14px;background:var(--panel);margin-top:6px}
.em-b svg{width:42px;height:42px;grid-row:1/3}.em-b b{font-weight:600}.em-b small{color:var(--soft);grid-column:2}.em-b button{grid-row:1/3;grid-column:3;background:var(--red);color:#fff;font-weight:600;min-width:70px}.em-b button:disabled{opacity:.35}
.em-b.dim{opacity:.5}.em-q{display:flex;gap:6px;margin:6px 0}.em-q button{flex:1;min-height:36px;font-size:13px}.em-q button.on{outline:2px solid var(--red)}
.em-chart{width:100%;height:90px;border-radius:14px;background:var(--btn)}
.em-away{background:var(--btn);border-radius:14px;padding:8px 12px;font-size:14px;margin:4px 0 8px}
`;
document.head.appendChild(css);

let open = false, tab = "clearing", qty = 1, sel = -1, painted = 0;
function sheet() {
  open = true; const e = E(); offline();
  if (e.migrated) { delete e.migrated; setTimeout(() => SP.toast("Your Hazelnut Empire moved to a new clearing: your buildings are placed and all of them work by themselves."), 600); }
  SP.openSheet(SP.head("Hazelnut Empire", "Every building works by itself. Tap one to lend a paw, level them up, and place them so neighbours help each other.") + `
  <div id="em-away" class="em-away" hidden></div>
  <div class="em-top"><div><small>hazelnuts</small><br><b id="em-nuts" style="display:inline-flex;align-items:center;gap:4px">0</b></div><div style="text-align:right"><small id="em-nps"></small><br><small id="em-seeds"></small></div></div>
  <div class="em-tabs">${["clearing", "upgrades", "market", "forest"].map(t => `<button data-t="${t}" class="${t === tab ? "on" : ""}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>
  <div id="em-body"></div>`);
  SP.sheet.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; SP.sheet.querySelectorAll("[data-t]").forEach(x => x.classList.toggle("on", x === b)); paint(true); });
  goldT = Math.min(goldT, Date.now() + 20000 + Math.random() * 40000);
  paint(true); showAway();
  const watch = setInterval(() => { if (!SP.sheet.classList.contains("on") || !$("#em-nuts")) { open = false; clearInterval(watch); SP.save(); } }, 500);
}
function plotHtml(i) {
  const e = E(), p = e.plots[i];
  if (i >= e.land) { const nx = LAND.find(([n]) => n > e.land); const first = nx && i === e.land; return first ? `<button class="em-plot locked" data-land="1">buy land<br>${fmt(nx[1])}</button>` : `<div class="em-plot locked"></div>`; }
  if (p.d >= 0) return `<button class="em-plot deco ${sel === i ? "sel" : ""}" data-p="${i}" aria-label="${DECO[p.d][1]}"><svg viewBox="0 0 48 48">${DECO[p.d][4]}</svg><span class="lk">+${Math.round(DECO[p.d][3] * 100)}% around</span></button>`;
  if (p.k < 0) return `<button class="em-plot empty ${sel === i ? "sel" : ""}" data-p="${i}" aria-label="Empty plot"></button>`;
  const lb = likeBonus(i), auto = cycle(p) < 0.5;
  return `<button class="em-plot ${sel === i ? "sel" : ""}" data-p="${i}" aria-label="${B[p.k][1]} level ${p.lv}">${art(p.k)}<span class="lv">${p.lv}</span>${lb ? `<span class="lk">+${Math.round(lb * 100)}%</span>` : ""}
    <span class="bar ${auto ? "auto" : ""}"><i style="width:${auto ? 100 : Math.min(100, p.p * 100)}%"></i></span></button>`;
}
function panelHtml() {
  const e = E();
  if (sel < 0 || sel >= e.land) return `<div class="em-panel"><small>Tap an empty plot (+) to build. Buildings work by themselves; tap one to lend a paw (its cycle jumps ahead) and to level it up here.</small></div>`;
  const p = e.plots[sel];
  if (p.d >= 0) return `<div class="em-panel"><h4><svg viewBox="0 0 48 48">${DECO[p.d][4]}</svg>${DECO[p.d][1]}</h4><small>Every building next to it (left, right, up, down) makes +${Math.round(DECO[p.d][3] * 100)} % nuts.</small>
    <div class="em-act" style="margin-top:8px"><button data-sell="1">Clear plot</button></div></div>`;
  if (p.k < 0) {   // the build list: each kind once, the next kind opens when the one before it stands; decorations for free plots
    const placed = k => e.plots.some((q, j) => j < e.land && q.k === k);
    let h = `<div class="em-panel"><h4>Build on this plot</h4>`;
    B.forEach((b, k) => { if (placed(k) || (k > 0 && !placed(k - 1))) return; const c = placeCost(k);
      h += `<div class="em-b ${c > e.nuts ? "dim" : ""}">${art(k)}<b>${b[1]}</b><small>${fmt(b[4])} nuts every ${fmtT(b[5])} · likes ${B[likes(k)][1].toLowerCase()} next to it</small><button data-build="${k}" ${c > e.nuts ? "disabled" : ""}>${fmt(c)}</button></div>`; });
    DECO.forEach((d, j) => { if (e.all < d[2] * 0.2) return; const c = decoCost(j);
      h += `<div class="em-b ${c > e.nuts ? "dim" : ""}"><svg viewBox="0 0 48 48">${d[4]}</svg><b>${d[1]}</b><small>decoration: +${Math.round(d[3] * 100)} % for every building next to it</small><button data-deco="${j}" ${c > e.nuts ? "disabled" : ""}>${fmt(c)}</button></div>`; });
    return h + `</div>`;
  }
  const b = B[p.k], n = qty === "max" ? Math.max(1, maxLv(p.k, p.lv, e.nuts)) : qty, c = lvCost(p.k, p.lv, n), ns = nextSpeed(p.lv), lb = likeBonus(sel);
  return `<div class="em-panel"><h4>${art(p.k)}${b[1]} <small>· level ${p.lv}</small></h4>
    <div class="em-stats"><div>per cycle<b>${fmt(perCycle(sel))}</b></div><div>cycle<b>${fmtT(cycle(p))}</b></div><div>per second<b>${fmt(perSec(sel))}</b></div></div>
    <small>${b[6]}s work here by themselves. ${ns ? `At level ${ns} it gets twice as fast. ` : ""}Likes ${B[likes(p.k)][1].toLowerCase()} next to it (+20 % each)${lb ? `: now +${Math.round(lb * 100)} %` : ""}.</small>
    <div class="em-q">${[1, 10, 25, "max"].map(q => `<button data-q="${q}" class="${q === qty ? "on" : ""}">×${q}</button>`).join("")}</div>
    <div class="em-act"><button class="go" data-lv="${n}" ${c > e.nuts ? "disabled" : ""}>Level +${n} · ${fmt(c)}</button>
    <button data-sell="1">Clear plot</button></div></div>`;
}
function paint(full) {
  const e = E(), el = $("#em-nuts"); if (!el) return;
  el.innerHTML = `<svg width="18" height="18" aria-hidden="true"><use href="#i-hazel"/></svg>${fmt(e.nuts)}`;
  const gx = Date.now() < golden.until ? ` · ×${golden.x}!` : "";
  $("#em-nps").textContent = `${fmt(nps())} nuts/s${gx}`;
  $("#em-seeds").textContent = (e.seeds ? `${e.seeds} oak seeds (+${Math.round(e.seeds * SEED_BONUS * 100)} %)` : "") + (partnerBonus() ? ` · trade route +10 %` : "");
  maybeGold();
  const body = $("#em-body"); if (!body) return;
  if (tab === "clearing" && !full && $("#em-field")) {   // light update: bars, levels, idle state; payouts pop
    e.plots.forEach((p, i) => { const t = SP.sheet.querySelector(`[data-p="${i}"] .bar i`); if (t && cycle(p) >= 0.5) t.style.width = Math.min(100, p.p * 100) + "%"; });
    while (pops.length) { const [i, pay, at] = pops.shift(); if (Date.now() - at > 600) continue; const pb = SP.sheet.querySelector(`[data-p="${i}"]`), f = $("#em-field"); if (!pb || !f) continue;
      const r = pb.getBoundingClientRect(), R = f.getBoundingClientRect(), d = document.createElement("div"); d.className = "em-pop"; d.textContent = "+" + fmt(pay); d.style.left = (r.left - R.left + 6) + "px"; d.style.top = (r.top - R.top + 4) + "px"; f.appendChild(d); setTimeout(() => d.remove(), 900); }
    if (Date.now() - painted > 700) { painted = Date.now(); const pn = $("#em-panel-wrap"); if (pn) { pn.innerHTML = panelHtml(); wire(); } }
    return;
  }
  if (!full && Date.now() - painted < 700) return; painted = Date.now();
  const keep = body.scrollTop;
  if (tab === "clearing") body.innerHTML = `<div id="em-field">${Array.from({length: Math.min(20, e.land + (e.land < 20 ? COLS : 0))}, (_, i) => plotHtml(i)).join("")}</div><div id="em-panel-wrap">${panelHtml()}</div>`;
  else if (tab === "upgrades") body.innerHTML = upTab();
  else if (tab === "market") body.innerHTML = marketTab();
  else body.innerHTML = forestTab();
  body.scrollTop = keep; wire();
}
function upTab() {
  const e = E(); let h = "<p>Upgrades multiply a kind of building everywhere on your clearing.</p>", any = false;
  B.forEach((b, k) => { if (!count(k)) return; for (let j = 0; j < 3; j++) { const id = `x3:${k}:${j}`; if (e.up.includes(id)) continue; const c = b[4] * Math.pow(100, j + 2); any = true;
    h += `<div class="em-b">${art(k)}<b>${b[1]} ×3</b><small>every ${b[1].toLowerCase()} makes 3× the nuts</small><button data-up="${id}" data-c="${c}" ${c > e.nuts ? "disabled" : ""}>${fmt(c)}</button></div>`; break; } });
  GLOBAL.forEach(([c, n, x]) => { if (e.up.includes("g" + c) || e.all < c / 20) return; any = true;
    h += `<div class="em-b"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="#e8b830"/><text x="24" y="30" text-anchor="middle" font-size="16" fill="#5a3d24" font-weight="700">×${x}</text></svg><b>${n}</b><small>all buildings ×${x}</small><button data-up="g${c}" data-c="${c}" ${c > e.nuts ? "disabled" : ""}>${fmt(c)}</button></div>`; });
  return any ? h : h + "<p><small>Build something first.</small></p>";
}
function marketTab() {
  const e = E(), p = price(), cap = dailyCap(), left = Math.max(0, cap - soldToday());
  const next = [1, 2, 3, 4, 5, 6].map(k => price(Date.now() / 3.6e6 + k));
  const trend = next[2] > p * 1.08 ? "rising" : next[2] < p * 0.92 ? "falling" : "steady";
  const canNuts = Math.min(e.nuts, left / p * 1000), canAcorns = Math.floor(canNuts / 1000 * p);
  return `<p>The Nut Market buys your hazelnuts for <b>acorns</b>, the money for snacks and the wardrobe. The price changes every hour and is <b>the same for both of you</b>: sell when it's high.</p>
  <canvas class="em-chart" id="em-chart"></canvas>
  <p style="margin:8px 0">Now: <b>${p.toFixed(2)} acorns</b> per 1K nuts (${trend}). You can sell ${fmt(left)} more acorns' worth today (limit ${fmt(cap)}, doubles with every new forest).</p>
  <div class="row"><button id="em-sell" style="background:var(--red);color:#fff" ${canAcorns < 1 ? "disabled" : ""}>Sell for ${fmt(canAcorns)} acorns</button>
  <button id="em-sell-half" ${canAcorns < 2 ? "disabled" : ""}>Sell half</button></div>
  <h3>Invest acorns</h3><p>Turn acorns into nuts: 1 acorn = ${fmt(investRate())} nuts. You have ${SP.S.acorns} acorns.</p>
  <div class="row"><button data-inv="10" ${SP.S.acorns < 10 ? "disabled" : ""}>10</button><button data-inv="50" ${SP.S.acorns < 50 ? "disabled" : ""}>50</button><button data-inv="all" ${SP.S.acorns < 1 ? "disabled" : ""}>all</button></div>`;
}
function forestTab() {
  const e = E(), get = seedsFor(e.all) - e.seeds, p = NET && NET.partnerSave && NET.partnerSave.emp;
  return `<p>Plant a new forest: your clearing, upgrades and nuts go, but you keep <b>Oak Seeds</b>. Every seed gives +${SEED_BONUS * 100} % nuts forever,
  and every new forest doubles your daily market limit.</p>
  <p>All-time nuts: ${fmt(e.all)} · seeds now: ${e.seeds} · forests planted: ${e.forests}</p>
  <div class="row"><button id="em-plant" style="background:var(--red);color:#fff" ${get < 1 ? "disabled" : ""}>${get < 1 ? `Next seed at ${fmt(Math.pow(e.seeds + 1, 2) * 1e9)} all-time nuts` : `Plant a new forest: +${get} seeds`}</button></div>
  <h3>Empires</h3>
  <p>You: worth ${fmt(worth(e))} · ${fmt(nps(true))}/s · ${e.forests} forests${p ? `<br>${SP.esc(NET.name(NET.partner))}: worth ${fmt(worth(p))} · ${p.forests || 0} forests · ${Date.now() - (p.t || 0) < 864e5 ? "trade route open (+10 % for both)" : "not played today"}` : ""}</p>`;
}
function wire() {
  const e = E(), S = SP.S, q = s => SP.sheet.querySelectorAll(s);
  q("[data-p]").forEach(b => b.onclick = () => {
    const i = +b.dataset.p, p = e.plots[i];
    if (p.k >= 0 && cycle(p) >= 0.5) { p.p += 0.25; e.taps++; SP.tone(520 + p.k * 40, 780, .05, "triangle", .05); tick(0); }   // lend a paw: a quarter cycle ahead
    if (sel !== i) { sel = i; paint(true); } else paint();
  });
  q("[data-land]").forEach(b => b.onclick = () => { const nx = LAND.find(([n]) => n > e.land); if (!nx || nx[1] > e.nuts) return SP.toast(`More land costs ${fmt(nx ? nx[1] : 0)} nuts.`); e.nuts -= nx[1]; e.land = nx[0]; SP.SND.level(); SP.toast("New land! Four more plots."); SP.save(); paint(true); });
  q("[data-build]").forEach(b => b.onclick = () => { const k = +b.dataset.build, c = placeCost(k); if (c > e.nuts || sel < 0) return; e.nuts -= c; Object.assign(e.plots[sel], {k, lv: 1, p: 0}); SP.SND.coin(); SP.save(); paint(true); });
  q("[data-deco]").forEach(b => b.onclick = () => { const j = +b.dataset.deco, c = decoCost(j); if (c > e.nuts || sel < 0) return; e.nuts -= c; Object.assign(e.plots[sel], blankPlot(), {d: j}); SP.SND.coin(); SP.save(); paint(true); });
  q("[data-q]").forEach(b => b.onclick = () => { qty = b.dataset.q === "max" ? "max" : +b.dataset.q; paint(true); });
  q("[data-lv]").forEach(b => b.onclick = () => { const p = e.plots[sel], n = +b.dataset.lv, c = lvCost(p.k, p.lv, n); if (c > e.nuts) return; const before = speedups(p.lv); e.nuts -= c; p.lv += n;
    if (speedups(p.lv) > before) { SP.SND.level(); SP.toast(`${B[p.k][1]} is twice as fast now!`); } else SP.SND.coin(); SP.save(); paint(true); });
  q("[data-sell]").forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again (no refund)"; return; } e.plots[sel] = blankPlot(); SP.save(); paint(true); });
  q("[data-up]").forEach(b => b.onclick = () => { const c = +b.dataset.c; if (c > e.nuts) return; e.nuts -= c; e.up.push(b.dataset.up); SP.SND.level(); SP.save(); paint(true); });
  q("[data-inv]").forEach(b => b.onclick = () => {
    const a = b.dataset.inv === "all" ? S.acorns : Math.min(S.acorns, +b.dataset.inv); if (a < 1) return;
    S.acorns -= a; e.inv += a; gain(a * investRate()); SP.SND.coin(); SP.save(); SP.render(); paint(true);
  });
  const sell = frac => {
    const p = price(), left = Math.max(0, dailyCap() - soldToday()), nuts = Math.min(e.nuts * frac, left / p * 1000), ac = Math.floor(nuts / 1000 * p);
    if (ac < 1) return; e.nuts -= ac / p * 1000; e.sold += ac; S.acorns += ac; SP.SND.coin(); SP.toast(`Sold nuts for ${ac} acorns.`); SP.save(); SP.render(); paint(true);
  };
  const s1 = $("#em-sell"), s2 = $("#em-sell-half"); if (s1) s1.onclick = () => sell(1); if (s2) s2.onclick = () => sell(0.5);
  const pl = $("#em-plant"); if (pl) pl.onclick = () => {
    if (!pl.dataset.sure) { pl.dataset.sure = 1; pl.textContent = "Tap again: plant a new forest"; return; }
    const get = seedsFor(e.all) - e.seeds; if (get < 1) return;
    const keep = {seeds: e.seeds + get, forests: e.forests + 1, all: e.all, inv: e.inv, gold: e.gold, day: e.day, sold: e.sold, taps: e.taps, best: e.best};
    S.emp = Object.assign(blank(), keep, {nuts: 10 * (1 + keep.seeds)}); sel = -1; SP.SND.level(); SP.toast(`A new forest! ${keep.seeds} oak seeds now.`); SP.save(); paint(true);
  };
  const cv = $("#em-chart"); if (cv) chart(cv);
}
function chart(cv) {
  const [c, w, h] = SP.fitCanvas(cv), now = Date.now() / 3.6e6, pts = [];
  for (let k = -24; k <= 6; k += 0.25) pts.push([k, price(now + k)]);
  const X = k => (k + 24) / 30 * (w - 16) + 8, Y = p => h - 10 - (p - 0.3) / 2.1 * (h - 20);
  c.strokeStyle = "#6b4a2e55"; c.lineWidth = 1; c.beginPath(); c.moveTo(X(0), 4); c.lineTo(X(0), h - 4); c.stroke();
  c.strokeStyle = "#d23a2c"; c.lineWidth = 2.5; c.beginPath(); pts.forEach(([k, p], i) => { if (k > 0) return; i ? c.lineTo(X(k), Y(p)) : c.moveTo(X(k), Y(p)); }); c.stroke();
  c.setLineDash([4, 4]); c.strokeStyle = "#d23a2c88"; c.beginPath(); pts.filter(([k]) => k >= 0).forEach(([k, p], i) => i ? c.lineTo(X(k), Y(p)) : c.moveTo(X(k), Y(p))); c.stroke(); c.setLineDash([]);
  c.fillStyle = "#6b4a2e"; c.font = "11px Nunito,sans-serif"; c.fillText("24 h ago", 8, 12); c.textAlign = "right"; c.fillText("forecast", w - 8, 12);
}

window.SPENCER_EMPIRE = {E, nps, worth, fmt, price, B, perCycle, cycle, lvCost, placeCost, likeBonus, tick, migrate};
SP.EXT.empire = {open: sheet, title: "Hazelnut Empire"};
SP.section({title: "Hazelnut Empire", sleepOk: true, note: () => "Build a forest business, trade nuts for acorns, out-grow each other.",
  items: () => [{id: "empire", name: "Hazelnut Empire", icon: "i-hazel", sub: () => `${fmt(nps())} nuts/s`}]});
})();
