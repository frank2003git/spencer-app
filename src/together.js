/* ============================================================================================================
   together.js – the partner menu: is the other one online, how is their Spencer doing, who is ahead,
   a heartbeat buzz to their hedgehog, and "watch their ride" when they are riding to Sofia.
   Reads the partner's cloud save (NET.partnerSave), presence and hedgehog status. Nothing is written here except
   the public "vib heart" command to the partner's hedgehog (allowed for phones by the relay rules).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const EMP = () => window.SPENCER_EMPIRE;
const GAMES = [["word", "Wordhog streak"], ["myst", "History cases closed"], ["rider", "Ride to Sofia"], ["roll", "Hoglet roll"], ["mirror", "Mirror me"], ["snake", "Hoglet snake"], ["homes", "Hoglet Homes gardens"], ["memory", "Mushroom memory"]];

function ago(t) { if (!t) return "a while ago"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; }
function online(who) { const p = NET.presence[who]; return !!(p && p.on && Date.now() - (p.t || p.rx || 0) < 150000); }
function playing(who) { const p = NET.presence[who]; return online(who) && p.g ? p.g : ""; }

const css = document.createElement("style");
css.textContent = `
.tg-t{width:100%;border-collapse:collapse;font-size:15px}.tg-t td,.tg-t th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:right}
.tg-t td:first-child,.tg-t th:first-child{text-align:left;color:var(--soft)}.tg-t .win{font-weight:700}.tg-t .win::after{content:"";display:inline-block;width:1.1em;height:1em;margin-left:5px;vertical-align:-.1em;background:#e0a21b;clip-path:polygon(4% 88%,0 26%,26% 52%,50% 6%,74% 52%,100% 26%,96% 88%)}
.tg-live{background:var(--red);color:#fff;font-weight:600;animation:tgPulse 1.4s ease-in-out infinite}@keyframes tgPulse{50%{filter:brightness(1.15)}}
`;
document.head.appendChild(css);

function hogLine(hog) {
  const s = NET.hogStatus[hog]; if (!s) return "no news from their hedgehog yet";
  if (!s.on) return "their hedgehog is asleep";
  const bits = ["their hedgehog is awake"]; if (s.dock) bits.push("on the station"); if (s.pct) bits.push(`battery ${s.pct} %`);
  return bits.join(", ");
}
function row(label, a, b, fmt = v => v) {
  const A = +a || 0, B = +b || 0;
  return `<tr><td>${label}</td><td class="${A > B ? "win" : ""}">${fmt(A)}</td><td class="${B > A ? "win" : ""}">${b === null ? "–" : fmt(B)}</td></tr>`;
}
let hbT = 0;
/* ---------- v0.9.8 (polish 29 and 22): the page with the two hills (hills.js). Modes: home, wait (I invited), offer (they did), ready, count, end ---------- */
const K = window.SP3, esc = SP.esc; let W = null, M = {m: "home"}, off = null, touched = 0;
css.textContent += `.tw-x{display:flex;gap:8px;margin-top:8px}.tw-x button{flex:1;min-height:42px;border-radius:21px;font-size:14.5px;font-weight:600;background:none;box-shadow:inset 0 0 0 1.5px var(--line);display:flex;align-items:center;justify-content:center;gap:7px}.tw-x svg{width:19px;height:19px}.tw-top{left:10px;right:10px;top:10px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}.tw-c{background:#1b2418c9;color:#fdf8ea;border-radius:17px;padding:8px 13px;font:500 13.5px/1.3 Fredoka,Nunito,sans-serif;max-width:47%;box-sizing:border-box}.tw-c b{display:flex;align-items:center;gap:7px;font:600 16.5px/1.2 Fredoka,sans-serif}.tw-c i{width:10px;height:10px;border-radius:50%;background:#a59d8c;flex:none}.tw-c i.on{background:#6fd07a;box-shadow:0 0 0 3px #6fd07a40}.tw-tip{left:12px;right:12px;text-align:center;pointer-events:none;transition:opacity .3s}.tw-tip span{display:inline-block;background:#1b2418c9;color:#fdf8ea;font:500 15px/1.35 Fredoka,sans-serif;border-radius:16px;padding:8px 15px}.tw-b{left:0;right:0;bottom:0;background:var(--panel);color:var(--ink);border-radius:26px 26px 0 0;padding:14px 14px 16px;box-shadow:0 -8px 30px #0003}.tw-m{width:100%;min-height:56px;border-radius:19px;background:var(--red);color:#fff;font:600 18px Fredoka,sans-serif;display:flex;align-items:center;justify-content:center;gap:9px}.tw-m .em{font-size:20px}.tw-m.two{background:var(--btn);color:var(--ink);margin-top:8px}.tw-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}.tw-g button{min-height:78px;border-radius:18px;padding:6px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font:600 13px/1.15 Fredoka,sans-serif}.tw-g svg{width:32px;height:32px}.tw-h{text-align:center}.tw-h h2{margin:2px 0 4px;font:600 24px/1.2 Fredoka,sans-serif}.tw-h p{margin:0 0 12px;font-size:15.5px;line-height:1.4;color:var(--soft)}.tw-r{display:flex;gap:8px}.tw-r button{flex:1;min-height:54px;border-radius:18px;font:600 16.5px Fredoka,sans-serif}.tw-r .go{background:var(--red);color:#fff}.tw-n{inset:0;display:grid;place-items:center;pointer-events:none;font:700 150px Fredoka,sans-serif;color:#fff;-webkit-text-stroke:14px #3b2a1c;paint-order:stroke fill;padding-bottom:26%}.tw-n b{animation:twN .85s cubic-bezier(.2,1.6,.4,1)}@keyframes twN{0%{transform:scale(.2);opacity:0}45%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}.tw-p{left:0;right:0;bottom:0;max-height:82%;overflow-y:auto;touch-action:pan-y;background:var(--panel);color:var(--ink);border-radius:26px 26px 0 0;padding:16px 16px 20px;box-shadow:0 -8px 30px #0004}.tw-p header{display:flex;align-items:center;justify-content:space-between;font:600 21px Fredoka,sans-serif;margin-bottom:8px}.tw-p header button{min-height:46px;border-radius:16px;padding:0 17px;font:600 15px Fredoka,sans-serif}.tw-ph{inset:0;background:#1b2418d8;display:grid;place-items:center;align-content:center;gap:14px;padding:16px}.tw-ph img{width:min(86%,340px);border-radius:10px;box-shadow:0 12px 40px #000a;transform:rotate(-2deg)}.tw-ph div{display:flex;gap:8px}.tw-ph button{min-height:52px;border-radius:18px;padding:0 20px;font:600 16px Fredoka,sans-serif}`;
function link() { SP.openSheet(SP.head("Together") + `<p>Connect this app once with your setup QR code (or the relay settings in <b>Hedgehog link</b>) to see each other here.</p><div class="row"><button id="tg-link" style="background:var(--red);color:#fff">Hedgehog link</button></div>`); $("#tg-link").onclick = () => SP.EXT.link.open(); }
/** go to the page, from wherever we are; inside another game that game is put away first */
function open(m) { M = m && m.m ? m : {m: "home"}; if (SP.G.on && SP.G.id === "together" && $("#tw")) return paint(); go("together"); }
function go(id) { const G = SP.G; if ($("#game").classList.contains("on") && G.id !== id) { cancelAnimationFrame(G.loop); clearTimeout(G.loop); const x = SP.EXT[G.id]; if (x && x.stop) x.stop(); G.key = G.keyup = null; G.score = 0; } SP.startGame(id); }
function sheet() { if (!NET.configured() || !NET.me) return link(); open(); }
function table() {
  const who = NET.partner, P = NET.partnerSave, S = SP.S, name = NET.name(who), E = EMP(), fmtN = E ? E.fmt : String; if (!P) return `<p>${esc(name)} hasn't been here yet. As soon as ${esc(name)} opens the app with a connection, you'll see it here.</p>`;
  const best = (s, id) => (s.best && s.best[id]) || 0, pe = P.emp || null, me_e = S.emp || null, les = (s, c) => (s.lang && s.lang[c] && s.lang[c].lessons) || 0;
  return `<table class="tg-t"><tr><th></th><th>You</th><th>${esc(name)}</th></tr>${row("Level", S.lvl, P.lvl)}${row("Acorns", S.acorns, P.acorns)}${row("Boops", S.boops, P.boops)}${row("km ridden", Math.round(S.rideKm || 0), Math.round(P.rideKm || 0))}${E ? row("Valley worth", me_e ? E.worth(me_e) : 0, pe ? E.worth(pe) : 0, fmtN) : ""}${row("Dutch lessons", les(S, "nl"), les(P, "nl"))}${row("Bulgarian lessons", les(S, "bg"), les(P, "bg"))}${GAMES.map(([id, n]) => (best(S, id) || best(P, id)) ? row(n, best(S, id), best(P, id)) : "").join("")}</table><p style="font-size:14px;color:var(--soft);margin:10px 0 0">What ${esc(name)} has was saved ${ago(NET.partnerSaveT)}.</p>`;
}
const status = () => { const who = NET.partner, on = online(who), g = playing(who), pr = NET.presence[who] || {}, h = NET.hogStatus[NET.partnerHog]; return {on, g, a: on ? (g === "together" ? "here, looking at you" : g ? `playing ${gameName(g)}` : "here now") : `here ${ago(pr.t || pr.rx)}`, h: !h ? "" : !h.on ? "hedgehog asleep" : h.dock ? "hedgehog on the station" : `hedgehog awake${h.pct ? `, ${h.pct} %` : ""}`, sleep: !on && (!h || !h.on || h.dock), dock: h && h.on && h.dock}; };
const SW = [["race", "i-horse", "Race to Sofia"], ["bowl", "i-bowl", "Bowling duel"], ["planet", "i-planet", "Our planet"], ["score", "i-star", "Who's ahead"]];
/* the two horses of a race, side by side: what each of them can do counts. As long as the race hasn't started you can take another horse */
css.textContent += `.tw-d{margin:0 0 12px;background:var(--btn);border-radius:20px;padding:8px 10px 11px;font-family:Fredoka,sans-serif}.tw-dh{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tw-dh>*{display:flex;align-items:center;gap:3px;min-width:0;min-height:66px;padding:0;background:none;box-shadow:none;text-align:left;color:inherit;font:inherit}.tw-dh>:last-child{flex-direction:row-reverse;text-align:right}.tw-dh img{flex:none;width:68px;height:66px;object-fit:cover}.tw-dh img:not([src]){visibility:hidden}.tw-dh>:last-child img{transform:scaleX(-1)}.tw-dh span{min-width:0;flex:1}.tw-dh b{display:block;font:600 16px/1.2 Fredoka,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tw-dh small{display:block;font:500 13px/1.25 Fredoka,sans-serif;color:var(--soft)}.tw-dh u{display:inline-block;white-space:nowrap;text-decoration:none;font:600 13px/1 Fredoka,sans-serif;background:var(--panel);border-radius:12px;padding:6px 10px;margin-top:4px}.tw-dt{display:grid;grid-template-columns:26px 1fr 70px 1fr 26px;gap:5px 7px;align-items:center;font:500 13.5px/1.2 Fredoka,sans-serif;margin-top:5px}.tw-dt span{text-align:center;color:var(--soft)}.tw-dt b{font-weight:600}.tw-dt b:nth-child(5n+1){text-align:right}.tw-dt i{height:9px;border-radius:5px;background:light-dark(#0002,#fff2);position:relative;overflow:hidden}.tw-dt i u{position:absolute;inset:0 auto 0 0;border-radius:5px;background:#3f7fc4}.tw-dt i.l u{inset:0 0 0 auto;background:var(--red)}`;
const RC = () => window.SPENCER_STABLE.RACE; let duoH = null, picT = 0;
const duo = () => { duoH = M.g === "race" && window.SPENCER_DUEL ? window.SPENCER_DUEL.horses() : null; if (!duoH) return ""; const {me, them} = duoH, pc = v => Math.min(100, Math.round(v)), free = (M.m === "wait" || M.m === "offer") && RC().more(), im = (o, k) => { const q = RC().seen(o); return `<img alt="" data-hr="${k}" ${q ? `src="${q}"` : ""}>`; };
  return `<div class="tw-d"><div class="tw-dh"><${free ? `button id="tw-sw" aria-label="You ride ${esc(me.n)}. Take another horse"` : "div"}>${im(me, "me")}<span><b>${esc(me.n)}</b>${free ? "<u>Other horse</u>" : "<small>with you</small>"}</span></${free ? "button" : "div"}><div>${im(them, "them")}<span><b>${esc(them.n)}</b><small>with ${esc(NET.name(NET.partner))}</small></span></div></div><div class="tw-dt">${["Speed", "Stamina", "Jumping", "Turning"].map((n, i) => `<b>${pc(me.p[i])}</b><i class="l"><u style="width:${pc(me.p[i])}%"></u></i><span>${n}</span><i><u style="width:${pc(them.p[i])}%"></u></i><b>${pc(them.p[i])}</b>`).join("")}</div></div>`; };
/** their portraits, one at a time between two pictures of the hills */ const pics = () => { clearTimeout(picT); const im = document.querySelector("#tw-b img[data-hr]:not([src])"); if (!im || !duoH) return; picT = setTimeout(() => { if (!W || !im.isConnected || !duoH) return; try { im.src = RC().photo(W.st, duoH[im.dataset.hr]); } catch (e) { console.error(e); im.removeAttribute("data-hr"); } pics(); }, 60); };
function paint() {
  const b = $("#tw-b"), top = $("#tw-top"); if (!b) return; const name = NET.name(NET.partner), s = status(), my = NET.hogStatus[NET.myHog];
  top.innerHTML = `<div class="tw-c"><b><i class="on"></i>You</b>level ${SP.S.lvl}${my && my.on ? my.dock ? ", on the station" : ", awake" : ""}</div><div class="tw-c"><b><i class="${s.on ? "on" : ""}"></i>${esc(name)}</b>${esc(s.a)}${s.h ? `<br>${esc(s.h)}` : ""}</div>`;
  const G = window.SPENCER_DUEL && SPENCER_DUEL.GAMES[M.g]; if (M.m !== "count") $("#tw-n").innerHTML = "";
  if (M.m === "home") { b.innerHTML = `${s.g === "rider" ? `<button id="tg-watch" class="tw-m tg-live" style="margin-bottom:8px">Watch ${esc(name)} ride</button>` : ""}<button id="tg-hb" class="tw-m">${SP.ico("i-heart").replace("<svg ", '<svg style="width:26px;height:26px;filter:brightness(0) invert(1)" ')}Send a heartbeat</button><div class="tw-g">${SW.map(([k, i, t]) => `<button data-tw="${k}">${SP.ico(i)}${t}</button>`).join("")}</div>${window.SPENCER_VISIT || window.SPENCER_VOICEBOX ? `<div class="tw-x">${window.SPENCER_VISIT ? `<button id="tw-vis">${SP.ico("i-heart")}Next visit</button>` : ""}${window.SPENCER_VOICEBOX ? `<button id="tw-vbx">${SP.em("mic")}Voice box</button>` : ""}</div>` : ""}`; for (const [q, M2] of [["#tw-vis", window.SPENCER_VISIT], ["#tw-vbx", window.SPENCER_VOICEBOX]]) { const e = $(q); if (e) e.onclick = () => { SP.closeGame(); setTimeout(() => M2.sheet(), 60); }; } const w = $("#tg-watch"); if (w) w.onclick = () => { if (!window.SPENCER_LIVE) return; SP.closeGame(); setTimeout(() => window.SPENCER_LIVE.watch(NET.partner), 60); }; $("#tg-hb").onclick = () => { if (heartbeat() && W) { W.pulse(1); W.hop(W.me); arrive(1.35); } }; b.querySelectorAll("[data-tw]").forEach(q => { q.onclick = () => { const k = q.dataset.tw; SP.SND.pop(); if (k === "score") { const o = $("#tw-p"); o.innerHTML = `<header>Who's ahead<button data-back>Close</button></header>${table()}`; o.style.display = ""; o.querySelector("button").onclick = () => { o.style.display = "none"; }; } else if (k === "planet") { if (SP.EXT.planet) { SP.closeGame(); setTimeout(() => SP.EXT.planet.open(), 60); } } else window.SPENCER_DUEL && SPENCER_DUEL.invite(k); }; }); }
  if (M.m === "wait") { b.innerHTML = `<div class="tw-h"><h2>Waiting for ${esc(name)}</h2><p>${online(NET.partner) ? `${esc(name)} is here and has your invitation.` : `${esc(name)} gets a message now, and the hedgehog lights up.`} ${G.name === "Race to Sofia" ? "The race" : "The duel"} starts as soon as you're both in.</p></div>${duo()}<div class="tw-r"><button id="du-cancel">Cancel</button></div>`; $("#du-cancel").onclick = () => M.no && M.no(); }
  if (M.m === "offer") { b.innerHTML = `<div class="tw-h"><h2>${esc(name)} wants to ${G.verb} with you!</h2><p>${M.g === "race" ? window.SPENCER_DUEL.horses() ? "The same road for both, each on your own horse. First to the flag wins." : "The same road for both of you, side by side. First to the flag wins." : "Five frames each, taking turns. You watch each other's throws."}</p></div>${duo()}<div class="tw-r"><button id="du-no">Not now</button><button id="du-join" class="go">Join</button></div>`; $("#du-join").onclick = () => M.yes && M.yes(); $("#du-no").onclick = () => M.no && M.no(); }
  if (M.m === "ready" || M.m === "count") b.innerHTML = `<div class="tw-h"><h2>${M.m === "ready" ? "Get ready" : G ? G.name : ""}</h2><p style="margin:0 0 ${M.g === "race" ? 10 : 0}px">You and ${esc(name)}, at the same moment.</p></div>${duo()}`;
  { const q = $("#tw-sw"); if (q) q.onclick = () => { SP.SND.pop(); window.SPENCER_DUEL.swap(); }; } pics();
  if (M.m === "end") { b.innerHTML = `<div class="tw-h"><h2>${esc(M.title)}</h2><p>${esc(M.sub)}</p></div><div class="tw-r"><button id="tw-pic">Photo</button><button id="tw-again" class="go">Again</button></div>`; $("#tw-again").onclick = () => { const g = M.g; M = {m: "home"}; W && W.podium(0); window.SPENCER_DUEL.invite(g); }; $("#tw-pic").onclick = photo; }
  if (W) { W.bar(b.offsetHeight + 6, 86); W.sleep(W.th, s.sleep && M.m === "home"); W.sleep(W.me, SP.S.asleep && M.m === "home"); W.zoom(M.m === "count" ? .6 : 0); W.ring(M.m === "home" && !touched); lamps.a = my && my.on && my.dock; lamps.b = s.dock; if (M.m === "end" && !M.shown) { M.shown = 1; W.podium(M.win); const P = M.win > 0 ? W.me : M.win < 0 ? W.th : null; if (P) { W.joy(P, 5); W.burst(P, ["#f2c94c", "#ff8fb0", "#fff", "#8fd0e8", "#7fae45"], 40); } else { W.joy(W.me, 4); W.joy(W.th, 4); } if (M.win >= 0) SP.SND.level(); } }
  tip(M.m === "home" && !touched ? "Tap your hedgehog's nose: the rhythm goes over there" : M.m === "wait" ? "Tap his nose while you wait" : "");
}
const lamps = {a: 0, b: 0}, tip = s => { const e = $("#tw-tip"); if (!e) return; e.innerHTML = s ? `<span>${s}</span>` : ""; e.style.bottom = ($("#tw-b").offsetHeight + 12) + "px"; };
const arrive = (s, hearts = true) => setTimeout(() => { if (!W) return; W.hop(W.th); W.joy(W.th, 1.1); if (hearts) W.burst(W.th, ["#ff8fa8", "#ffd0dc", "#ff5f86"], 16); }, s * 1000);
const arriveMe = s => setTimeout(() => { if (!W) return; W.hop(W.me); W.joy(W.me, 1.1); W.burst(W.me, ["#ff8fa8", "#ffd0dc", "#ff5f86"], 16); }, s * 1000);
/* a photo of the two of you with what it was about */ function photo() { if (!W) return; const src = W.snap(), c = document.createElement("canvas"); c.width = 900; c.height = 1120; const g = c.getContext("2d"); g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 900, 1120); const b = $("#tw-b").offsetHeight / src.clientHeight, sh = src.height * (1 - b), k = Math.max(820 / src.width, 820 / sh), w = 820 / k, h = 820 / k; g.drawImage(src, (src.width - w) / 2, Math.max(0, sh - h - src.height * .02), w, h, 40, 40, 820, 820); g.fillStyle = "#2b2418"; g.textAlign = "center"; let f = 50; do { g.font = `600 ${f}px Fredoka, sans-serif`; f -= 2; } while (g.measureText(M.title || "The two of us").width > 800); g.fillText(M.title || "The two of us", 450, 950); g.font = "500 32px Fredoka, sans-serif"; g.fillStyle = "#6d6352"; g.fillText(`${NET.name(NET.partner)} and me, ${new Date().toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"})}`, 450, 1010); if (M.sub) g.fillText(M.sub.slice(0, 60), 450, 1058); const o = document.createElement("div"); o.className = "tw-ph"; o.innerHTML = `<img alt="A photo of the two of you"><div><button data-back>Close</button><button id="tw-save" style="background:var(--red);color:#fff">Save</button></div>`; $("#tw").appendChild(o); o.querySelector("img").src = c.toDataURL("image/jpeg", .9); SP.tone(1200, 900, .05, "square", .05); o.querySelector("[data-back]").onclick = () => o.remove(); $("#tw-save").onclick = () => c.toBlob(async bl => { const file = new File([bl], "spencer-together.jpg", {type: "image/jpeg"}); try { if (navigator.canShare && navigator.canShare({files: [file]})) return await navigator.share({files: [file]}); } catch (e) { if (e && e.name === "AbortError") return; } const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); SP.toast("Saved."); }, "image/jpeg", .9); }
function start() {
  const box = $("#tw-3d"), inp = $("#tw-in"); if (!box) return; let dead = false; touched = 0; const p0 = $("#g-pill"); if (p0) p0.style.visibility = "hidden"; const on = () => !dead && SP.G.on && box.isConnected, T0 = pads(); paint();
  off = () => { if (dead) return; dead = true; clearInterval(iv); window.removeEventListener("resize", onR); clearTimeout(picT); if (W) { if (window.SPENCER_STABLE) RC().done(W.st); W.dispose(); } W = null; const p = $("#g-pill"); if (p) p.style.visibility = ""; }; const onR = () => { if (W) { W.st.size(); paint(); } }; window.addEventListener("resize", onR); const iv = setInterval(() => { if (on() && M.m === "home" && $("#tw-p").style.display === "none") paint(); }, 20000);
  K.load().then(() => { if (!on()) return; W = window.SPENCER_HILLS.Hills(box, {me: SP.S.wear, them: (NET.partnerSave && NET.partnerSave.wear) || {}, north: NET.me === "frank"}); paint(); let last = performance.now(); const near = e => { const r = inp.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, a = W.nose(W.me), m = W.st.at(W.me.x, W.me.y + .55, W.me.z), q = W.st.at(W.th.x, W.th.y + .55, W.th.z); return Math.hypot(a[0] - x, a[1] - y) < 60 || Math.hypot(m[0] - x, m[1] - y) < 78 ? 1 : Math.hypot(q[0] - x, q[1] - y) < 78 ? 2 : 0; }; inp.onpointerdown = e => { e.preventDefault(); if (!W) return; const n = near(e); if (n === 1) { touched = 1; W.ring(false); W.hop(W.me, .7); W.pulse(1, "tap"); T0.down(); arrive(.42, false); try { inp.setPointerCapture(e.pointerId); } catch (x) {} } else if (n === 2) { W.hop(W.th); SP.SND.giggle(); const P = NET.partnerSave; tip(P ? `${esc(NET.name(NET.partner))}: level ${P.lvl}, ${P.boops || 0} boops, ${P.acorns || 0} acorns` : `${esc(NET.name(NET.partner))}'s Spencer`); } }; inp.onpointerup = inp.onpointercancel = () => T0.up();
    const loop = n => { if (!on()) return off && off(); const ms = n - last, dt = Math.max(0, Math.min(.05, ms / 1000)); last = n; W.st.pace(ms); if (M.m === "wait" && Math.random() < dt * .35) W.hop(W.me, .6); W.me.look = M.m === "home" ? .35 : .2; W.th.look = -.3; W.draw(dt, {lampA: lamps.a, lampB: lamps.b}); SP.G.loop = requestAnimationFrame(loop); }; SP.G.loop = requestAnimationFrame(loop); }).catch(e => { console.error(e); });
}
/* called by duel.js */ const LOBBY = {wait: (g, no) => open({m: "wait", g, no}), offer: (g, yes, no) => open({m: "offer", g, yes, no}), ready: g => open({m: "ready", g}), count(g, n) { if (M.m !== "count") open({m: "count", g}); const e = $("#tw-n"); if (e) e.innerHTML = `<b>${n > 0 ? n : "Go!"}</b>`; if (W) { W.hop(W.me); W.hop(W.th); W.pulse(1, "tap"); W.pulse(-1, "tap"); } }, end: o => open(Object.assign({m: "end"}, o)), /** something on the page changed */ repaint() { if (SP.G.on && SP.G.id === "together") paint(); }, home() { if (SP.G.on && SP.G.id === "together") { M = {m: "home"}; if (W) W.podium(0); paint(); } }, get on() { return SP.G.on && SP.G.id === "together"; }, go, get M() { return M; }, get W() { return W; }};
/** a heartbeat for the partner's hedgehog; true when it went out (also used by the hedgehog on the hill) */
function heartbeat() {
    const who = NET.partner, me = NET.me, name = NET.name(who);
    if (Date.now() - hbT < 4000) return void SP.toast("One heartbeat at a time.");
    if (!NET.connected) return void SP.toast("Not connected right now.");
    hbT = Date.now(); NET.cmd(NET.partnerHog, "vib heart"); NET.pub(`app/${me}/tap`, {k: "h", t: hbT});   /* v0.9.10: the open app felt nothing of it before */ SP.blush(1500); SP.tone(90, 70, .12, "sine", .3); SP.tone(90, 70, .12, "sine", .3, .22);
    SP.toast(`Heartbeat sent to ${name}'s hedgehog.`);
    if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(who, "heartbeat", `${NET.name(me)} sent you a heartbeat`, "Your hedgehog just buzzed.");
    return true;
}
/* v0.5.2 tap talk. Phone → their hedgehog: "tap <on,off,on… ms>" on its cmd topic (public, ≥ 2 s apart in the firmware) and
   app/<me>/tap for their phone. Their hedgehog → this phone: <hog>/live {"k":"tap","p":…}. Same rules as the firmware
   (taptalk.h): presses within 0.7 s belong together, the rhythm ends 1.1 s after the last one, taps 70–600 ms, pauses 60–700 ms. */
const TT = {ON: [70, 600], OFF: [60, 700], GAP: 700, END: 1100, MAX: 16, EVERY: 2500};
const cl = (v, [a, b]) => Math.round(Math.max(a, Math.min(b, v)));
/* v0.9.10 every tap goes over at once (app/<me>/tap {k: "d"} when the finger goes down, {k: "u", d: ms} when it lifts): the other phone feels it while you press. The hedgehog
   still gets whole rhythms, because it takes one every 2.5 seconds; whoever keeps drumming sends one after the other, nothing is refused any more. */
let ttSent = 0, ttWait = null, ttT = 0, ttNo = Math.floor(Math.random() * 1e6);
const ttPost = () => { clearTimeout(ttT); if (!ttWait) return; const w = TT.EVERY - (Date.now() - ttSent); if (w > 0) { ttT = setTimeout(ttPost, w + 20); return; } const {p, n, id} = ttWait; ttWait = null; ttSent = Date.now(); NET.cmd(NET.partnerHog, "tap " + p); NET.pub(`app/${NET.me}/tap`, {p, n, id, t: Date.now()}); };
function pads() {
  let steps = [], isDown = false, down = 0, up = 0, taps = 0, endT = 0; const msg = t => tip(t), name = () => esc(NET.name(NET.partner)), here = () => online(NET.partner);
  const finish = (more = false) => { clearTimeout(endT); if (!taps) return; if (steps.length % 2 === 0) steps.pop(); const p = steps.join(","), n = taps, id = ttNo; steps = []; taps = 0; ttNo++; if (!NET.connected) return msg("Not connected right now"); if (n < 2) return msg(here() ? `${name()} felt that` : "A few more taps make a rhythm"); ttWait = {p, n, id}; ttPost(); SP.blush(800); if (!more) msg(here() ? `${name()} felt all of it` : `${n} taps, on their way to ${name()}`); };
  return {down() { if (isDown) this.up(); clearTimeout(endT); const t = performance.now(); if (taps && t - up > TT.GAP) finish(true); if (taps >= TT.MAX) finish(true); if (taps) steps.push(cl(t - up, TT.OFF)); taps++; down = t; isDown = true; NET.pub(`app/${NET.me}/tap`, {k: "d", id: ttNo, i: taps, t: Date.now()}); SP.tone(880, 660, .06, "sine", .08); if (navigator.vibrate) navigator.vibrate(30); msg(here() ? `${name()} feels every tap` : `${taps} tap${taps > 1 ? "s" : ""}`); },
    up() { if (!isDown) return; isDown = false; const t = performance.now(), d = cl(t - down, TT.ON); steps.push(d); up = t; NET.pub(`app/${NET.me}/tap`, {k: "u", id: ttNo, i: taps, d, t: Date.now()}); endT = setTimeout(finish, TT.END); }};
}
/* what comes in: tap by tap while the other one is at it (not in the middle of a game: there the whole rhythm comes afterwards) */
const IN = {id: 0, n: 0, h: null, toast: 0}, inGame = () => SP.G.on && !LOBBY.on;
function theirTap(d) {
  if (d.k === "d") { if (inGame()) return; if (IN.id !== d.id) { IN.id = d.id; IN.n = 0; } IN.n++; IN.h = SP.theirs([TT.ON[1]]); IN.i = d.i; SP.blush(260); SP.tone(990, 990, .09, "sine", .06); if (W) { W.hop(W.th, .6); W.pulse(-1, "tap"); setTimeout(() => W && W.hop(W.me, .6), 420); } else said("is tapping you"); }
  else if (d.k === "h") { SP.theirs([70, 100, 130, 520, 70, 100, 130, 520, 70, 100, 130]); [0, .82, 1.640].forEach(a => { SP.tone(90, 70, .12, "sine", .26, a); SP.tone(84, 64, .14, "sine", .3, a + .17); }); SP.blush(2400); if (W && LOBBY.on) { W.pulse(-1, "heart"); arriveMe(1.1); } else if (window.SPENCER_NEIGHBOUR && SPENCER_NEIGHBOUR.heart) SPENCER_NEIGHBOUR.heart(); SP.toast(`${NET.name(NET.partner)} sent you a heartbeat`); }
  else if (d.k === "u" && IN.h && IN.i === d.i && IN.id === d.id) { IN.h.cut(cl(d.d || 90, TT.ON)); IN.h = null; }
}
const said = t => { if (Date.now() - IN.toast < 9000) return; IN.toast = Date.now(); SP.toast(`${NET.name(NET.partner)} ${t}`); };
function playRhythm(p, from) {   // a rhythm arrived: buzz the phone (where it can) and blush Spencer in step
  const ms = String(p).split(",").map(Number).filter(v => v > 0).slice(0, 31); if (!ms.length) return;
  SP.theirs(ms);
  let t = 0; ms.forEach((d, i) => { if (i % 2 === 0) { setTimeout(() => { SP.blush(Math.max(160, d)); SP.tone(990, 990, Math.min(.25, d / 1000), "sine", .07); }, t); } t += d; });
  if (!W) said("tapped you a rhythm"); if (SP.moment) SP.moment("tap");
  if (W) { let k = 0; ms.forEach((d, i) => { if (i % 2 === 0) setTimeout(() => { if (!W) return; W.hop(W.th, .6); W.pulse(-1, "tap"); setTimeout(() => W && W.hop(W.me, .6), 420); }, k); k += d; }); }
}
let ttLast = "";
NET.sub(/^(hers|his)\/live$/, (m, s, parts) => {   // their hedgehog's nose (not mine: I tapped that one myself)
  if (parts[0] !== NET.partnerHog) return;
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) {} if (!d || d.k !== "tap" || !d.p) return;
  if (d.p === ttLast) return; ttLast = d.p; setTimeout(() => { ttLast = ""; }, 3000);
  playRhythm(d.p, NET.partner);
});
NET.sub(/^app\/\w+\/tap$/, (m, s, parts) => {       // their phone's tap pad
  if (parts[1] !== NET.partner) return;
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) {} if (!d || Date.now() - (d.t || 0) > 60000) return; if (d.k) { if (Date.now() - (d.t || 0) < 8000) theirTap(d); return; } if (!d.p) return;
  if (d.id && d.id === IN.id && IN.n >= d.n * .7) { if (SP.moment) SP.moment("tap"); return; }   // felt already, tap by tap
  if (d.p === ttLast) return; ttLast = d.p; setTimeout(() => { ttLast = ""; }, 3000);
  playRhythm(d.p, NET.partner);
});
window.SPENCER_TAPTALK = {playRhythm, IN};
const gameName = id => (SP.EXT[id] && SP.EXT[id].title) || ({snake: "Hoglet snake", memory: "Mushroom memory", school: "School"})[id] || id;

/* live updates of the open sheet + a small badge when the partner comes online / starts riding */
let lastG = "";
NET.on("presence", ({who}) => {
  if (who !== NET.partner) return;
  const g = playing(who);
  if (g === "rider" && lastG !== "rider") {
    SP.toast(`${NET.name(who)} is riding to Sofia. Open Play → Together to watch.`);
  }
  lastG = g; if (LOBBY.on) paint();
});
NET.on("partner", () => { if (LOBBY.on && M.m === "home" && $("#tw-p") && $("#tw-p").style.display === "none") paint(); });
NET.on("hogStatus", () => { if (LOBBY.on && M.m === "home") paint(); });
window.SPENCER_LOBBY = LOBBY;

window.SPENCER_TOGETHER = {open: sheet, online, playing, heartbeat, gameName: id => gameName(id)};
SP.EXT.together = {open: sheet, title: "Together", noIntro: true, noBest: () => true, html: `<div class="tl" id="tw" style="inset:0;border-radius:0"><div class="tl-3d" id="tw-3d"></div><div class="tl-in" id="tw-in"></div><div class="tw-top" id="tw-top"></div><div class="tw-tip" id="tw-tip"></div><div class="tw-n" id="tw-n"></div><div class="tw-b" id="tw-b"></div><div class="tw-p" id="tw-p" style="display:none"></div></div>`, start, stop: () => { off && off(); if (M.m !== "home" && window.SPENCER_DUEL) SPENCER_DUEL.left(); M = {m: "home"}; }, reward: () => 0};
SP.section({title: "Together", sleepOk: true, note: () => NET.me ? `You and ${SP.esc(NET.name(NET.partner))}.` : "Connect once to see each other.",
  items: () => [{id: "together", name: "Together", icon: "i-heart", sub: () => NET.me ? (online(NET.partner) ? (playing(NET.partner) === "rider" ? "riding now!" : "online") : "offline") : "not connected"}]});
})();
