/* ============================================================================================================
   empire.js – Acorn Empire: a forest tycoon with its own currency (nuts).
   Buy buildings that gather nuts, double them with upgrades, keep earning while the app is closed (12 h, half speed),
   plant a new forest for permanent Oak Seeds (+4 % each), catch golden acorns, and trade nuts back to acorns on the
   Nut Market. The market price follows the clock (UTC hour), so it is the same for both of you: sell at the right time.
   State lives in S.emp and travels with the cloud save; the partner sees your Empire's worth.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const OFFLINE_CAP = 12 * 3600, OFFLINE_RATE = 0.5, SEED_BONUS = 0.04;

const B = [   // id, name, base cost, base nuts/s, blurb
  ["stash", "Squirrel stash", 15, 0.1, "A squirrel who hides nuts and sometimes remembers where."],
  ["burrow", "Hedgehog burrow", 100, 1, "Little hoglets on a night shift."],
  ["grove", "Oak grove", 1100, 8, "Trees that grow acorns. The classic."],
  ["shroom", "Mushroom farm", 12000, 47, "Glowing caps that trade spores for nuts."],
  ["owl", "Owl bank", 130000, 260, "Wise owls lend nuts at night and take interest."],
  ["dam", "Beaver dam", 1.4e6, 1400, "Water power, nut power."],
  ["firefly", "Firefly factory", 2e7, 7800, "Works all night, lights included."],
  ["moon", "Moon orchard", 3.3e8, 44000, "Nuts that only ripen in moonlight."],
  ["comet", "Comet mill", 5.1e9, 260000, "Grinds stardust into hazelnuts."],
  ["portal", "Mushroom portal", 7.5e10, 1.6e6, "Nuts from forests in other worlds."],
];
const MILESTONES = [10, 25, 50, 100, 150, 200, 300];
const TAPUPS = [[500, "Sharper claws", 0.01], [5e4, "Golden gloves", 0.02], [5e6, "Nut radar", 0.03], [5e8, "Forest whisper", 0.05]];

function blank() { return {v: 1, nuts: 50, total: 0, all: 0, b: {}, up: [], seeds: 0, forests: 0, t: Date.now(), taps: 0, inv: 0, day: "", sold: 0, gold: 0, best: 0}; }
function E() { const S = SP.S; if (!S.emp || S.emp.v !== 1) S.emp = blank(); return S.emp; }

/* ---------- numbers ---------- */
const U = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function fmt(n) {
  if (!isFinite(n)) return "∞";
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const k = Math.min(U.length - 1, Math.floor(Math.log10(n) / 3)); if (k >= U.length - 1 && n >= 1e36) return n.toExponential(2).replace("+", "");
  const v = n / Math.pow(1000, k); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + U[k];
}

/* ---------- economy ---------- */
const cost = (i, owned, n = 1) => { const b = B[i][2], r = 1.15; return b * Math.pow(r, owned) * (Math.pow(r, n) - 1) / (r - 1); };
function maxBuy(i) { const e = E(), o = e.b[B[i][0]] || 0; let n = 0; while (n < 500 && cost(i, o, n + 1) <= e.nuts) n++; return n; }
function upgradesFor(i) {   // one x2 per milestone
  return MILESTONES.map((m, k) => ({id: `${B[i][0]}${m}`, i, m, name: `${B[i][1]} ×2`, cost: B[i][2] * 10 * Math.pow(6, k) * (k ? 2 : 1), need: m}));
}
function mult(i) { const e = E(); return Math.pow(2, MILESTONES.filter(m => e.up.includes(`${B[i][0]}${m}`)).length); }
function partnerBonus() {   // "trade route": +10 % while your partner's empire was played in the last 24 h
  const p = NET && NET.partnerSave && NET.partnerSave.emp; return p && Date.now() - (p.t || 0) < 864e5 ? 0.10 : 0;
}
let golden = {until: 0, x: 1};
function nps(noGold) {
  const e = E(); let s = 0;
  B.forEach((b, i) => { s += (e.b[b[0]] || 0) * b[3] * mult(i); });
  s *= 1 + e.seeds * SEED_BONUS + partnerBonus();
  if (!noGold && Date.now() < golden.until) s *= golden.x;
  return s;
}
function tapPower() { const e = E(); let f = 0; TAPUPS.forEach(([c, n, p]) => { if (e.up.includes("tap" + c)) f += p; }); return Math.max(1, 1 + nps() * f) * (1 + e.seeds * SEED_BONUS); }
const seedsFor = all => Math.floor(Math.sqrt(all / 1e7));
function worth(e) { e = e || E(); return e.nuts + e.seeds * 1e7; }

/* ---------- the market: price per 1 000 nuts, the same for both players (UTC hour) ---------- */
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967295; }
function price(h) {   // smooth random walk between hours: 0.4 .. 1.8 acorns per 1K nuts, sometimes a spike
  h = h === undefined ? Date.now() / 3.6e6 : h;
  const a = Math.floor(h), f = h - a, s = f * f * (3 - 2 * f);
  const p = k => 0.4 + 1.2 * hash(k * 7919 + 13) + (hash(k * 104729 + 7) > 0.94 ? 0.9 : 0);
  return p(a) * (1 - s) + p(a + 1) * s;
}
const dailyCap = () => Math.round(150 * Math.pow(2, Math.min(E().forests, 12)));    // doubles with every forest you plant
function today() { return new Date().toISOString().slice(0, 10); }
function soldToday() { const e = E(); if (e.day !== today()) { e.day = today(); e.sold = 0; } return e.sold; }

/* ---------- ticking (always, also when the sheet is closed) ---------- */
function gain(n) { const e = E(); e.nuts += n; e.total += n; e.all += n; if (e.nuts > e.best) e.best = e.nuts; }
function offline() {
  const e = E(), dt = Math.min(OFFLINE_CAP, Math.max(0, (Date.now() - (e.t || Date.now())) / 1000));
  if (dt > 60) { const n = nps(true) * dt * OFFLINE_RATE; if (n >= 1) { gain(n); setTimeout(() => SP.toast(`While you were away, your Acorn Empire gathered ${fmt(n)} nuts.`), 1800); } }
  e.t = Date.now();
}
let last = Date.now();
setInterval(() => {
  const e = E(), now = Date.now(), dt = Math.min(5, (now - last) / 1000); last = now;
  if (!document.hidden) { gain(nps() * dt); e.t = now; }
  if (open) paint();
}, 250);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { offline(); last = Date.now(); } else { E().t = Date.now(); SP.save(); } });
offline();
if (NET) NET.on("cloud", () => offline());

/* ---------- golden acorns (only while the Empire is open) ---------- */
let goldT = 0, goldEl = null;
function maybeGold() {
  if (!open || goldEl || Date.now() < goldT) return;
  goldT = Date.now() + 90000 + Math.random() * 150000;
  const box = $("#em-field"); if (!box) return;
  goldEl = document.createElement("button"); goldEl.className = "em-gold"; goldEl.setAttribute("aria-label", "Golden acorn");
  goldEl.innerHTML = SP.ico("i-acorn"); goldEl.style.left = (10 + Math.random() * 70) + "%"; goldEl.style.top = (10 + Math.random() * 60) + "%";
  goldEl.onclick = () => {
    const e = E(); e.gold++;
    if (Math.random() < 0.5) { golden = {until: Date.now() + 30000, x: 7}; SP.toast("Golden acorn! ×7 nuts for 30 seconds."); }
    else { const n = Math.max(nps(true) * 900, 25 * tapPower()); gain(n); SP.toast(`Golden acorn! +${fmt(n)} nuts.`); }
    SP.SND.level(); goldEl.remove(); goldEl = null; SP.save(); paint(true);
  };
  box.appendChild(goldEl); setTimeout(() => { if (goldEl) { goldEl.remove(); goldEl = null; } }, 11000);
}

/* ---------- UI ---------- */
const css = document.createElement("style");
css.textContent = `
.em-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin:4px 0 10px}
.em-top b{font:600 30px Fredoka,Nunito,sans-serif;line-height:1}.em-top small{color:var(--soft)}
#em-field{position:relative;height:150px;border-radius:22px;background:radial-gradient(circle at 50% 120%,#7fa33a,#5f7a2c 60%,#40531e);overflow:hidden;margin-bottom:12px}
#em-oak{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:118px;height:118px;border-radius:50%;background:#e6c9a0;box-shadow:0 6px 0 #6b4a2e;display:grid;place-items:center;touch-action:manipulation}
#em-oak svg{width:70px;height:70px}#em-oak:active{transform:translate(-50%,-46%) scale(.96);box-shadow:0 2px 0 #6b4a2e}
.em-pop{position:absolute;pointer-events:none;font:600 16px Fredoka,sans-serif;color:#fffbe8;text-shadow:0 2px 2px #0006;animation:emPop .9s ease-out forwards}
@keyframes emPop{to{transform:translateY(-46px);opacity:0}}
.em-gold{position:absolute;width:54px;height:54px;min-height:0;padding:0;border-radius:50%;background:#f2c63288;animation:emGold 1.2s ease-in-out infinite alternate}
.em-gold svg{width:40px;height:40px;filter:drop-shadow(0 0 6px #ffd84a)}@keyframes emGold{to{transform:scale(1.18) rotate(12deg)}}
.em-tabs{display:flex;gap:6px;margin:0 0 10px}.em-tabs button{flex:1;padding:0 6px;font-weight:600}.em-tabs button.on{background:var(--red);color:#fff}
.em-b{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:10px 12px;border-radius:16px;background:var(--btn);margin-bottom:8px}
.em-b b{font-weight:600}.em-b small{color:var(--soft);grid-column:1}.em-b .buy{grid-row:1/3;grid-column:2;display:flex;gap:6px}
.em-b .buy button{background:var(--red);color:#fff;font-weight:600;min-width:64px}.em-b .buy button:disabled{opacity:.35}
.em-b.dim{opacity:.55}.em-q{display:flex;gap:6px;margin-bottom:8px}.em-q button.on{outline:2px solid var(--red)}
.em-chart{width:100%;height:90px;border-radius:14px;background:var(--btn)}
`;
document.head.appendChild(css);

let open = false, tab = "build", qty = 1, painted = 0;
function sheet() {
  open = true; const e = E(); offline();
  SP.openSheet(SP.head("Acorn Empire", "Your own forest business. Nuts keep coming while you're away (up to 12 h).") + `
  <div class="em-top"><div><small>nuts</small><br><b id="em-nuts">0</b></div><div style="text-align:right"><small id="em-nps"></small><br><small id="em-seeds"></small></div></div>
  <div id="em-field"><button id="em-oak" aria-label="Shake the oak">${SP.ico("i-acorn")}</button></div>
  <div class="em-tabs">${["build", "upgrades", "market", "forest"].map(t => `<button data-t="${t}" class="${t === tab ? "on" : ""}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>
  <div id="em-body"></div>`);
  const oak = $("#em-oak");
  oak.onclick = ev => {
    const n = tapPower(); gain(n); e.taps++; SP.tone(500 + Math.random() * 300, 900, .05, "triangle", .05);
    const p = document.createElement("div"); p.className = "em-pop"; p.textContent = "+" + fmt(n);
    const r = $("#em-field").getBoundingClientRect(); p.style.left = ((ev.clientX || r.left + r.width / 2) - r.left - 14) + "px"; p.style.top = ((ev.clientY || r.top + 60) - r.top - 20) + "px";
    $("#em-field").appendChild(p); setTimeout(() => p.remove(), 900); paint();
  };
  SP.sheet.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; SP.sheet.querySelectorAll("[data-t]").forEach(x => x.classList.toggle("on", x === b)); paint(true); });
  goldT = Math.min(goldT, Date.now() + 20000 + Math.random() * 40000);
  paint(true);
  const watch = setInterval(() => { if (!SP.sheet.classList.contains("on") || !$("#em-nuts")) { open = false; clearInterval(watch); SP.save(); } }, 500);
}

function paint(full) {
  const e = E(), el = $("#em-nuts"); if (!el) return;
  el.textContent = fmt(e.nuts);
  const gold = Date.now() < golden.until ? ` · ×${golden.x}!` : "";
  $("#em-nps").textContent = `${fmt(nps())} nuts/s${gold}`;
  $("#em-seeds").textContent = (e.seeds ? `${e.seeds} oak seeds (+${Math.round(e.seeds * SEED_BONUS * 100)} %)` : "") + (partnerBonus() ? ` · trade route +10 %` : "");
  maybeGold();
  if (!full && Date.now() - painted < 400) return; painted = Date.now();
  const body = $("#em-body"); if (!body) return;
  const keep = body.scrollTop;
  if (tab === "build") body.innerHTML = buildTab();
  else if (tab === "upgrades") body.innerHTML = upTab();
  else if (tab === "market") body.innerHTML = marketTab();
  else body.innerHTML = forestTab();
  body.scrollTop = keep; wire();
}
function buildTab() {
  const e = E();
  let h = `<div class="em-q">${[1, 10, "max"].map(q => `<button data-q="${q}" class="${q === qty ? "on" : ""}">×${q}</button>`).join("")}</div>`;
  B.forEach((b, i) => {
    const o = e.b[b[0]] || 0, prev = i === 0 || (e.b[B[i - 1][0]] || 0) > 0 || o > 0;
    if (!prev && i > 1 && !(e.b[B[i - 2][0]] || 0)) return;   // reveal one step ahead
    const n = qty === "max" ? Math.max(1, maxBuy(i)) : qty, c = cost(i, o, n), each = b[3] * mult(i) * (1 + e.seeds * SEED_BONUS);
    h += `<div class="em-b${prev ? "" : " dim"}"><b>${b[1]} <small>· ${o}</small></b><small>${fmt(each)}/s each · ${b[4]}</small>
      <div class="buy"><button data-buy="${i}" data-n="${n}" ${c > e.nuts ? "disabled" : ""}>${n > 1 ? `×${n} ` : ""}${fmt(c)}</button></div></div>`;
  });
  return h;
}
function upTab() {
  const e = E(); let h = "", any = false;
  B.forEach((b, i) => upgradesFor(i).forEach(u => {
    if (e.up.includes(u.id) || (e.b[b[0]] || 0) < u.need) return; any = true;
    h += `<div class="em-b"><b>${u.name}</b><small>needs ${u.need} ${b[1].toLowerCase()} · doubles their nuts</small><div class="buy"><button data-up="${u.id}" data-c="${u.cost}" ${u.cost > e.nuts ? "disabled" : ""}>${fmt(u.cost)}</button></div></div>`;
  }));
  TAPUPS.forEach(([c, n, p]) => { if (e.up.includes("tap" + c) || e.all < c / 10) return; any = true;
    h += `<div class="em-b"><b>${n}</b><small>shaking the oak also gives ${Math.round(p * 100)} % of your nuts/s</small><div class="buy"><button data-up="tap${c}" data-c="${c}" ${c > e.nuts ? "disabled" : ""}>${fmt(c)}</button></div></div>`; });
  return any ? h : `<p>Upgrades appear when you own 10 of a building.</p>`;
}
function marketTab() {
  const e = E(), p = price(), cap = dailyCap(), left = Math.max(0, cap - soldToday());
  const next = [1, 2, 3, 4, 5, 6].map(k => price(Date.now() / 3.6e6 + k));
  const trend = next[2] > p * 1.08 ? "rising" : next[2] < p * 0.92 ? "falling" : "steady";
  const canNuts = Math.min(e.nuts, left / p * 1000), canAcorns = Math.floor(canNuts / 1000 * p);
  return `<p>The Nut Market buys nuts for acorns. The price changes every hour and is <b>the same for both of you</b>: sell when it's high.</p>
  <canvas class="em-chart" id="em-chart"></canvas>
  <p style="margin:8px 0">Now: <b>${p.toFixed(2)} acorns</b> per 1K nuts (${trend}). You can sell ${fmt(left)} more acorns' worth today (limit ${fmt(cap)}, doubles with every new forest).</p>
  <div class="row"><button id="em-sell" style="background:var(--red);color:#fff" ${canAcorns < 1 ? "disabled" : ""}>Sell for ${fmt(canAcorns)} acorns</button>
  <button id="em-sell-half" ${canAcorns < 2 ? "disabled" : ""}>Sell half</button></div>
  <h3>Invest acorns</h3><p>Turn acorns into nuts: 1 acorn = ${fmt(investRate())} nuts. You have ${SP.S.acorns} acorns.</p>
  <div class="row"><button data-inv="10" ${SP.S.acorns < 10 ? "disabled" : ""}>10</button><button data-inv="50" ${SP.S.acorns < 50 ? "disabled" : ""}>50</button><button data-inv="all" ${SP.S.acorns < 1 ? "disabled" : ""}>all</button></div>`;
}
const investRate = () => 20 * (1 + E().seeds * SEED_BONUS) * Math.max(1, Math.sqrt(nps(true) / 5));
function forestTab() {
  const e = E(), get = seedsFor(e.all) - e.seeds, p = NET && NET.partnerSave && NET.partnerSave.emp;
  return `<p>Plant a new forest: your buildings, upgrades and nuts go, but you keep <b>Oak Seeds</b>. Every seed gives +${SEED_BONUS * 100} % nuts forever,
  and every new forest doubles your daily market limit.</p>
  <p>All-time nuts: ${fmt(e.all)} · seeds now: ${e.seeds} · forests planted: ${e.forests}</p>
  <div class="row"><button id="em-plant" style="background:var(--red);color:#fff" ${get < 1 ? "disabled" : ""}>${get < 1 ? `Next seed at ${fmt(Math.pow(e.seeds + 1, 2) * 1e7)} all-time nuts` : `Plant a new forest: +${get} seeds`}</button></div>
  <h3>Empires</h3>
  <p>You: worth ${fmt(worth(e))} · ${fmt(nps(true))}/s · ${e.forests} forests${p ? `<br>${SP.esc(NET.name(NET.partner))}: worth ${fmt(worth(p))} · ${e.forests !== undefined ? p.forests || 0 : 0} forests · ${Date.now() - (p.t || 0) < 864e5 ? "trade route open (+10 % for both)" : "not played today"}` : ""}</p>`;
}
function wire() {
  const e = E(), S = SP.S, q = s => SP.sheet.querySelectorAll(s);
  q("[data-q]").forEach(b => b.onclick = () => { qty = b.dataset.q === "max" ? "max" : +b.dataset.q; paint(true); });
  q("[data-buy]").forEach(b => b.onclick = () => {
    const i = +b.dataset.buy, n = +b.dataset.n, id = B[i][0], c = cost(i, e.b[id] || 0, n);
    if (c > e.nuts) return; e.nuts -= c; e.b[id] = (e.b[id] || 0) + n; SP.SND.coin(); SP.save(); paint(true);
  });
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
    S.emp = Object.assign(blank(), keep, {nuts: 50 * (1 + keep.seeds)}); SP.SND.level(); SP.toast(`A new forest! ${keep.seeds} oak seeds now.`); SP.save(); paint(true);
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

window.SPENCER_EMPIRE = {E, nps, worth, fmt, price, cost, B};
SP.EXT.empire = {open: sheet, title: "Acorn Empire"};
SP.section({title: "Acorn Empire", sleepOk: true, note: () => "Grow nuts, trade them for acorns, and out-grow each other.",
  items: () => [{id: "empire", name: "Acorn Empire", icon: "i-acorn", sub: () => `${fmt(nps())} nuts/s`}]});
})();
