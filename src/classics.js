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
.mm2{position:absolute;inset:0 10px;display:flex;flex-direction:column}
.mm2-top{display:flex;gap:6px;align-items:center;padding:0 0 8px;flex-wrap:wrap}.mm2-top .pill{font-size:14px;padding:5px 11px}.mm2-top .sp{flex:1}
.mm2-top .combo{background:#e0a21b;color:#fff;transition:transform .15s}.mm2-top .combo.pop{transform:scale(1.25)}
.mm2-mid{flex:1;display:grid;place-items:center;min-height:0;position:relative}
.mm2-grid{display:grid;gap:8px;perspective:900px}
.mc{position:relative;padding:0;min-height:0;border-radius:14px;background:none;touch-action:manipulation}
.mc-in{position:absolute;inset:0;transition:transform .42s cubic-bezier(.3,1.35,.5,1);transform-style:preserve-3d}
.mc.up .mc-in,.mc.done .mc-in{transform:rotateY(180deg)}
.mc-f,.mc-b{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;overflow:hidden}
.mc-b{background:radial-gradient(circle at 30% 25%,#7d9b3e,#4f6b24 70%);box-shadow:inset 0 0 0 3px #ffffff30,0 3px 0 #2f4416,0 6px 12px #0002}
.mc-b svg{width:56%;height:56%;opacity:.95}
.mc-f{transform:rotateY(180deg);background:linear-gradient(160deg,#fffdf6,#f3ead6);box-shadow:inset 0 0 0 2px #e2d6b8,0 3px 0 #d6c8a6,0 6px 12px #0002;color:#2b2418}
.mc-f .em{font-size:calc(var(--cw)*.5);line-height:1}.mc-f .wd{font:600 calc(var(--cw)*.2)/1.1 Fredoka,sans-serif;padding:0 6px;text-align:center;word-break:break-word}
.mc-f .wd small{display:block;font-weight:500;font-size:.62em;opacity:.6;margin-top:2px}
.mc.done .mc-f{box-shadow:inset 0 0 0 3px #7fb24a,0 3px 0 #5f8f2d,0 0 18px #9fd36a88;animation:mcDone .5s ease-out}
.mc.gold .mc-f{background:linear-gradient(160deg,#fff4c9,#f2cf6a)}
@keyframes mcDone{40%{transform:rotateY(180deg) scale(1.12)}}
.mc.miss .mc-f{animation:mcMiss .35s}@keyframes mcMiss{25%{transform:rotateY(180deg) translateX(-5px)}75%{transform:rotateY(180deg) translateX(5px)}}
.mm2-bar{display:flex;gap:8px;padding:10px 0 6px}.mm2-bar button{flex:1;font-size:14px}
.mm2-menu{overflow:auto;flex:1;padding:2px 2px 16px}.mm2-menu h3{margin:12px 0 6px;font-size:16px;font-weight:600}.mm2-lead{color:var(--soft);font-size:14px;margin:2px 0 8px}
.mm2-decks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mm2-decks button{min-height:78px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;font-weight:600}
.mm2-decks button span{font-size:26px}.mm2-decks button.on{background:var(--ink);color:var(--panel)}
.mm2-lvls{display:grid;gap:8px}.mm2-lvls button{display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;border-radius:16px;min-height:64px}
.mm2-lvls b{display:block;font-size:16px;font-weight:600}.mm2-lvls small{color:var(--soft)}.mm2-lvls .st{margin-left:auto;color:#e0a21b;font-size:18px;letter-spacing:2px}.mm2-lvls .st i{font-style:normal;color:var(--line)}
.mm2-lvls button:disabled{opacity:.45}
.mm2-win{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:color-mix(in srgb,var(--bg) 55%,transparent)}
.mm2-card{background:var(--panel);border-radius:22px;padding:20px;box-shadow:0 10px 40px #0004;text-align:center;width:min(100%,340px)}
.mm2-card h2{margin:4px 0;font-size:24px;font-weight:600}.mm2-card .stars{font-size:34px;color:#e0a21b;letter-spacing:6px}.mm2-card .stars i{font-style:normal;color:var(--line)}
.mm2-card .go{background:var(--red);color:#fff;font-weight:600;padding:0 18px}
`;
document.head.appendChild(css);

/* Hoglet snake lives in garden.js since v0.9.7 (3D). */

/* ===================== Mushroom memory ===================== */
const LEVELS = [{n: "Sprout", cols: 3, rows: 4, peek: 2.2}, {n: "Meadow", cols: 4, rows: 4, peek: 1.6}, {n: "Forest", cols: 4, rows: 5, peek: 1.2, gold: true}, {n: "Deep woods", cols: 5, rows: 6, peek: 0.9, gold: true}];
const DECKS = {forest: {n: "Forest friends", icon: "🦔", cards: ["🦔", "🐿️", "🦉", "🐸", "🦊", "🐌", "🐞", "🦋", "🐝", "🦡", "🐇", "🦌", "🐢", "🐛", "🐦"]},
  garden: {n: "The garden", icon: "🍄", cards: ["🍄", "🌰", "🍓", "🫐", "🍎", "🍐", "🌻", "🍂", "🌼", "🍁", "🍇", "🍒", "🥕", "🌽", "🥜"]},
  words: {n: "Word pairs", icon: "🔤", cards: []}};
const MUSH = `<svg viewBox="0 0 40 40"><path d="M6 20C6 11 12 5 20 5s14 6 14 15z" fill="#d23a2c"/><path d="M14 20h12l-2 13h-8z" fill="#f6f1e4"/><circle cx="13" cy="14" r="2.5" fill="#fff"/><circle cx="22" cy="10" r="2.2" fill="#fff"/><circle cx="27" cy="16" r="2" fill="#fff"/><circle cx="19" cy="16" r="1.5" fill="#fff"/></svg>`;
function MS() { const S = SP.S; if (!S.memo || S.memo.v !== 1) S.memo = {v: 1, deck: "forest", stars: {}, best: {}, lang: ""}; return S.memo; }
function lang() { const m = MS(); if (m.lang) return m.lang; const me = window.NET && NET.me; return me === "frank" ? "bg" : "nl"; }
function wordCards() {   // picture + word pairs from the School course she's learning
  const C = window.SPENCER_COURSE && SPENCER_COURSE.COURSES[lang()]; if (!C) return [];
  return Object.values(C.items).filter(it => it.pic && !it.letter && [...it.pic].length <= 3 && it.t.length <= 12 && !/\s/.test(it.t.trim())).slice(0, 40);
}
const totalStars = () => Object.values(MS().stars).reduce((a, b) => a + b, 0);
function memory() { menu(); }
function menu() {
  const m = MS(), box = $("#mm2"); clearInterval(memory.tick);
  const deckOk = k => k !== "words" || wordCards().length >= 6;
  box.innerHTML = `<div class="mm2-menu"><p class="mm2-lead">Turn over two cards at a time and find the pairs. Fewer moves, more stars.</p>
    <h3>Deck</h3><div class="mm2-decks">${Object.entries(DECKS).map(([k, d]) => `<button data-deck="${k}" class="${m.deck === k ? "on" : ""}" ${deckOk(k) ? "" : "disabled"}><span>${d.icon}</span>${d.n}</button>`).join("")}</div>
    ${m.deck === "words" ? `<p class="mm2-lead" style="margin-top:8px">Match each picture with its word. <button id="mm2-lang" style="min-height:32px;font-size:13px;padding:0 10px">${lang() === "bg" ? "Bulgarian ⇄ Dutch" : "Dutch ⇄ Bulgarian"}</button></p>` : ""}
    <h3>Level</h3><div class="mm2-lvls">${LEVELS.map((L, i) => { const s = m.stars[m.deck + i] || 0, open = i === 0 || (m.stars[m.deck + (i - 1)] || 0) > 0;
      return `<button data-lv="${i}" ${open ? "" : "disabled"}><span style="font-size:26px">${["🌱", "🌼", "🌳", "🌲"][i]}</span><span><b>${L.n}</b><small>${L.cols * L.rows / 2} pairs${m.best[m.deck + i] ? ` · best ${m.best[m.deck + i]} moves` : ""}</small></span><span class="st">${"★".repeat(s)}<i>${"★".repeat(3 - s)}</i></span></button>`; }).join("")}</div></div>`;
  box.querySelectorAll("[data-deck]").forEach(b => b.onclick = () => { m.deck = b.dataset.deck; SP.save(); menu(); });
  const lb = $("#mm2-lang"); if (lb) lb.onclick = () => { m.lang = lang() === "bg" ? "nl" : "bg"; SP.save(); menu(); };
  box.querySelectorAll("[data-lv]").forEach(b => b.onclick = () => play(+b.dataset.lv));
  $("#g-score").textContent = "★ " + totalStars();
}
function play(li) {
  const m = MS(), L = LEVELS[li], pairs = L.cols * L.rows / 2, box = $("#mm2"), deck = m.deck;
  let faces;
  if (deck === "words") { const wc = wordCards().sort(() => Math.random() - .5).slice(0, pairs - (L.gold ? 1 : 0));
    faces = wc.flatMap((it, k) => [{key: "p" + k, html: `<span class="em">${it.pic}</span>`, say: it.en}, {key: "p" + k, html: `<span class="wd">${esc(it.t)}${it.tr ? `<small>${esc(it.tr)}</small>` : ""}</span>`, say: it.t}]); }
  else { const pool = DECKS[deck].cards.slice().sort(() => Math.random() - .5).slice(0, pairs - (L.gold ? 1 : 0)); faces = pool.flatMap(e => [0, 1].map(() => ({key: e, html: `<span class="em">${e === "🦔" ? SP.hogI : e}</span>`}))); }
  if (L.gold) faces.push(...[0, 1].map(() => ({key: "gold", html: `<span class="em">🌰</span>`, gold: true})));
  faces.sort(() => Math.random() - .5);
  let open = [], moves = 0, found = 0, combo = 0, best = 0, busy = true, t = 0, done = false;
  box.innerHTML = `<div class="mm2-top"><span class="pill">${["🌱", "🌼", "🌳", "🌲"][li]} ${L.n}</span><span class="pill" id="mm2-mv">0 moves</span><span class="pill" id="mm2-t">0:00</span><span class="sp"></span><span class="pill combo" id="mm2-cb" style="visibility:hidden">combo ×2</span></div>
    <div class="mm2-mid" id="mm2-mid"><div class="mm2-grid" id="mm2-g"></div></div>
    <div class="mm2-bar"><button id="mm2-back" data-back>‹ Levels</button><button id="mm2-re">↻ Restart</button></div>`;
  const g = $("#mm2-g"), mid = $("#mm2-mid");
  const fitGrid = () => { const W = mid.clientWidth, H = mid.clientHeight, gap = 8, cw = Math.floor(Math.min((W - gap * (L.cols - 1)) / L.cols, ((H - gap * (L.rows - 1)) / L.rows) * .78, 110));
    g.style.gridTemplateColumns = `repeat(${L.cols},${cw}px)`; g.style.gridAutoRows = Math.round(cw / .78) + "px"; g.style.setProperty("--cw", cw + "px"); };
  g.innerHTML = faces.map((f, i) => `<button class="mc${f.gold ? " gold" : ""}" data-i="${i}" aria-label="card ${i + 1}"><span class="mc-in"><span class="mc-b">${MUSH}</span><span class="mc-f">${f.html}</span></span></button>`).join("");
  fitGrid(); const ro = new ResizeObserver(fitGrid); ro.observe(mid);
  const cards = [...g.children];
  $("#mm2-back").onclick = () => { ro.disconnect(); menu(); }; $("#mm2-re").onclick = () => { ro.disconnect(); play(li); };
  // a peek at the start: every card shows, then turns over
  cards.forEach(cd => cd.classList.add("up"));
  setTimeout(() => { cards.forEach(cd => cd.classList.remove("up")); busy = false; }, L.peek * 1000 + 300);
  clearInterval(memory.tick); memory.tick = setInterval(() => { if (done || busy && !moves || document.hidden) return; t++; const e = $("#mm2-t"); if (e) e.textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, "0")}`; }, 1000);
  const comboShow = () => { const e = $("#mm2-cb"); if (!e) return; e.style.visibility = combo >= 2 ? "visible" : "hidden"; e.textContent = `combo ×${combo}`; e.classList.add("pop"); setTimeout(() => e.classList.remove("pop"), 160); };
  cards.forEach((cd, i) => cd.onclick = () => {
    if (busy || done || cd.classList.contains("up") || cd.classList.contains("done")) return;
    cd.classList.add("up"); open.push(i); SP.tone(700, 900, .05, "sine", .08);
    if (open.length < 2) return;
    moves++; $("#mm2-mv").textContent = moves + (moves === 1 ? " move" : " moves");
    const [a, b] = open; open = [];
    if (faces[a].key === faces[b].key) {
      combo++; best = Math.max(best, combo); found++;
      setTimeout(() => { cards[a].classList.add("done"); cards[b].classList.add("done"); }, 260);
      SP.tone(660 + combo * 60, 990 + combo * 60, .12, "triangle", .12); if (combo >= 2) comboShow();
      if (faces[a].gold) { busy = true; setTimeout(() => { cards.forEach(c2 => c2.classList.add("up")); SP.SND.coin(); }, 450); setTimeout(() => { cards.forEach(c2 => { if (!c2.classList.contains("done")) c2.classList.remove("up"); }); busy = false; }, 1700); SP.toast("Golden acorn: a quick look at every card!"); }
      if (found === pairs) win();
    } else {
      combo = 0; comboShow(); busy = true;
      setTimeout(() => { cards[a].classList.add("miss"); cards[b].classList.add("miss"); }, 380);
      setTimeout(() => { cards[a].classList.remove("up", "miss"); cards[b].classList.remove("up", "miss"); busy = false; }, 900);
    }
  });
  function win() {
    done = true; clearInterval(memory.tick); ro.disconnect();
    const par = pairs * 1.5, s = moves <= par ? 3 : moves <= pairs * 2.2 ? 2 : 1, key = deck + li, first = !m.stars[key];
    const prevS = m.stars[key] || 0; m.stars[key] = Math.max(prevS, s); if (!m.best[key] || moves < m.best[key]) m.best[key] = moves;
    const acorns = first ? 4 + pairs + s * 2 : Math.max(0, (s - prevS) * 3);
    SP.S.best.memory = totalStars(); if (acorns) { SP.gain(Math.max(3, Math.round(acorns * .8)), acorns); SP.SND.coin(); }
    SP.S.fun = SP.clamp(SP.S.fun + 12); SP.save(); setTimeout(() => SP.SND.level(), 300);
    setTimeout(() => {
      const o = document.createElement("div"); o.className = "mm2-win";
      o.innerHTML = `<div class="mm2-card" role="dialog"><div style="font-size:44px">${["🌱", "🌼", "🌳", "🌲"][li]}</div><h2>${s === 3 ? "Perfect memory!" : s === 2 ? "Well remembered!" : "All pairs found!"}</h2>
        <div class="stars">${"★".repeat(s)}<i>${"★".repeat(3 - s)}</i></div><p>${moves} moves · ${t / 60 | 0}:${String(t % 60).padStart(2, "0")}${best >= 3 ? ` · best combo ×${best}` : ""}${acorns ? ` · +${acorns} acorns` : ""}</p>
        <p class="mm2-lead">${s < 3 ? `Three stars: ${Math.floor(par)} moves or fewer.` : ""}</p>
        <div class="row" style="justify-content:center;margin-top:8px">${li < LEVELS.length - 1 ? `<button class="go" id="mm2-next">Next level</button>` : ""}<button id="mm2-again">Again</button><button id="mm2-lv">Levels</button></div></div>`;
      box.appendChild(o);
      const nb = $("#mm2-next"); if (nb) nb.onclick = () => play(li + 1);
      $("#mm2-again").onclick = () => play(li); $("#mm2-lv").onclick = menu;
    }, 900);
  }
  $("#g-score").textContent = "★ " + totalStars();
  EXT.memory.peek = () => ({faces: faces.map(f => f.key), moves, found, pairs, combo, busy, done});
}
EXT.memory = {title: "Mushroom memory", noIntro: true, html: `<div class="mm2" id="mm2"></div>`, start: memory, stop: () => clearInterval(memory.tick), reward: () => 0,
  sub: () => { const s = totalStars(); return s ? `★ ${s}` : "find the pairs"; }};
})();
