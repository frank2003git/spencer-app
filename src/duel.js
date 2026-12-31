/* ============================================================================================================
   duel.js (v0.5.4) – Play together: two-player versions of games you already have, over the relay.
   Race to Sofia: the same road (seeded obstacles) for both, everyone on their own horse with its own talents, first to the flag wins.
   Both phones tell each other which horse it is; if one of them runs an older version and says nothing, both horses are equal.
   Bowling duel: five frames each, taking turns; while it's the other one's turn you watch their lane live.
   Flow: tap a game → invite (notification + their hedgehog glows) → they join → both count 3-2-1 together → play → result.
   Everything goes over app/<me>/mp (JSON, not retained). Messages older than 90 s are ignored, so a late phone doesn't
   jump into an old invite.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const RIDE = window.SPENCER_RIDE;
if (!SP || !NET || !RIDE) return;
const EXT = SP.EXT;
const GAMES = {race: {id: "rider", name: "Race to Sofia", verb: "race to Sofia", icon: "i-horse"}, bowl: {id: "bowl", name: "Bowling duel", verb: "bowl", icon: "i-bowl"}};
const FINISH_Z = 2600;           // ~29 km on the race bar, 1.5–2 minutes
const D = {st: "idle", id: "", g: "", host: false, seed: 0, at: 0, res: null, pend: null};
const LOB = () => window.SPENCER_LOBBY, them = () => NET.name(NET.partner), online = () => { const p = NET.presence[NET.partner]; return !!(p && p.on && Date.now() - (p.t || p.rx || 0) < 150000); };
const send = o => NET.pub(`app/${NET.me}/mp`, Object.assign({id: D.id, t: Date.now()}, o));
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const push = (...a) => window.SPENCER_PUSH && window.SPENCER_PUSH.notify(...a);
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ---------- the two horses ---------- */
const HR = () => window.SPENCER_STABLE && window.SPENCER_STABLE.RACE, mine = g => g === "race" && HR() ? HR().of() : undefined, theirs = h => HR() ? HR().read(h) : null;
const horses = () => { if (D.st === "idle" && D.pend) return D.pend.g === "race" && D.pend.h ? {me: mine("race"), them: D.pend.h} : null; return D.hs || null; };
/** while I look at an invitation: which horse I'd ride */ const tell = () => { if (D.st === "idle" && D.pend && D.pend.g === "race" && D.pend.h) send({id: D.pend.id, k: "hs", h: mine("race")}); };
function swap() { if (!HR()) return; HR().swap(); if (D.hs && D.st === "inviting") { D.hs.me = mine("race"); send({k: "hs", h: D.hs.me}); } else tell(); LOB().repaint(); }

/* ---------- inviting ---------- */
function invite(g) {
  if (!NET.connected || !NET.me) return SP.toast("Not connected: open Hedgehog link → Relay settings first.");
  if (D.pend && D.pend.g === g) return accept();   // they already asked for this one
  D.st = "inviting"; D.id = Math.random().toString(36).slice(2, 10); D.g = g; D.host = true; D.seed = Math.floor(Math.random() * 2 ** 31); D.at = Date.now(); D.hs = g === "race" && HR() ? {me: mine(g), them: HR().of((NET.partnerSave || {}).stb || {})} : null;
  send({k: "inv", g, seed: D.seed, h: mine(g)});
  NET.cmd(NET.partnerHog, "alert duel");
  push(NET.partner, "duel", `${NET.name(NET.me)} wants to ${GAMES[g].verb} with you`, "Open Spencer and tap Join.");
  LOB().wait(g, () => { send({k: "bye"}); reset(); LOB().home(); });
  clearTimeout(D.timer); D.timer = setTimeout(() => { if (D.st === "inviting") { send({k: "bye"}); reset(); LOB().home(); SP.toast(`No answer from ${them()} this time.`); } }, 120000);
}
function offer(m) {   // an invite came in
  D.pend = {g: m.g, id: m.id, seed: m.seed, at: Date.now(), h: theirs(m.h)};
  if (D.st === "inviting" && D.g === m.g) { if (m.id < D.id) { clearTimeout(D.timer); D.st = "idle"; accept(); } return; }   // both asked at once: the smaller id hosts
  if (SP.G.on && !LOB().on) { SP.toast(`${them()} wants to ${GAMES[m.g].verb}! Finish this game, then Play → Play together.`); return; }
  tell(); LOB().offer(m.g, accept, () => { const p = D.pend; D.pend = null; if (p) NET.pub(`app/${NET.me}/mp`, {id: p.id, t: Date.now(), k: "dec"}); LOB().home(); });
}
function accept() {
  const p = D.pend; if (!p || Date.now() - p.at > 180000) { D.pend = null; return SP.toast("That invite has expired."); }
  D.pend = null; D.id = p.id; D.g = p.g; D.seed = p.seed; D.host = false; D.st = "ready"; D.hs = p.g === "race" && p.h ? {me: mine(p.g), them: p.h} : null;
  send({k: "acc", h: mine(p.g)}); countdownWait();
}
function countdownWait() { LOB().ready(D.g); clearTimeout(D.timer); D.timer = setTimeout(() => { if (D.st === "ready") { reset(); LOB().home(); SP.toast("The game didn't start. Try again?"); } }, 15000); }

/* ---------- 3-2-1 together on the two hills, then the game ---------- */
function countdown() {
  D.st = "count"; clearTimeout(D.timer); let n = 3; const tick = () => { if (D.st !== "count") return;
    if (n < 0) return start(); LOB().count(D.g, n); SP.tone(n > 0 ? 660 : 990, n > 0 ? 660 : 990, .15, "triangle", .1); n--; setTimeout(tick, n < 0 ? 600 : 900); };
  tick();
}
function start() {
  D.st = "play"; D.res = {me: null, them: null};
  const g = GAMES[D.g], x = EXT[g.id];
  if (D.g === "race") { RIDE.duel = {rnd: mulberry(D.seed), finishZ: FINISH_Z, name: them(), tal: D.hs ? HR().feel(D.hs.me) : null, spec: D.hs ? HR().spec(D.hs.them) : null, ghost: null, done: false, sendT: 0,
    frame(z, px, jy, lives, t) { const now = performance.now(); if (now - this.sendT < 160) return; this.sendT = now; send({k: "rs", z: +z.toFixed(1), px: +px.toFixed(3), jy: +jy.toFixed(2), l: lives}); },
    finished(t, z) { D.res.me = {t, z, out: false}; send({k: "fin", tt: t, z, out: 0}); result(); },
    out(z, t) { D.res.me = {t, z, out: true}; send({k: "fin", tt: t, z, out: 1}); result(); }}; }
  if (D.g === "bowl") window.SPENCER_DUEL.bowl = {myTurn: D.host, name: them(), oppScore: 0, oppFrame: 0, remote: null, doneMe: false, doneThem: false, game: null, sendT: 0,
    attach(gm) { this.game = gm; },
    snap(s) { send(Object.assign({k: "bs"}, s)); },
    turnDone(frame, score, rolls, last) { this.myTurn = false; this.remote = null; if (last) this.doneMe = true; D.res.me = {score};
      send({k: "bt", f: frame, s: score, last: last ? 1 : 0}); if (this.doneThem) this.myTurn = false; checkBowlEnd(); }};
  if (x) { const was = x.noIntro; x.noIntro = true; LOB().go(g.id); setTimeout(() => { x.noIntro = was; }, 0); }
}
function checkBowlEnd() {
  const B = window.SPENCER_DUEL.bowl; if (!B || !B.doneMe || !B.doneThem) return;
  if (SP.G.id === "bowl") SP.endSoon(1600); result();
}

/* ---------- results ---------- */
function result() {
  const r = D.res; if (!r || !r.me || !r.them || D.st === "done") return;
  D.st = "done"; let txt, win;
  if (D.g === "race") {
    const a = r.me, b = r.them;
    win = !a.out && (b.out || a.t < b.t) ? 1 : !b.out && (a.out || b.t < a.t) ? -1 : a.z > b.z ? 1 : a.z < b.z ? -1 : 0;
    txt = win > 0 ? `You won the race${!a.out && !b.out ? ` – ${fmtT(a.t)} against ${fmtT(b.t)}` : ""}!` : win < 0 ? `${them()} won the race${!a.out && !b.out ? ` – ${fmtT(b.t)} against ${fmtT(a.t)}` : ""}.` : "A tie!";
  } else {
    const a = r.me.score, b = r.them.score; win = Math.sign(a - b);
    txt = win > 0 ? `You won the bowling duel ${a}–${b}!` : win < 0 ? `${them()} won the bowling duel ${b}–${a}.` : `A tie, ${a}–${b}!`;
  }
  const S = SP.S; S.duels = S.duels || {}; const k = S.duels[D.g] = S.duels[D.g] || {w: 0, l: 0, d: 0}; if (win > 0) k.w++; else if (win < 0) k.l++; else k.d++;
  S.duelLast = {g: D.g, txt, t: Date.now()}; SP.save();
  if (win > 0) { SP.blush && SP.blush(); NET.cue("win"); }
  const g = D.g, a = r.me, b = r.them, score = g === "bowl" ? `${a.score} to ${b.score}` : a.out && b.out ? "" : `${a.out ? "you fell" : fmtT(a.t)}, ${them()} ${b.out ? "fell" : fmtT(b.t)}`, k2 = S.duels[g], sub = `${score ? score + ". " : ""}Won ${k2.w}, lost ${k2.l}${k2.d ? `, drawn ${k2.d}` : ""}.`;
  /* the winner on his block, unless you're already doing something else */ setTimeout(() => { const G = SP.G, here = G.id === GAMES[g].id && $("#game").classList.contains("on"); if (here && (!G.on || document.querySelector("#g-body .over, .over"))) LOB().end({g, win, title: win > 0 ? "You won!" : win < 0 ? `${them()} won` : "A tie!", sub}); else SP.toast(txt); }, 2300);
  setTimeout(reset, 2200);
}
function reset() { clearTimeout(D.timer); RIDE.duel = null; if (window.SPENCER_DUEL) window.SPENCER_DUEL.bowl = null; D.st = "idle"; D.id = ""; D.hs = null; }

/* ---------- messages from the other phone ---------- */
NET.sub(/^app\/(kalina|frank)\/mp$/, (msg, s, parts) => {
  if (parts[1] !== NET.partner) return;
  let m; try { m = JSON.parse(msg.toString()); } catch (e) { return; }
  if (!m || !m.k || Date.now() - (m.t || 0) > 90000) return;
  if (m.k === "inv") return offer(m);
  if (m.k === "hs") { const h = theirs(m.h); if (h && D.pend && D.pend.id === m.id) D.pend.h = h; else if (h && D.hs && D.id === m.id) D.hs.them = h; else return; return LOB().repaint(); }      // another horse, while we wait
  if (m.id !== D.id) { if (m.k === "bye" && D.pend && D.pend.id === m.id) { D.pend = null; if (LOB().M.m === "offer") { LOB().home(); SP.toast(`${them()} cancelled.`); } } return; }
  if (m.k === "acc" && D.st === "inviting" && D.host) { const h = theirs(m.h); if (D.hs) { if (h) D.hs.them = h; else D.hs = null; } send({k: "go"}); countdown(); }
  else if (m.k === "dec" && D.st === "inviting") { reset(); LOB().home(); SP.toast(`${them()} can't play right now.`); }
  else if (m.k === "go" && D.st === "ready") countdown();
  else if (m.k === "bye") {
    if (D.st === "inviting" || D.st === "ready" || D.st === "count") { reset(); LOB().home(); SP.toast(`${them()} cancelled.`); return; }
    if (D.st === "play") {
      SP.toast(`${them()} left the game.`);
      if (RIDE.duel && RIDE.duel.ghost) RIDE.duel.ghost.gone = true;
      const B = window.SPENCER_DUEL.bowl; if (B) { B.doneThem = true; B.myTurn = !B.doneMe; B.remote = null; if (B.myTurn && B.game) B.game.rack(); }
      D.res.them = D.g === "race" ? {t: 1e9, z: 0, out: true} : {score: -1}; if (D.res.me) result(); else if (D.g === "bowl") checkBowlEnd();
    }
  }
  else if (m.k === "rs" && RIDE.duel) RIDE.duel.ghost = Object.assign(RIDE.duel.ghost || {}, {z: m.z, px: m.px, jy: m.jy, l: m.l});
  else if (m.k === "fin") { D.res.them = {t: m.tt, z: m.z, out: !!m.out}; if (RIDE.duel) RIDE.duel.ghost = Object.assign(RIDE.duel.ghost || {}, m.out ? {gone: true} : {fin: true, z: m.z}); result(); }
  else if (m.k === "bs") { const B = window.SPENCER_DUEL.bowl; if (B && !B.myTurn) B.remote = {pins: m.pins || [], ball: m.ball, msg: m.msg}; }
  else if (m.k === "bt") {
    const B = window.SPENCER_DUEL.bowl; if (!B) return;
    B.oppScore = m.s; B.oppFrame = m.f; D.res.them = {score: m.s}; if (m.last) B.doneThem = true;
    B.remote = null; B.myTurn = !B.doneMe; if (B.myTurn && B.game) B.game.rack(); else checkBowlEnd();
  }
});
window.SPENCER_DUEL = {bowl: null, D, invite, GAMES, horses, swap, /** the page was closed: whatever was waiting there is off */ left() { if (D.st === "inviting" || D.st === "ready" || D.st === "count") { send({k: "bye"}); reset(); } else if (D.pend && LOB().M.m === "offer") { /* the invitation stays open in the Play menu */ } }};

// leaving a game in the middle tells the other phone
SP.gameCloseHooks.push(id => { if (D.st === "play" && GAMES[D.g] && GAMES[D.g].id === id && !(D.res && D.res.me)) { send({k: "bye"}); setTimeout(reset, 0); } });

/* ---------- the Play menu ---------- */
for (const [g, v] of Object.entries(GAMES)) EXT["duel" + g] = {title: v.name, open: () => invite(g)};
SP.section({title: "Play together", order: -1, sleepOk: false, note: () => !NET.me ? "Connect once to play with each other." : SP.S.duelLast ? SP.esc(SP.S.duelLast.txt) : `Invite ${SP.esc(them())}. The game starts when both of you are in.`,
  items: () => Object.entries(GAMES).map(([g, v]) => ({id: "duel" + g, name: v.name, icon: v.icon, sub: () => {
    if (D.pend && D.pend.g === g && Date.now() - D.pend.at < 180000) return `${them()} is waiting – join!`;
    const k = (SP.S.duels || {})[g]; return k ? `won ${k.w} · lost ${k.l}` : online() ? `${them()} is online` : "invite";
  }}))});
})();
