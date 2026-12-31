/* Fishing waters + the fish book (v0.6.1, owner: "a book with different fish you can collect, in different categories, with the
   weight of the heaviest one caught; pages 3x3 so it's also a bingo with lots of acorns for a row and more for a full card; move on
   to a next fishing biome with new graphics, slightly harder catching, and newer, cooler, bigger fish").
   Five waters, each a 3x3 page: row 1 common, row 2 uncommon, row 3 rare (the last one legendary). Every line of three (rows,
   columns, diagonals) pays acorns once, a full card pays more. Six kinds in a water opens the next one.
   The canal has Dutch names, the Danube and the Black Sea Bulgarian ones. All fish are drawn in code (no images).
   The fishing game itself stays in arcade.js; it uses window.SPENCER_FISH. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => SP.esc ? SP.esc(s) : String(s);
const RARITY = ["Common", "Uncommon", "Rare"], RCOL = ["#6fa35a", "#4f86d6", "#b05bd6"], GOLD = "#e7b53a";
const W8 = [20, 20, 20, 10, 10, 9, 5, 4, 2];                     // bite odds per cell; a kind not yet in the book ×1.5
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const UNLOCK = 6;                                                // kinds caught in a water to open the next one
const lineBonus = W => 20 + W * 10, fullBonus = W => 120 + W * 60;
const F = (id, n, loc, k0, k1, look, fact) => ({id, n, loc, kg: [k0, k1], look, fact});

/* look: s shape (generic, eel, flat, ray, sun, oar, bike) · H height/length · b back, l belly, f fins · p pattern, pc its colour
   t tail (fork, round, moon, het, tri, none) · d dorsal (soft, spiny, long, sail, back, high, spines3, tiny, two) · bl bluntness
   x extras: barb whisk bill spear lure teeth fangs redeye snout duck redthroat lobes chinbarb gillspot sucker upmouth finlets
   glowbelly longanal scutes · e eye size */
const WATERS = [
  {id: "pond", n: "Lily pond", sub: "A warm evening on the jetty", lang: "", hard: 0, fish: [
    F("minnow", "Minnow", "", .005, .03, {H: .2, b: "#6f7d55", l: "#e8e2c8", f: "#a9a77a", p: "stripe", pc: "#3d4630", bl: .75}, "Lives in shoals. In spring the males get a red belly."),
    F("roach", "Roach", "", .1, .8, {H: .3, b: "#5d7480", l: "#eef0ea", f: "#d0664a", p: "scales", pc: "#ffffff", x: ["redeye"]}, "You can tell it by its red eyes."),
    F("perch", "Perch", "", .15, 1.5, {H: .32, b: "#6d8a3a", l: "#efe6b8", f: "#e0703a", p: "bars", pc: "#2e3a1a", d: "spiny", x: ["gillspot"]}, "Its front back fin is a row of sharp spines."),
    F("tench", "Tench", "", .5, 3.5, {H: .3, b: "#4f6a2a", l: "#c9b25a", f: "#40552a", t: "round", bl: .6, x: ["barb", "redeye"], e: .8}, "Called the doctor fish: people once thought its slime healed other fish."),
    F("crucian", "Crucian carp", "", .2, 1.8, {H: .42, b: "#8a6d2a", l: "#e6c66a", f: "#9a7a3a", p: "scales", pc: "#ffffff", bl: .7}, "Can survive for months without oxygen under the ice."),
    F("bream", "Bream", "", .5, 5, {H: .46, b: "#5e5a3e", l: "#d9c99a", f: "#6a6150", p: "scales", pc: "#ffffff", bl: .8, x: ["longanal"]}, "Deep and flat, it feeds head down in the mud."),
    F("carp", "Carp", "", 2, 18, {H: .34, b: "#6b5420", l: "#e8c25a", f: "#8a6a2a", p: "scales", pc: "#3a2a0a", d: "long", bl: .62, x: ["barb"]}, "A carp can live for more than 20 years."),
    F("koi", "Koi", "", 1, 12, {H: .32, b: "#f4f1ea", l: "#ffffff", f: "#f0e8e0", p: "koi", d: "long", bl: .62, x: ["barb"]}, "Japanese garden carp. Koi simply means carp in Japanese."),
    F("golden", "Golden fish", "", .5, 2.5, {H: .34, b: "#d99a14", l: "#ffe27a", f: "#f2c230", p: "gold", d: "long", bl: .7, t: "fork"}, "Legend says it grants a wish. Spencer wished for more acorns.")]},
  {id: "canal", n: "Amsterdam canal", sub: "Bridges, bikes and lights at dusk", lang: "Dutch", hard: 1, fish: [
    F("stickle", "Stickleback", "stekelbaars", .002, .008, {H: .25, b: "#5d7a5a", l: "#dfe6d6", f: "#9ab09a", d: "spines3", x: ["redthroat"], e: 1.2}, "The father builds a nest and guards the eggs."),
    F("sbream", "Silver bream", "kolblei", .1, .7, {H: .42, b: "#6a7680", l: "#f2f2ee", f: "#c9b0a0", p: "scales", pc: "#ffffff", x: ["longanal"]}, "Its fins are reddish close to the body."),
    F("ide", "Ide", "winde", .3, 3, {H: .28, b: "#5a6a70", l: "#e8e0c8", f: "#d06a4a", p: "scales", pc: "#ffffff"}, "A golden kind, the orfe, swims in many garden ponds."),
    F("eel", "Eel", "paling", .2, 3, {s: "eel", b: "#3d4a2a", l: "#d8cf9a", f: "#5a6a3a"}, "Born in the Sargasso Sea, it swims thousands of kilometres to reach Dutch water."),
    F("zander", "Zander", "snoekbaars", 1, 9, {H: .21, b: "#6a7660", l: "#e8e8dc", f: "#8a8a70", p: "bars", pc: "#38402c", d: "spiny", e: 1.3, x: ["teeth"]}, "Big glassy eyes let it hunt in murky water and at dusk."),
    F("mirror", "Mirror carp", "spiegelkarper", 3, 20, {H: .35, b: "#5e4a22", l: "#d9b25a", f: "#7a5a2a", p: "mirror", pc: "#ffe9a8", d: "long", bl: .6, x: ["barb"]}, "A carp with only a few big, shiny scales."),
    F("pike", "Pike", "snoek", 2, 16, {H: .17, b: "#4a5e2a", l: "#e6e2b8", f: "#8a7a3a", p: "lspots", pc: "#d8d88a", d: "back", bl: .9, pk: 1.05, x: ["duck", "teeth"]}, "Lies in wait and strikes in a split second."),
    F("bike", "Rusty bicycle", "oude fiets", 12, 19, {s: "bike"}, "Every year thousands of bikes are fished out of Amsterdam's canals."),
    F("grass", "Grass carp", "graskarper", 5, 30, {H: .24, b: "#5a6248", l: "#e2dcc0", f: "#6a6a50", p: "scales", pc: "#2a2e20", bl: .7}, "Put into Dutch canals on purpose, to eat the waterweed.")]},
  {id: "danube", n: "The Danube", sub: "Golden hour on the Bulgarian bank", lang: "Bulgarian", hard: 2, fish: [
    F("bleak", "Bleak", "уклей · ukley", .01, .06, {H: .2, b: "#6a8a8a", l: "#f6f6f2", f: "#c8d0d0", p: "stripe", pc: "#b8e0e0", x: ["upmouth"]}, "Its shiny scales were once used to make fake pearls."),
    F("chub", "Chub", "речен кефал · rechen kefal", .3, 4, {H: .25, b: "#4e5a50", l: "#e6e0cc", f: "#c8703a", p: "scales", pc: "#1e2a20", bl: .65}, "Eats almost anything, even berries that drop into the water."),
    F("barbel", "Barbel", "мряна · mryana", .5, 6, {H: .21, b: "#7a6a3a", l: "#e8d8a8", f: "#c87a4a", p: "spots", pc: "#4a3a1a", pk: 1.1, x: ["barb", "chinbarb"]}, "Feels for food on the bottom with four whiskers."),
    F("asp", "Asp", "распер · rasper", 1, 8, {H: .25, b: "#4e6070", l: "#f0f0ea", f: "#9aa0a0", p: "scales", pc: "#ffffff", x: ["teeth"]}, "A hunter that crashes into shoals at the surface."),
    F("sterlet", "Sterlet", "чига · chiga", .5, 4, {H: .15, b: "#5a5048", l: "#e8d8b8", f: "#7a6a5a", t: "het", d: "tiny", x: ["snout", "scutes"]}, "The smallest sturgeon of the Danube."),
    F("shad", "Pontic shad", "дунавска скумрия · dunavska skumriya", .2, 1, {H: .27, b: "#3d6a7a", l: "#f2f4f0", f: "#b0c0c0", p: "spotrow", pc: "#1e2a30"}, "Swims up the Danube from the Black Sea every spring to lay its eggs."),
    F("wels", "Wels catfish", "сом · som", 8, 80, {H: .2, b: "#3a3e2a", l: "#d8d0b8", f: "#4a4a3a", p: "mottle", pc: "#1e2214", t: "round", d: "tiny", bl: .45, pk: 1.45, x: ["whisk", "longanal"], e: .6}, "Europe's biggest river fish: it can grow longer than 2.5 metres."),
    F("russian", "Russian sturgeon", "руска есетра · ruska esetra", 5, 40, {H: .17, b: "#4a4a50", l: "#e8e0d0", f: "#5a5a60", t: "het", d: "tiny", x: ["snout", "scutes"]}, "Sturgeons have swum the earth since the time of the dinosaurs."),
    F("beluga", "Beluga sturgeon", "моруна · moruna", 60, 400, {H: .2, b: "#5a6470", l: "#eef0f0", f: "#6a7480", t: "het", d: "tiny", bl: .8, x: ["snout", "scutes"]}, "One of the biggest fish that swims up rivers. Giants of over a tonne were caught long ago.")]},
  {id: "blacksea", n: "Black Sea", sub: "A sunny breakwater near Varna", lang: "Bulgarian", hard: 3, fish: [
    F("sprat", "Sprat", "цаца · tsatsa", .005, .02, {H: .2, b: "#3d6a8a", l: "#f4f6f8", f: "#c0ccd8", p: "stripe", pc: "#d8eef8"}, "Fried tsatsa is a classic snack on the Bulgarian coast."),
    F("safrid", "Horse mackerel", "сафрид · safrid", .05, .4, {H: .24, b: "#3a6a6a", l: "#eef2f0", f: "#c8d0a0", p: "lat", pc: "#2a3a3a", e: 1.3}, "A row of bony plates runs along its side."),
    F("goby", "Round goby", "попче · popche", .02, .15, {H: .25, b: "#6a5a3a", l: "#d8ccaa", f: "#5a4a2a", p: "mottle", pc: "#3a2e1a", t: "round", bl: .5, pk: 1.5, x: ["sucker", "gillspot"], e: 1.2}, "Its belly fins form a sucker, so it can cling to rocks."),
    F("mullet", "Red mullet", "барбун · barbun", .05, .4, {H: .26, b: "#d0605a", l: "#f8e0d8", f: "#e8a090", p: "stripe", pc: "#f0c060", bl: .6, x: ["chinbarb"]}, "Searches the sand with two whiskers under its chin."),
    F("lefer", "Bluefish", "лефер · lefer", .5, 6, {H: .27, b: "#3a6a7a", l: "#eef2f2", f: "#8aa0a8", d: "spiny", x: ["teeth", "gillspot"]}, "A fierce hunter with razor-sharp teeth."),
    F("palamud", "Bonito", "паламуд · palamud", 1, 6, {H: .26, b: "#2a4a6a", l: "#eef0f2", f: "#5a6a7a", p: "obl", pc: "#14283e", t: "moon", d: "high", bl: .75, x: ["finlets"]}, "Races in fast shoals between the Black Sea and the Aegean."),
    F("kalkan", "Turbot", "калкан · kalkan", 2, 15, {s: "flat", b: "#7a6a4a", l: "#e8dcc0", f: "#8a7a5a", pc: "#4a3a22"}, "Both of its eyes sit on the same side of its head."),
    F("katran", "Spiny dogfish", "катран · katran", 2, 12, {H: .17, b: "#6a6e74", l: "#eeeeea", f: "#7a7e84", p: "dots", pc: "#f4f4f0", t: "het", d: "two", pk: 1.15, x: ["gills"]}, "A small shark with a spine in front of each back fin."),
    F("tuna", "Bluefin tuna", "риба тон · riba ton", 80, 450, {H: .3, b: "#1e3a6a", l: "#eef0f4", f: "#3a4a6a", t: "moon", d: "high", bl: .72, x: ["finlets"]}, "Bluefin tuna once hunted the Black Sea in great numbers.")]},
  {id: "ocean", n: "Open ocean", sub: "Midnight, far from any shore", lang: "", hard: 4, fish: [
    F("lantern", "Lanternfish", "", .002, .02, {H: .22, b: "#2a3448", l: "#8a98b0", f: "#4a5670", p: "glow", pc: "#6ff2ff", e: 1.5}, "Rows of glowing dots. One of the most common fish on earth."),
    F("hatchet", "Hatchetfish", "", .003, .02, {H: .6, b: "#7a8aa8", l: "#e8eef8", f: "#9aa8c0", p: "glow", pc: "#6ff2ff", bl: .55, pk: 1.6, x: ["glowbelly"], e: 1.6}, "The lights on its belly hide its shadow from hunters below."),
    F("viper", "Viperfish", "", .02, .1, {H: .14, b: "#1e2a3a", l: "#3a5068", f: "#2a3a4a", p: "glow", pc: "#6ff2ff", x: ["fangs"], e: 1.3}, "Its fangs are so long they don't fit inside its mouth."),
    F("angler", "Anglerfish", "", .5, 20, {H: .58, b: "#3a2a22", l: "#5a443a", f: "#4a3a30", t: "round", d: "tiny", bl: .5, pk: 1.7, x: ["lure", "teeth"], e: .8}, "Goes fishing with its own glowing lure."),
    F("sword", "Swordfish", "", 30, 300, {H: .2, b: "#3a3a5a", l: "#d8d8e0", f: "#4a4a6a", t: "moon", d: "high", x: ["bill"]}, "It can warm its eyes and brain to see better in cold, deep water."),
    F("sunfish", "Ocean sunfish", "", 200, 1000, {s: "sun", b: "#8a929a", l: "#d8dce0", f: "#7a828a", pc: "#6a7078"}, "One of the heaviest bony fish in the world."),
    F("marlin", "Blue marlin", "", 100, 600, {H: .22, b: "#1e3a7a", l: "#eef0f6", f: "#2a4a8a", p: "bars", pc: "#8ac8f0", t: "moon", d: "sail", x: ["spear"]}, "One of the fastest fish in the ocean."),
    F("oar", "Giant oarfish", "", 30, 250, {s: "oar", b: "#c8ccd8", l: "#e8eaf0", f: "#d83a3a"}, "The longest bony fish. It may be where sea-serpent stories come from."),
    F("coela", "Coelacanth", "", 30, 90, {H: .28, b: "#2a3e6a", l: "#4a5e8a", f: "#2a3e6a", p: "dots", pc: "#e8f0ff", t: "tri", bl: .7, x: ["lobes"], e: 1.1}, "Thought to have died out with the dinosaurs, until one was caught in 1938.")]},
];
WATERS.forEach((W, wi) => W.fish.forEach((f, i) => { f.w = wi; f.i = i; f.key = W.id + "." + f.id; }));

/* ---------- the book's state (SP.S.fish, saved with the rest) ---------- */
function st() {
  const S = SP.S; if (!S.fish || typeof S.fish !== "object") S.fish = {};
  const f = S.fish; if (f.w == null) f.w = 0; if (!f.open) f.open = 1; f.c = f.c || {}; f.lines = f.lines || {}; f.full = f.full || {};
  f.open = clamp(f.open, 1, WATERS.length); f.w = clamp(f.w, 0, f.open - 1); return f;
}
const has = (W, i) => !!st().c[WATERS[W].fish[i].key];
const kinds = W => WATERS[W].fish.filter((_, i) => has(W, i)).length;
const doneLines = W => st().lines[WATERS[W].id] || [];
function fmtKg(kg) { if (kg < 1) return `${Math.max(1, Math.round(kg * 1000))} g`; if (kg < 10) return `${kg.toFixed(1)} kg`; return `${Math.round(kg)} kg`; }
function pick(W) {
  const ws = W8.map((p, i) => p * (has(W, i) ? 1 : 1.5)), tot = ws.reduce((a, b) => a + b, 0); let r = Math.random() * tot;
  for (let i = 0; i < 9; i++) { r -= ws[i]; if (r <= 0) return i; } return 0;
}
function rollKg(f) { const [a, b] = f.kg, q = Math.pow(Math.random(), 2.2); const kg = a + (b - a) * q; return +kg.toPrecision(3); }
function strength(W, i) { return [.38, .62, .9][Math.floor(i / 3)] + (i === 8 ? .18 : 0) + W * .07; }
function pts(W, i, kg) { const f = WATERS[W].fish[i], q = clamp((kg - f.kg[0]) / (f.kg[1] - f.kg[0]), 0, 1), base = i === 8 ? 140 : [10, 28, 60][Math.floor(i / 3)];
  return 2 * Math.round(base * (1 + .45 * W) * (.85 + .5 * q) / 2); }   // even, so the acorns (half) come out whole
function record(W, i, kg) {
  const s = st(), f = WATERS[W].fish[i], prev = s.c[f.key], out = {isNew: !prev, rec: !!prev && kg > prev[1], prev: prev ? prev[1] : 0, lines: [], full: false, bonus: 0, unlocked: null};
  s.c[f.key] = [(prev ? prev[0] : 0) + 1, Math.max(kg, prev ? prev[1] : 0)];
  if (out.isNew) {
    const got = new Set(WATERS[W].fish.map((_, k) => k).filter(k => has(W, k))), done = new Set(doneLines(W));
    LINES.forEach((L, li) => { if (!done.has(li) && L.every(k => got.has(k))) { out.lines.push(li); done.add(li); out.bonus += lineBonus(W); } });
    s.lines[WATERS[W].id] = [...done];
    if (got.size === 9 && !s.full[WATERS[W].id]) { s.full[WATERS[W].id] = 1; out.full = true; out.bonus += fullBonus(W); }
    if (W === s.open - 1 && s.open < WATERS.length && got.size >= UNLOCK) { s.open++; out.unlocked = s.open - 1; }
  }
  if (out.bonus) SP.gain(Math.round(out.bonus * .6), out.bonus); else SP.save();
  return out;
}

/* ---------- fish, drawn in code ---------- */
function rnd(seed) { let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
function drawFish(c, f, x, y, L, o = {}) {
  const k = f.look; c.save(); c.translate(x, y); if (o.dir < 0) c.scale(-1, 1); if (o.wig) c.rotate(o.wig * .12);
  c.lineJoin = c.lineCap = "round";
  const P = {k, L, sil: o.sil, r: rnd(f.id), col: v => o.sil || v, glow: o.glow !== false};
  ({eel, flat, ray, sun, oar, bike}[k.s] || generic)(c, P, o);
  c.restore();
}
function eye(c, P, x, y, r) {
  if (P.sil) return;
  const red = (P.k.x || []).includes("redeye");
  c.fillStyle = "#fffdf4"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = red ? "#c8301e" : "#d8b04a"; c.beginPath(); c.arc(x, y, r * .78, 0, TAU); c.fill();
  c.fillStyle = "#111"; c.beginPath(); c.arc(x + r * .12, y, r * .5, 0, TAU); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(x + r * .3, y - r * .3, r * .2, 0, TAU); c.fill();
}
function finFill(c, P, a = .92) { c.fillStyle = P.col(P.k.f || "#888"); c.globalAlpha = P.sil ? 1 : a; c.fill(); c.globalAlpha = 1; }
function generic(c, P) {
  const {k, L} = P, X = k.x || [], H = k.H || .28, n = 32, tb = -L * .5 + L * (k.tl ?? .16), nx = L * .5 - (X.includes("snout") ? L * .1 : 0), hb = H * L * .5;
  const pr = []; for (let i = 0; i <= n; i++) { const u = i / n, x = tb + (nx - tb) * u, p = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, k.pk ?? 1.25))), k.bl ?? .8), hh = hb * (p + .24 * Math.pow(1 - u, 3)); pr.push([x, -hh, hh * (k.be ?? .95)]); }
  const xA = u => tb + (nx - tb) * u, tA = u => pr[Math.round(clamp(u, 0, 1) * n)][1], bA = u => pr[Math.round(clamp(u, 0, 1) * n)][2];
  const s = hb * .24, x0 = -L * .5, T = hb * (k.ts ?? 1);
  // tail
  const t = k.t || "fork"; c.beginPath();
  if (t === "fork") { c.moveTo(tb + 3, -s); c.quadraticCurveTo(x0 + L * .05, -T * .6, x0 - L * .01, -T); c.lineTo(x0 + L * .075, 0); c.lineTo(x0 - L * .01, T); c.quadraticCurveTo(x0 + L * .05, T * .6, tb + 3, s); }
  else if (t === "round") { c.moveTo(tb + 3, -s); c.bezierCurveTo(x0 - L * .03, -T * 1.05, x0 - L * .03, T * 1.05, tb + 3, s); }
  else if (t === "moon") { c.moveTo(tb + 3, -s * .5); c.quadraticCurveTo(x0 + L * .07, -T * .5, x0 - L * .03, -T * 1.25); c.quadraticCurveTo(x0 + L * .1, 0, x0 - L * .03, T * 1.25); c.quadraticCurveTo(x0 + L * .07, T * .5, tb + 3, s * .5); }
  else if (t === "het") { c.moveTo(tb + 3, -s); c.quadraticCurveTo(x0 + L * .02, -T * .8, x0 - L * .05, -T * 1.25); c.quadraticCurveTo(x0 + L * .04, -T * .1, x0 + L * .08, T * .2); c.quadraticCurveTo(x0 + L * .07, T * .75, x0 + L * .1, T * .8); c.lineTo(tb + 3, s); }
  else if (t === "tri") { c.moveTo(tb + 3, -s); c.bezierCurveTo(x0 + L * .02, -T * 1.1, x0 - L * .02, -T * .5, x0 - L * .02, -T * .18); c.lineTo(x0 - L * .07, 0); c.lineTo(x0 - L * .02, T * .18); c.bezierCurveTo(x0 - L * .02, T * .5, x0 + L * .02, T * 1.1, tb + 3, s); }
  if (t !== "none") { c.closePath(); finFill(c, P); if (!P.sil) { c.strokeStyle = "#0000001f"; c.lineWidth = 1; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(tb, i * s * .25); c.lineTo(x0 + L * .03, i * T * .27); c.stroke(); } } }
  // fins behind the body
  const d = k.d || "soft", fin = (u0, u1, hgt, top = true, spiky = 0) => {
    const sg = top ? -1 : 1, yA = top ? tA : bA; c.beginPath(); c.moveTo(xA(u0), yA(u0) * .9);
    if (spiky) { const m = spiky; for (let i = 0; i <= m; i++) { const u = u0 + (u1 - u0) * i / m, hh = hgt * (1 - .45 * Math.abs(i / m - .35)); c.lineTo(xA(u), yA(u) + sg * hh); if (i < m) { const um = u0 + (u1 - u0) * (i + .5) / m; c.lineTo(xA(um), yA(um) + sg * hh * .45); } } }
    else { c.quadraticCurveTo(xA(u0 + (u1 - u0) * .15), yA(u0) + sg * hgt * 1.15, xA(u0 + (u1 - u0) * .55), yA(u0 + (u1 - u0) * .55) + sg * hgt * .8); c.quadraticCurveTo(xA(u1), yA(u1) + sg * hgt * .2, xA(u1), yA(u1) * .9); }
    c.closePath(); finFill(c, P, .88);
  };
  if (d === "soft") fin(.38, .62, hb * .55);
  else if (d === "spiny") { fin(.24, .44, hb * .42); fin(.48, .72, hb * .62, true, 7); }
  else if (d === "long") fin(.2, .68, hb * .42);
  else if (d === "sail") { c.beginPath(); c.moveTo(xA(.88), tA(.88)); c.quadraticCurveTo(xA(.8), tA(.8) - hb * 2.4, xA(.6), tA(.6) - hb * 1.5); c.quadraticCurveTo(xA(.4), tA(.4) - hb * .8, xA(.25), tA(.25)); c.closePath(); finFill(c, P, .85);
    if (!P.sil) { c.strokeStyle = "#0000002a"; c.lineWidth = 1; for (let u = .3; u < .86; u += .05) { c.beginPath(); c.moveTo(xA(u), tA(u)); c.lineTo(xA(u) - L * .01, tA(u) - hb * (u > .7 ? 2.2 - (.86 - u) * 4 : .8 + (u - .3) * 3.2)); c.stroke(); } } }
  else if (d === "back") fin(.14, .3, hb * .65);
  else if (d === "high") { c.beginPath(); c.moveTo(xA(.58), tA(.58)); c.quadraticCurveTo(xA(.62), tA(.62) - hb * 1.3, xA(.52), tA(.52) - hb * 1.25); c.quadraticCurveTo(xA(.52), tA(.52) - hb * .3, xA(.46), tA(.46)); c.closePath(); finFill(c, P); fin(.2, .3, hb * .25); }
  else if (d === "spines3") { c.strokeStyle = P.col(k.f); c.lineWidth = Math.max(1, L * .012); for (const u of [.7, .6, .5]) { c.beginPath(); c.moveTo(xA(u), tA(u)); c.lineTo(xA(u) - L * .02, tA(u) - hb * (u === .5 ? .35 : .55)); c.stroke(); } fin(.18, .4, hb * .45); }
  else if (d === "tiny") fin(.55, .63, hb * .5);
  else if (d === "two") { fin(.62, .72, hb * .55); fin(.26, .36, hb * .5); if (!P.sil) { c.strokeStyle = "#fff8"; c.lineWidth = 1.4; for (const u of [.72, .36]) { c.beginPath(); c.moveTo(xA(u), tA(u)); c.lineTo(xA(u) - L * .02, tA(u) - hb * .55); c.stroke(); } } }
  if (X.includes("longanal")) fin(.06, .5, hb * .4, false); else if (d !== "two") fin(.2, .34, hb * .42, false);
  fin(.48, .56, hb * .4, false);
  if (X.includes("finlets") && !P.sil) { c.fillStyle = "#f2c94c"; for (let u = .03; u < .18; u += .035) for (const top of [1, 0]) { const yy = top ? tA(u) : bA(u); c.beginPath(); c.moveTo(xA(u), yy); c.lineTo(xA(u + .02), yy); c.lineTo(xA(u) - L * .008, yy + (top ? -1 : 1) * hb * .22); c.closePath(); c.fill(); } }
  // the body
  const body = () => { c.beginPath(); pr.forEach(([x, tt], i) => i ? c.lineTo(x, tt) : c.moveTo(x, tt)); if (X.includes("snout")) { c.quadraticCurveTo(nx + L * .06, tA(1) - hb * .05, nx + L * .1, hb * .12); c.quadraticCurveTo(nx + L * .05, hb * .3, nx, pr[n][2]); } for (let i = n; i >= 0; i--) c.lineTo(pr[i][0], pr[i][2]); c.closePath(); };
  body(); if (P.sil) { c.fillStyle = P.sil; c.fill(); return; }
  const g = c.createLinearGradient(0, -hb, 0, hb); g.addColorStop(0, k.b); g.addColorStop(.42, mix(k.b, k.l, .45)); g.addColorStop(.62, k.l); g.addColorStop(1, k.l); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip(); pattern(c, P, {xA, tA, bA, hb, tb, nx, n});
  const sh = c.createLinearGradient(0, -hb, 0, hb); sh.addColorStop(0, "#ffffff00"); sh.addColorStop(.3, "#ffffff2e"); sh.addColorStop(.45, "#ffffff00"); sh.addColorStop(1, "#00000024"); c.fillStyle = sh; c.fillRect(-L, -hb * 2, L * 2, hb * 4);
  c.restore();
  c.strokeStyle = "#00000030"; c.lineWidth = Math.max(.8, L * .006); body(); c.stroke();
  // lateral line, gill, pectoral
  if (k.p !== "lat" && k.p !== "glow") { c.strokeStyle = "#ffffff38"; c.lineWidth = Math.max(.7, L * .004); c.beginPath(); for (let u = .02; u < .8; u += .04) { const yy = tA(u) * .45 + bA(u) * .25; u < .03 ? c.moveTo(xA(u), yy) : c.lineTo(xA(u), yy); } c.stroke(); }
  const gu = X.includes("snout") ? .86 : .78; c.strokeStyle = "#00000038"; c.lineWidth = Math.max(1, L * .008); c.beginPath(); c.moveTo(xA(gu) + L * .01, tA(gu) * .75); c.quadraticCurveTo(xA(gu) - L * .035, 0, xA(gu) + L * .01, bA(gu) * .75); c.stroke();
  if (X.includes("gills")) { for (let i = 0; i < 4; i++) { const xx = xA(.8) + i * L * .012; c.beginPath(); c.moveTo(xx, tA(.8) * .2); c.lineTo(xx, bA(.8) * .45); c.stroke(); } }
  c.save(); c.translate(xA(gu - .06), bA(gu - .06) * .35); c.rotate(.5); c.beginPath(); c.ellipse(-hb * .3, 0, hb * .42, hb * .16, 0, 0, TAU); finFill(c, P, .8); c.restore();
  if (X.includes("lobes")) for (const [u, top] of [[.3, 0], [.5, 0], [.62, 1], [.68, 0]]) { const yy = top ? tA(u) : bA(u); c.save(); c.translate(xA(u), yy); c.rotate(top ? -2.4 : 2.4); c.fillStyle = k.b; c.beginPath(); c.ellipse(0, 0, hb * .42, hb * .16, 0, 0, TAU); c.fill(); c.fillStyle = mix(k.f, "#ffffff", .2); c.beginPath(); c.ellipse(hb * .42, 0, hb * .25, hb * .2, 0, 0, TAU); c.fill(); c.restore(); }
  if (X.includes("sucker")) { c.fillStyle = mix(k.f, "#000000", .1); c.beginPath(); c.ellipse(xA(.68), bA(.68) + hb * .08, hb * .3, hb * .14, 0, 0, TAU); c.fill(); }
  if (X.includes("redthroat")) { c.fillStyle = "#e0402a"; c.globalAlpha = .75; c.beginPath(); c.ellipse(xA(.82), bA(.82) * .6, L * .07, hb * .3, -.2, 0, TAU); c.fill(); c.globalAlpha = 1; }
  if (X.includes("gillspot")) { c.fillStyle = "#1a1a1a"; c.globalAlpha = .7; c.beginPath(); c.arc(d === "spiny" && k.p === "bars" ? xA(.52) : xA(gu - .07), d === "spiny" && k.p === "bars" ? tA(.52) - hb * .32 : 0, hb * .13, 0, TAU); c.fill(); c.globalAlpha = 1; }
  if (X.includes("glowbelly") && P.glow) { c.save(); c.shadowColor = "#6ff2ff"; c.shadowBlur = 8; c.fillStyle = "#bff8ff"; for (let u = .2; u < .85; u += .07) { c.beginPath(); c.arc(xA(u), bA(u) * .82, Math.max(1.3, L * .012), 0, TAU); c.fill(); } c.restore(); }
  // head: snout, mouth, whiskers, bill, lure, teeth
  const ex = xA(k.eu ?? (X.includes("snout") ? .93 : .89)), ey = tA(.89) * .42, er = Math.max(1.6, L * .032 * (k.e ?? 1));
  const mx = X.includes("snout") ? nx + L * .03 : nx, my = X.includes("snout") ? hb * .26 : X.includes("upmouth") ? -hb * .1 : hb * .08;
  c.strokeStyle = "#00000060"; c.lineWidth = Math.max(1, L * .008); c.beginPath(); c.moveTo(mx, my); c.lineTo(mx - L * .045, my + hb * (X.includes("upmouth") ? -.05 : .1)); c.stroke();
  if (X.includes("barb") || X.includes("snout")) { c.strokeStyle = mix(k.b, k.l, .5); c.lineWidth = Math.max(1, L * .007); for (const dx of [0, L * .025]) { c.beginPath(); c.moveTo(mx - dx - L * .01, my + 1); c.quadraticCurveTo(mx - dx, my + hb * .25, mx - dx - L * .02, my + hb * .38); c.stroke(); } }
  if (X.includes("chinbarb")) { c.strokeStyle = "#f2e0b0"; c.lineWidth = Math.max(1, L * .008); c.beginPath(); c.moveTo(mx - L * .05, bA(.95)); c.quadraticCurveTo(mx - L * .02, bA(.95) + hb * .35, mx + L * .01, bA(.95) + hb * .32); c.stroke(); }
  if (X.includes("whisk")) { c.strokeStyle = mix(k.b, "#000000", .2); c.lineWidth = Math.max(1, L * .009); c.beginPath(); c.moveTo(mx - L * .02, -hb * .1); c.bezierCurveTo(mx + L * .1, -hb * .5, mx + L * .14, hb * .4, mx + L * .06, hb * 1.1); c.stroke();
    c.lineWidth = Math.max(.8, L * .005); for (const dx of [.04, .07]) { c.beginPath(); c.moveTo(mx - L * dx, bA(.95) * .9); c.quadraticCurveTo(mx - L * dx + L * .01, bA(.95) + hb * .3, mx - L * dx - L * .01, bA(.95) + hb * .45); c.stroke(); } }
  if (X.includes("bill") || X.includes("spear")) { const len = X.includes("bill") ? L * .34 : L * .26, th = X.includes("bill") ? hb * .14 : hb * .08; c.fillStyle = mix(k.b, "#ffffff", .25); c.beginPath(); c.moveTo(nx - L * .03, -th * 1.6); c.lineTo(nx + len, -th * .2); c.lineTo(nx - L * .03, th * 1.2); c.closePath(); c.fill(); }
  if (X.includes("duck")) { c.strokeStyle = "#00000050"; c.beginPath(); c.moveTo(nx, hb * .02); c.lineTo(nx - L * .1, hb * .12); c.stroke(); }
  if (X.includes("teeth") || X.includes("fangs")) { c.fillStyle = "#fffdf0"; const big = X.includes("fangs") ? 2.2 : 1; for (let i = 0; i < (big > 1 ? 4 : 5); i++) { const tx = mx - L * .01 - i * L * .018; c.beginPath(); c.moveTo(tx, my - 1); c.lineTo(tx - L * .006, my + hb * .22 * big); c.lineTo(tx - L * .012, my - 1); c.fill(); } }
  if (X.includes("lure")) { c.strokeStyle = mix(k.b, "#ffffff", .2); c.lineWidth = Math.max(1, L * .01); const lx = nx + L * .12, ly = -hb * 1.35; c.beginPath(); c.moveTo(xA(.8), tA(.8)); c.quadraticCurveTo(xA(.95), -hb * 1.7, lx, ly); c.stroke();
    c.save(); if (P.glow) { c.shadowColor = "#9ff8ff"; c.shadowBlur = 14; } c.fillStyle = "#dffcff"; c.beginPath(); c.arc(lx, ly, Math.max(2, L * .03), 0, TAU); c.fill(); c.restore(); }
  eye(c, P, ex, ey, er);
}
function mix(a, b, t) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
function pattern(c, P, G) {
  const {k, L, r} = P, {xA, tA, bA, hb} = G, pc = k.pc || "#000000", p = k.p;
  if (p === "bars") { c.fillStyle = pc; c.globalAlpha = .55; for (let i = 0; i < (k.nb || 6); i++) { const u = .16 + i * .11; c.beginPath(); c.moveTo(xA(u) - L * .015, tA(u) - 2); c.lineTo(xA(u) + L * .02, tA(u) - 2); c.lineTo(xA(u) + L * .008, tA(u) + (bA(u) - tA(u)) * .7); c.lineTo(xA(u) - L * .02, tA(u) + (bA(u) - tA(u)) * .62); c.fill(); } c.globalAlpha = 1; }
  else if (p === "spots" || p === "dots" || p === "lspots") { c.fillStyle = pc; c.globalAlpha = p === "spots" ? .5 : .85; for (let i = 0; i < 26; i++) { const u = .08 + r() * .78, v = r() * .7; c.beginPath(); c.ellipse(xA(u), tA(u) + (bA(u) - tA(u)) * v, L * (p === "lspots" ? .016 : .009), L * (p === "lspots" ? .009 : .009), 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  else if (p === "scales") { c.strokeStyle = pc; c.globalAlpha = .18; c.lineWidth = Math.max(.6, L * .004); const sz = L * .045; for (let x = xA(.05); x < xA(.82); x += sz * .8) for (let y = -hb; y < hb; y += sz * .7) { const off = (Math.round((y + hb) / (sz * .7)) % 2) * sz * .4; c.beginPath(); c.arc(x + off, y, sz * .45, -1.2, 1.2); c.stroke(); } c.globalAlpha = 1; }
  else if (p === "mirror") { for (let i = 0; i < 9; i++) { const u = .15 + r() * .65, top = r() < .5; const yy = top ? tA(u) * .75 : tA(u) * .1 + bA(u) * .1; c.fillStyle = pc; c.globalAlpha = .55; c.beginPath(); c.ellipse(xA(u), yy, L * .035, hb * .2, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  else if (p === "koi") { for (const [u, v, rr, col] of [[.7, -.4, .11, "#e8481e"], [.42, -.3, .12, "#e8481e"], [.55, .1, .07, "#1c1c1c"], [.25, -.2, .07, "#e8481e"], [.32, .2, .05, "#1c1c1c"], [.86, -.1, .06, "#e8481e"]]) { c.fillStyle = col; c.beginPath(); c.ellipse(xA(u), hb * v, L * rr * .9, L * rr * .6, r() * 2, 0, TAU); c.fill(); } }
  else if (p === "stripe") { c.fillStyle = pc; c.globalAlpha = .6; c.beginPath(); for (let u = .02; u <= .86; u += .04) { const yy = tA(u) * .2 + bA(u) * .05; u < .03 ? c.moveTo(xA(u), yy - hb * .1) : c.lineTo(xA(u), yy - hb * .1); } for (let u = .86; u >= .02; u -= .04) c.lineTo(xA(u), tA(u) * .2 + bA(u) * .05 + hb * .1); c.fill(); c.globalAlpha = 1; }
  else if (p === "lat") { c.strokeStyle = pc; c.lineWidth = Math.max(1, L * .012); c.beginPath(); for (let u = .02; u < .8; u += .03) { const yy = tA(u) * .3 + (u < .45 ? 0 : (u - .45) * -hb * .6); u < .03 ? c.moveTo(xA(u), yy) : c.lineTo(xA(u), yy); } c.stroke(); c.fillStyle = "#ffffff80"; for (let u = .04; u < .45; u += .035) { c.beginPath(); c.arc(xA(u), tA(u) * .3, L * .006, 0, TAU); c.fill(); } }
  else if (p === "glow") { c.save(); if (P.glow) { c.shadowColor = pc; c.shadowBlur = 6; } c.fillStyle = mix(pc, "#ffffff", .4); for (const v of [.55, .8]) for (let u = .12; u < .84; u += .07) { c.beginPath(); c.arc(xA(u), tA(u) + (bA(u) - tA(u)) * v, Math.max(1, L * .01), 0, TAU); c.fill(); } c.restore(); }
  else if (p === "obl") { c.strokeStyle = pc; c.globalAlpha = .7; c.lineWidth = Math.max(1, L * .012); for (let i = 0; i < 7; i++) { const u = .15 + i * .09; c.beginPath(); c.moveTo(xA(u), tA(u)); c.lineTo(xA(u) + L * .06, tA(u) * .1); c.stroke(); } c.globalAlpha = 1; }
  else if (p === "mottle") { c.fillStyle = pc; c.globalAlpha = .35; for (let i = 0; i < 18; i++) { const u = .05 + r() * .82; c.beginPath(); c.ellipse(xA(u), tA(u) * (.2 + r() * .7), L * (.02 + r() * .03), hb * (.1 + r() * .14), r() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  else if (p === "gold") { c.fillStyle = "#fff6c4"; c.globalAlpha = .45; for (let i = 0; i < 4; i++) { const u = .2 + i * .17; c.beginPath(); c.moveTo(xA(u), -hb * 1.2); c.lineTo(xA(u) + L * .04, -hb * 1.2); c.lineTo(xA(u) - L * .04, hb * 1.2); c.lineTo(xA(u) - L * .08, hb * 1.2); c.fill(); } c.globalAlpha = 1; }
  else if (p === "spotrow") { c.fillStyle = pc; c.globalAlpha = .7; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(xA(.74 - i * .06), tA(.74 - i * .06) * .45, L * .011 * (1 - i * .15), 0, TAU); c.fill(); } c.globalAlpha = 1; }
  if ((k.x || []).includes("scutes")) { c.fillStyle = mix(k.l, "#ffffff", .3); for (const v of [.02, .5, .85]) for (let u = .1; u < .86; u += .055) { const yy = tA(u) + (bA(u) - tA(u)) * v, sz = L * .012; c.beginPath(); c.moveTo(xA(u) - sz, yy); c.lineTo(xA(u), yy - sz * .7); c.lineTo(xA(u) + sz, yy); c.lineTo(xA(u), yy + sz * .7); c.fill(); } }
}
function eel(c, P, o) {
  const {L, k} = P, n = 40, top = [], bot = [], ph = o.ph || 0;
  for (let i = 0; i <= n; i++) { const u = i / n, x = -L * .5 + L * u, y = Math.sin(u * TAU * 1.1 + ph) * L * .05 * (1 - u * .7), wd = L * .078 * (u < .85 ? .3 + .7 * Math.min(1, u / .45) : 1 - (u - .85) / .15 * .45); top.push([x, y - wd / 2]); bot.push([x, y + wd / 2]); }
  // fin fringe
  c.beginPath(); top.slice(0, 26).forEach(([x, y], i) => i ? c.lineTo(x, y - L * .012 * (1 - i / 26 * .3)) : c.moveTo(x - L * .01, y)); for (let i = 25; i >= 0; i--) c.lineTo(top[i][0], top[i][1]); c.closePath(); finFill(c, P, .8);
  c.beginPath(); bot.slice(0, 22).forEach(([x, y], i) => i ? c.lineTo(x, y + L * .01) : c.moveTo(x - L * .01, y)); for (let i = 21; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); finFill(c, P, .8);
  c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = n; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath();
  if (P.sil) { c.fillStyle = P.sil; c.fill(); return; }
  const g = c.createLinearGradient(0, -L * .05, 0, L * .05); g.addColorStop(0, k.b); g.addColorStop(.55, mix(k.b, k.l, .5)); g.addColorStop(1, k.l); c.fillStyle = g; c.fill();
  c.strokeStyle = "#00000030"; c.lineWidth = 1; c.stroke();
  const hx = top[n - 3][0], hy = (top[n - 3][1] + bot[n - 3][1]) / 2; c.save(); c.translate(hx - L * .06, hy + L * .012); c.beginPath(); c.ellipse(0, 0, L * .018, L * .009, .5, 0, TAU); finFill(c, P); c.restore();
  eye(c, P, hx, hy - L * .008, Math.max(1.4, L * .01));
}
function flat(c, P) {
  const {L, k} = P;
  c.beginPath(); c.moveTo(-L * .36, 0); c.lineTo(-L * .5, -L * .12); c.quadraticCurveTo(-L * .46, 0, -L * .5, L * .12); c.closePath(); finFill(c, P);
  c.beginPath(); c.ellipse(0, 0, L * .4, L * .34, 0, 0, TAU); finFill(c, P, .9);
  c.beginPath(); c.ellipse(L * .02, 0, L * .34, L * .29, 0, 0, TAU);
  if (P.sil) { c.fillStyle = P.sil; c.fill(); return; }
  const g = c.createRadialGradient(L * .05, -L * .05, 0, 0, 0, L * .36); g.addColorStop(0, mix(k.b, "#ffffff", .15)); g.addColorStop(1, k.b); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.fillStyle = k.pc; c.globalAlpha = .4; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((P.r() - .5) * L * .6, (P.r() - .5) * L * .5, L * (.01 + P.r() * .025), 0, TAU); c.fill(); }
  c.globalAlpha = .5; c.fillStyle = mix(k.b, "#ffffff", .4); for (let i = 0; i < 30; i++) { c.beginPath(); c.arc((P.r() - .5) * L * .6, (P.r() - .5) * L * .5, L * .006, 0, TAU); c.fill(); } c.restore();
  c.strokeStyle = "#00000040"; c.lineWidth = 1; c.beginPath(); c.moveTo(L * .2, L * .02); c.quadraticCurveTo(L * .28, L * .1, L * .33, L * .04); c.stroke();
  eye(c, P, L * .24, -L * .1, Math.max(1.6, L * .022)); eye(c, P, L * .19, -L * .17, Math.max(1.6, L * .02));
}
function ray(c, P) { flat(c, P); }
function sun(c, P) {
  const {L, k} = P;
  c.beginPath(); c.moveTo(-L * .02, -L * .3); c.quadraticCurveTo(-L * .12, -L * .54, -L * .22, -L * .56); c.quadraticCurveTo(-L * .22, -L * .38, -L * .24, -L * .2); c.closePath(); finFill(c, P);
  c.beginPath(); c.moveTo(-L * .02, L * .3); c.quadraticCurveTo(-L * .12, L * .54, -L * .22, L * .56); c.quadraticCurveTo(-L * .22, L * .38, -L * .24, L * .2); c.closePath(); finFill(c, P);
  c.beginPath(); c.moveTo(-L * .28, -L * .26); for (let i = 0; i <= 8; i++) { const y = -L * .26 + i * L * .065; c.quadraticCurveTo(-L * .36, y + L * .03, -L * .28, y + L * .065); } c.lineTo(-L * .1, L * .2); c.lineTo(-L * .1, -L * .2); c.closePath(); finFill(c, P);
  c.beginPath(); c.ellipse(L * .04, 0, L * .34, L * .33, 0, 0, TAU);
  if (P.sil) { c.fillStyle = P.sil; c.fill(); return; }
  const g = c.createLinearGradient(0, -L * .33, 0, L * .33); g.addColorStop(0, k.b); g.addColorStop(1, k.l); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.fillStyle = k.pc; c.globalAlpha = .35; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((P.r() - .4) * L * .5, (P.r() - .5) * L * .5, L * .04, L * .02, P.r() * 3, 0, TAU); c.fill(); } c.restore();
  c.strokeStyle = "#00000030"; c.lineWidth = 1; c.beginPath(); c.ellipse(L * .04, 0, L * .34, L * .33, 0, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(L * .18, L * .04, L * .04, L * .02, .6, 0, TAU); finFill(c, P);
  c.fillStyle = "#4a4a50"; c.beginPath(); c.arc(L * .37, L * .03, L * .012, 0, TAU); c.fill();
  eye(c, P, L * .28, -L * .06, Math.max(1.8, L * .025));
}
function oar(c, P, o) {
  const {L, k} = P, n = 50, top = [], bot = [], ph = o.ph || 0;
  for (let i = 0; i <= n; i++) { const u = i / n, x = -L * .5 + L * u, y = Math.sin(u * TAU * .8 + ph) * L * .03, wd = L * .07 * (u > .92 ? 1 - (u - .92) / .08 * .5 : .25 + .75 * Math.min(1, u / .6)); top.push([x, y - wd / 2]); bot.push([x, y + wd / 2]); }
  c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y - L * .014) : c.moveTo(x, y)); for (let i = n; i >= 0; i--) c.lineTo(top[i][0], top[i][1]); c.closePath(); c.fillStyle = P.col(k.f); c.fill();
  if (!P.sil) { c.strokeStyle = P.col(k.f); c.lineWidth = Math.max(1, L * .006); for (let i = 0; i < 6; i++) { const [x, y] = top[n - 3]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - L * .03 - i * L * .015, y - L * .08 - i * L * .01, x - L * .1 - i * L * .02, y - L * .05 - i * L * .015); c.stroke(); } }
  c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = n; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath();
  if (P.sil) { c.fillStyle = P.sil; c.fill(); return; }
  const g = c.createLinearGradient(0, -L * .03, 0, L * .03); g.addColorStop(0, k.b); g.addColorStop(1, k.l); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.strokeStyle = "#5a6070"; c.globalAlpha = .5; c.lineWidth = Math.max(.8, L * .004); for (let i = 0; i < 26; i++) { const u = .05 + i * .034, [x, y] = top[Math.round(u * n)]; c.beginPath(); c.moveTo(x, y + L * .008); c.quadraticCurveTo(x + L * .008, y + L * .016, x, y + L * .026); c.stroke(); } c.restore();
  const [hx, hy] = top[n - 2]; eye(c, P, hx - L * .005, hy + L * .014, Math.max(1.4, L * .009));
}
function bike(c, P) {
  const {L} = P, col = P.col("#9c4f2a"), R = L * .2, wl = [-L * .27, L * .12], wr = [L * .27, L * .12];
  c.lineWidth = Math.max(1.5, L * .02); c.strokeStyle = col;
  for (const [x, y] of [wl, wr]) { c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); if (!P.sil) { c.save(); c.lineWidth = Math.max(.7, L * .006); c.strokeStyle = "#7a6a5a"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke(); } c.restore(); } }
  const pd = [-L * .02, L * .12], seat = [-L * .08, -L * .16], head = [L * .17, -L * .18];
  c.beginPath(); c.moveTo(...wl); c.lineTo(...pd); c.lineTo(...seat); c.lineTo(...wl); c.moveTo(...pd); c.lineTo(head[0] - L * .02, head[1] + L * .06); c.lineTo(...seat); c.moveTo(...wr); c.lineTo(...head); c.stroke();
  c.beginPath(); c.moveTo(head[0] - L * .05, head[1] - L * .03); c.quadraticCurveTo(head[0], head[1] - L * .06, head[0] + L * .06, head[1] - L * .01); c.stroke();
  c.fillStyle = P.col("#3a2a1e"); c.beginPath(); c.ellipse(seat[0], seat[1] - L * .02, L * .06, L * .022, 0, 0, TAU); c.fill();
  if (P.sil) return;
  c.strokeStyle = "#4f8a3a"; c.lineWidth = Math.max(1, L * .012); for (const [x, y, d] of [[seat[0] + L * .05, seat[1] + L * .05, 1], [head[0] - L * .03, head[1] + L * .1, -1], [wl[0], wl[1] - R, 1]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * L * .03, y + L * .08, x - d * L * .01, y + L * .16); c.stroke(); }
  c.fillStyle = "#e8a0b0"; c.beginPath(); c.arc(pd[0], pd[1] - L * .02, L * .022, Math.PI, 0); c.fill();
}

/* ---------- the waters, painted (the static part once per size, the moving part each frame) ---------- */
const cache = {};
function layer(key, w, h, fn) {
  const d = Math.min(2, devicePixelRatio || 1), id = `${key}:${Math.round(w)}x${Math.round(h)}`;
  if (cache[key] && cache[key].id === id) return cache[key].cv;
  const cv = document.createElement("canvas"); cv.width = Math.max(1, w * d); cv.height = Math.max(1, h * d); const g = cv.getContext("2d"); g.scale(d, d); fn(g, w, h);
  cache[key] = {id, cv}; return cv;
}
function hills(c, w, y, amp, per, col, ph = 0) { c.fillStyle = col; c.beginPath(); c.moveTo(0, y + 60); for (let x = 0; x <= w; x += 12) c.lineTo(x, y - amp * (.5 + .5 * Math.sin(x / per + ph))); c.lineTo(w, y + 60); c.fill(); }
function glitter(c, x, WATER, h, col, t, wide = 18) { c.fillStyle = col; for (let i = 0; i < 16; i++) { const y = WATER + 4 + i * i * 1.6; if (y > h) break; const ww = wide - i * .6 + Math.sin(t * 3 + i) * 5; c.globalAlpha = .55 - i * .033; c.fillRect(x - ww / 2 + Math.sin(t * 2 + i * 1.7) * 4, y, ww, 2); } c.globalAlpha = 1; }
function ripples(c, w, WATER, t, col) { c.strokeStyle = col; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = WATER + 18 + i * 24, o = (t * 18 + i * 40) % 60; c.beginPath(); for (let x = -60 + o; x < w; x += 60) { c.moveTo(x, y); c.quadraticCurveTo(x + 15, y - 4, x + 30, y); } c.stroke(); } }
function shadows(c, w, h, WATER, t, col, glow) { c.fillStyle = col; for (let i = 0; i < 4; i++) { const fx = ((t * (14 + i * 5) * (i % 2 ? 1 : -1) + i * 230) % (w + 120) + w + 120) % (w + 120) - 60, fy = WATER + (h - WATER) * (.45 + i * .12); c.save(); c.translate(fx, fy); c.scale(i % 2 ? 1 : -1, 1); if (glow) { c.shadowColor = glow; c.shadowBlur = 10; } c.beginPath(); c.ellipse(0, 0, 16, 6, 0, 0, TAU); c.moveTo(-14, 0); c.lineTo(-24, -6); c.lineTo(-24, 6); c.fill(); c.restore(); } }
function jetty(c, w, WATER, wood, dark) {
  c.fillStyle = dark; for (const x of [.66, .8, .94]) c.fillRect(w * x, WATER, 8, 44);
  c.fillStyle = wood; c.fillRect(w * .62, WATER - 6, w * .4, 12); c.fillStyle = dark; for (let x = w * .62; x < w; x += 16) c.fillRect(x, WATER - 6, 2, 12);
}
const SCENES = [
  { // the lily pond (v0.5.4 art, unchanged)
    still(c, w, h, WATER) {
      const g = c.createLinearGradient(0, 0, 0, WATER); g.addColorStop(0, "#f4b98a"); g.addColorStop(.55, "#f9dca8"); g.addColorStop(1, "#d9ecea"); c.fillStyle = g; c.fillRect(0, 0, w, WATER);
      const sunX = w * .3, sunY = WATER - 46, sg = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90); sg.addColorStop(0, "#fff3c4"); sg.addColorStop(.25, "#ffe08ccc"); sg.addColorStop(1, "#ffe08c00"); c.fillStyle = sg; c.fillRect(0, 0, w, WATER);
      c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(sunX, sunY, 22, 0, TAU); c.fill();
      c.fillStyle = "#a9b98a"; c.beginPath(); c.moveTo(0, WATER); for (let x = 0; x <= w; x += 16) c.lineTo(x, WATER - 46 - 22 * Math.sin(x / 90 + 1)); c.lineTo(w, WATER); c.fill();
      c.fillStyle = "#6f9b4a"; c.beginPath(); c.moveTo(0, WATER); for (let x = 0; x <= w; x += 16) c.lineTo(x, WATER - 24 - 14 * Math.sin(x / 60)); c.lineTo(w, WATER); c.fill();
      c.fillStyle = "#4f7a30"; for (let i = 0; i < 7; i++) { const tx = w * (.05 + i * .13), ty = WATER - 24 - 14 * Math.sin(tx / 60); c.beginPath(); c.moveTo(tx - 9, ty + 2); c.lineTo(tx, ty - 26 - (i % 3) * 6); c.lineTo(tx + 9, ty + 2); c.fill(); }
      const wg = c.createLinearGradient(0, WATER, 0, h); wg.addColorStop(0, "#5aa7c8"); wg.addColorStop(.5, "#2f7aa3"); wg.addColorStop(1, "#173f5f"); c.fillStyle = wg; c.fillRect(0, WATER, w, h - WATER);
    },
    live(c, w, h, WATER, t) {
      c.fillStyle = "#ffffffb0"; for (let i = 0; i < 3; i++) { const cx = ((t * (6 + i * 3) + i * 170) % (w + 160)) - 80, cy = WATER * (.16 + i * .14); c.beginPath(); c.ellipse(cx, cy, 34, 9, 0, 0, TAU); c.ellipse(cx + 22, cy - 6, 22, 9, 0, 0, TAU); c.fill(); }
      glitter(c, w * .3, WATER, h, "#fff3c4", t); ripples(c, w, WATER, t, "#ffffff30"); shadows(c, w, h, WATER, t, "#0f2e4a55");
      for (const [lx, ly, r] of [[.1, .12, 12], [.2, .2, 9], [.08, .3, 10]]) { const X = w * lx, Y = WATER + (h - WATER) * ly; c.fillStyle = "#5f9a3a"; c.beginPath(); c.ellipse(X, Y, r * 1.4, r * .55, 0, .3, TAU - .3); c.lineTo(X, Y); c.fill(); }
      c.fillStyle = "#f6c6d6"; c.beginPath(); c.arc(w * .2 + 4, WATER + (h - WATER) * .2 - 3, 4, 0, TAU); c.fill();
      c.strokeStyle = "#5f7a2c"; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const rx = w * .02 + i * 7, sw = Math.sin(t * 1.5 + i) * 3; c.beginPath(); c.moveTo(rx, WATER + 22); c.quadraticCurveTo(rx + sw, WATER - 6, rx + sw * 2, WATER - 26 - (i % 3) * 8); c.stroke(); if (i % 3 === 1) { c.fillStyle = "#6b4a2a"; c.beginPath(); c.ellipse(rx + sw * 2, WATER - 30 - (i % 3) * 8, 3, 7, 0, 0, TAU); c.fill(); } }
      jetty(c, w, WATER, "#9a6a40", "#7a4e2c");
    }, line: "#ffffffcc"},
  { // Amsterdam canal at dusk: gabled houses with lit windows, a bridge outlined with bulbs, a stone quay
    still(c, w, h, WATER) {
      const g = c.createLinearGradient(0, 0, 0, WATER); g.addColorStop(0, "#232a58"); g.addColorStop(.6, "#5b4f86"); g.addColorStop(1, "#d78f9e"); c.fillStyle = g; c.fillRect(0, 0, w, WATER);
      c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(w * .78, WATER * .2, 9, 0, TAU); c.fill(); c.fillStyle = "#232a58"; c.beginPath(); c.arc(w * .78 + 4, WATER * .2 - 2, 8, 0, TAU); c.fill();
      const r = rnd("canal"), base = WATER - 12, cols = ["#7a3a2a", "#5a2a22", "#3a4a3a", "#2a3348", "#8a6a4a", "#4a2a30", "#6a4a2a"];
      for (let x = -6; x < w + 10;) { const bw = 30 + r() * 20, bh = 70 + r() * 60, col = cols[Math.floor(r() * cols.length)], top = base - bh, type = Math.floor(r() * 3);
        c.fillStyle = col; c.beginPath(); c.moveTo(x, base); c.lineTo(x, top + 14);
        if (type === 0) { for (let s = 0; s < 3; s++) { c.lineTo(x + bw * (.12 + s * .12), top + 14 - s * 6); c.lineTo(x + bw * (.12 + s * .12), top + 8 - s * 6); } c.lineTo(x + bw * .5, top - 6); c.lineTo(x + bw * .64, top - 4); for (let s = 2; s >= 0; s--) { c.lineTo(x + bw * (.88 - s * .12), top + 8 - s * 6); c.lineTo(x + bw * (.88 - s * .12), top + 14 - s * 6); } }
        else if (type === 1) { c.quadraticCurveTo(x + bw * .1, top + 2, x + bw * .3, top); c.quadraticCurveTo(x + bw * .5, top - 18, x + bw * .7, top); c.quadraticCurveTo(x + bw * .9, top + 2, x + bw, top + 14); }
        else { c.lineTo(x + bw * .5, top - 10); c.lineTo(x + bw, top + 14); }
        c.lineTo(x + bw, base); c.fill();
        c.strokeStyle = "#f2e8d8"; c.lineWidth = 1.2; c.globalAlpha = .7; c.beginPath(); c.moveTo(x + bw * .5, top - 2); c.lineTo(x + bw * .5, top + 6); c.stroke(); c.globalAlpha = 1;
        for (let wy = top + 18; wy < base - 16; wy += 15) for (let wx = x + 5; wx < x + bw - 9; wx += 10) { const lit = r() < .55; c.fillStyle = "#f2e8d8"; c.fillRect(wx - 1, wy - 1, 8, 11); c.fillStyle = lit ? (r() < .5 ? "#ffd98a" : "#ffc46a") : "#1e2238"; c.fillRect(wx, wy, 6, 9); }
        c.fillStyle = "#1e1a22"; c.fillRect(x + bw * .4, base - 14, bw * .2, 14);
        x += bw + 1; }
      for (let i = 0; i < 5; i++) { const tx = w * (.08 + i * .22), ty = base - 30; c.fillStyle = "#1f3324"; c.beginPath(); c.ellipse(tx, ty, 22, 26, 0, 0, TAU); c.fill(); c.fillStyle = "#2a1e16"; c.fillRect(tx - 2, ty + 20, 4, 14); }
      c.fillStyle = "#4a3e3e"; c.fillRect(0, base, w, 12); c.fillStyle = "#2e2828"; for (let x = 0; x < w; x += 10) c.fillRect(x, base, 1, 12);
      const wg = c.createLinearGradient(0, WATER, 0, h); wg.addColorStop(0, "#3a4a6a"); wg.addColorStop(.4, "#1e3048"); wg.addColorStop(1, "#0c1626"); c.fillStyle = wg; c.fillRect(0, WATER, w, h - WATER);
      // the bridge: a brick hump with a dark arch
      const bx0 = w * .04, bx1 = w * .5, by = WATER - 30, ar = (bx1 - bx0) * .28, ax = (bx0 + bx1) / 2;
      c.fillStyle = "#6a3a2e"; c.beginPath(); c.moveTo(bx0 - 20, WATER + 2); c.lineTo(bx0, by + 6); c.quadraticCurveTo(ax, by - 14, bx1, by + 6); c.lineTo(bx1 + 20, WATER + 2); c.closePath(); c.fill();
      c.fillStyle = "#0c1626"; c.beginPath(); c.moveTo(ax - ar, WATER + 2); c.lineTo(ax - ar, WATER - 6); c.arc(ax, WATER - 6, ar, Math.PI, 0); c.lineTo(ax + ar, WATER + 2); c.fill();
      c.strokeStyle = "#2a1c18"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx0, by - 4); c.quadraticCurveTo(ax, by - 24, bx1, by - 4); c.stroke();
      for (let i = 0; i <= 12; i++) { const u = i / 12, x = bx0 + (bx1 - bx0) * u, y = (1 - u) * (1 - u) * (by - 4) + 2 * u * (1 - u) * (by - 24) + u * u * (by - 4); c.fillStyle = "#2a1c18"; c.fillRect(x - 1, y, 2, 8); }
      c.strokeStyle = "#1a1418"; c.lineWidth = 1.4; for (const bx of [w * .17, w * .23, w * .34]) { c.beginPath(); c.arc(bx, by - 12, 5, 0, TAU); c.arc(bx + 13, by - 12, 5, 0, TAU); c.moveTo(bx, by - 12); c.lineTo(bx + 6, by - 20); c.lineTo(bx + 13, by - 12); c.stroke(); }
    },
    live(c, w, h, WATER, t) {
      const bx0 = w * .04, bx1 = w * .5, ar = (bx1 - bx0) * .28, ax = (bx0 + bx1) / 2;
      for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI, x = ax + Math.cos(a) * (ar + 4), y = WATER - 6 + Math.sin(a) * (ar + 4), on = .7 + .3 * Math.sin(t * 2 + i);
        c.fillStyle = `rgba(255,214,130,${on})`; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); c.globalAlpha = .35 * on; c.fillRect(x - 1.5, WATER + (WATER - y) * .9 + Math.sin(t * 3 + i) * 2, 3, 6); c.globalAlpha = 1; }
      const r = rnd("canalr"); for (let i = 0; i < 26; i++) { const x = r() * w, len = 10 + r() * 26, y = WATER + 4 + r() * 30; c.fillStyle = r() < .5 ? "#ffd98a" : "#ffc46a"; c.globalAlpha = .18 + .14 * Math.sin(t * 2.2 + i); c.fillRect(x + Math.sin(t * 1.6 + i) * 2, y, 3, len); } c.globalAlpha = 1;
      ripples(c, w, WATER, t, "#ffffff1c"); shadows(c, w, h, WATER, t, "#05101e66");
      c.fillStyle = "#5a5450"; c.fillRect(w * .6, WATER - 8, w * .42, 14); c.fillStyle = "#3e3a38"; c.fillRect(w * .6, WATER + 6, w * .42, 46); c.fillStyle = "#2a2624"; for (let y = WATER + 10; y < WATER + 52; y += 8) for (let x = w * .6 + ((y / 8) % 2) * 8; x < w; x += 16) c.fillRect(x, y, 1, 8);
      c.fillStyle = "#2a5a3a"; c.beginPath(); c.roundRect(w * .64, WATER - 22, 10, 16, 4); c.fill();
    }, line: "#fff2d8cc"},
  { // the Danube at golden hour: a wide river, the far bank with poplars, a long truss bridge, willows and a weathered jetty
    still(c, w, h, WATER) {
      const g = c.createLinearGradient(0, 0, 0, WATER); g.addColorStop(0, "#f08a5a"); g.addColorStop(.55, "#f7c27a"); g.addColorStop(1, "#fde6bc"); c.fillStyle = g; c.fillRect(0, 0, w, WATER);
      const sx = w * .62, sy = WATER - 18, sg = c.createRadialGradient(sx, sy, 6, sx, sy, 120); sg.addColorStop(0, "#fff4cf"); sg.addColorStop(.3, "#ffd88a99"); sg.addColorStop(1, "#ffd88a00"); c.fillStyle = sg; c.fillRect(0, 0, w, WATER);
      c.fillStyle = "#fff2c8"; c.beginPath(); c.arc(sx, sy, 26, 0, TAU); c.fill();
      c.fillStyle = "#8a6f8a"; c.fillRect(0, WATER - 14, w, 14);
      const r = rnd("danube"); for (let i = 0; i < 26; i++) { const x = r() * w, th = 18 + r() * 22; c.fillStyle = r() < .5 ? "#7a6080" : "#6a5274"; c.beginPath(); c.ellipse(x, WATER - 14 - th / 2, 3 + r() * 3, th / 2, 0, 0, TAU); c.fill(); }
      c.strokeStyle = "#6a5a78"; c.fillStyle = "#6a5a78"; c.lineWidth = 1.4; const by = WATER - 34;
      c.fillRect(0, by, w * .5, 3); for (let x = 0; x < w * .5; x += 14) { c.beginPath(); c.moveTo(x, by); c.lineTo(x + 7, by - 10); c.lineTo(x + 14, by); c.stroke(); } c.beginPath(); c.moveTo(0, by - 10); c.lineTo(w * .5, by - 10); c.stroke();
      for (let x = w * .04; x < w * .5; x += w * .12) c.fillRect(x, by, 4, 20);
      const wg = c.createLinearGradient(0, WATER, 0, h); wg.addColorStop(0, "#c8a07a"); wg.addColorStop(.18, "#6f8a8a"); wg.addColorStop(.6, "#3a5a64"); wg.addColorStop(1, "#1e3440"); c.fillStyle = wg; c.fillRect(0, WATER, w, h - WATER);
    },
    live(c, w, h, WATER, t) {
      c.strokeStyle = "#5a4a5a"; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const bx = ((t * (9 + i * 2) + i * 90) % (w + 60)) - 30, byy = WATER * (.25 + i * .07) + Math.sin(t * 2 + i) * 3; c.beginPath(); c.moveTo(bx - 6, byy - 2); c.quadraticCurveTo(bx - 3, byy - 5, bx, byy); c.quadraticCurveTo(bx + 3, byy - 5, bx + 6, byy - 2); c.stroke(); }
      glitter(c, w * .62, WATER, h, "#ffe6a8", t, 24); ripples(c, w, WATER, t, "#ffffff26"); shadows(c, w, h, WATER, t, "#0e1e2a55");
      const bxp = ((t * 6) % (w + 100)) - 50; c.fillStyle = "#3a2a2a"; c.beginPath(); c.moveTo(bxp - 18, WATER + 10); c.lineTo(bxp + 18, WATER + 10); c.lineTo(bxp + 12, WATER + 16); c.lineTo(bxp - 12, WATER + 16); c.fill(); c.fillRect(bxp - 2, WATER - 2, 4, 12); c.beginPath(); c.arc(bxp, WATER - 4, 3, 0, TAU); c.fill();
      // a willow on the near bank
      c.fillStyle = "#3e4a2a"; c.beginPath(); c.moveTo(0, WATER + 30); c.quadraticCurveTo(w * .1, WATER + 10, w * .2, WATER + 26); c.lineTo(0, WATER + 50); c.fill();
      c.fillStyle = "#3a2a1e"; c.beginPath(); c.moveTo(w * .02, WATER + 30); c.quadraticCurveTo(w * .05, WATER - 40, w * .12, WATER - 90); c.lineTo(w * .14, WATER - 86); c.quadraticCurveTo(w * .08, WATER - 40, w * .07, WATER + 28); c.fill();
      c.fillStyle = "#5a6a30"; c.beginPath(); c.ellipse(w * .12, WATER - 96, 54, 26, 0, 0, TAU); c.fill();
      c.strokeStyle = "#6a7a36"; c.lineWidth = 1.6; for (let i = 0; i < 22; i++) { const x = w * .12 - 50 + i * 4.8, sw = Math.sin(t * 1.2 + i * .7) * 3; c.beginPath(); c.moveTo(x, WATER - 90); c.quadraticCurveTo(x + sw, WATER - 50, x + sw * 2, WATER - 20 - (i % 4) * 10); c.stroke(); }
      jetty(c, w, WATER, "#8a7a6a", "#5a4a3e");
    }, line: "#fff6e0cc"},
  { // the Black Sea on a sunny day: a lighthouse on a cliff, a sail, gulls, white caps, a rock breakwater
    still(c, w, h, WATER) {
      const g = c.createLinearGradient(0, 0, 0, WATER); g.addColorStop(0, "#3a8fdc"); g.addColorStop(.7, "#9ad2f4"); g.addColorStop(1, "#e2f4ff"); c.fillStyle = g; c.fillRect(0, 0, w, WATER);
      const sg = c.createRadialGradient(w * .85, WATER * .18, 4, w * .85, WATER * .18, 80); sg.addColorStop(0, "#ffffff"); sg.addColorStop(.3, "#fffbe0aa"); sg.addColorStop(1, "#fffbe000"); c.fillStyle = sg; c.fillRect(0, 0, w, WATER);
      const hz = WATER - 30, wg = c.createLinearGradient(0, hz, 0, h); wg.addColorStop(0, "#5aa8d8"); wg.addColorStop(.25, "#1f7ab8"); wg.addColorStop(.6, "#0f5088"); wg.addColorStop(1, "#06284a"); c.fillStyle = wg; c.fillRect(0, hz, w, h - hz);
      // the cliff and the lighthouse
      c.fillStyle = "#d9c49a"; c.beginPath(); c.moveTo(0, WATER + 12); c.lineTo(0, hz - 60); c.quadraticCurveTo(w * .1, hz - 66, w * .2, hz - 50); c.quadraticCurveTo(w * .26, hz - 20, w * .3, WATER + 12); c.closePath(); c.fill();
      c.fillStyle = "#b8a072"; c.beginPath(); c.moveTo(w * .12, hz - 58); c.quadraticCurveTo(w * .22, hz - 30, w * .26, WATER + 12); c.lineTo(w * .3, WATER + 12); c.quadraticCurveTo(w * .26, hz - 20, w * .2, hz - 50); c.fill();
      c.fillStyle = "#6a8a3a"; c.beginPath(); c.moveTo(0, hz - 58); c.quadraticCurveTo(w * .1, hz - 70, w * .2, hz - 51); c.quadraticCurveTo(w * .1, hz - 62, 0, hz - 54); c.fill();
      const lx = w * .1, ly = hz - 62; c.fillStyle = "#f4f2ea"; c.beginPath(); c.moveTo(lx - 7, ly); c.lineTo(lx - 5, ly - 46); c.lineTo(lx + 5, ly - 46); c.lineTo(lx + 7, ly); c.fill();
      c.fillStyle = "#d8402a"; for (const k of [10, 26]) { c.beginPath(); c.moveTo(lx - 6.6 + k * .04, ly - k); c.lineTo(lx - 6 + k * .04, ly - k - 8); c.lineTo(lx + 6 - k * .04, ly - k - 8); c.lineTo(lx + 6.6 - k * .04, ly - k); c.fill(); }
      c.fillStyle = "#2a3a4a"; c.fillRect(lx - 6, ly - 54, 12, 8); c.fillStyle = "#d8402a"; c.beginPath(); c.moveTo(lx - 7, ly - 54); c.lineTo(lx, ly - 62); c.lineTo(lx + 7, ly - 54); c.fill();
    },
    live(c, w, h, WATER, t) {
      c.fillStyle = "#ffffffd8"; for (let i = 0; i < 2; i++) { const cx = ((t * (5 + i * 3) + i * 220) % (w + 160)) - 80, cy = WATER * (.22 + i * .16); c.beginPath(); c.ellipse(cx, cy, 30, 8, 0, 0, TAU); c.ellipse(cx + 18, cy - 6, 18, 8, 0, 0, TAU); c.fill(); }
      const hz = WATER - 30, sx = ((t * 4 + w * .45) % (w + 60)) - 30; c.fillStyle = "#fffdf6"; c.beginPath(); c.moveTo(sx, hz - 2); c.lineTo(sx, hz - 22); c.lineTo(sx + 12, hz - 4); c.fill(); c.fillStyle = "#3a4a5a"; c.fillRect(sx - 6, hz - 2, 18, 3);
      c.strokeStyle = "#3a4a5a"; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const gx = ((t * (22 + i * 6) + i * 140) % (w + 80)) - 40, gy = WATER * (.3 + i * .1) + Math.sin(t * 3 + i * 2) * 5, f = Math.sin(t * 9 + i) * 3; c.beginPath(); c.moveTo(gx - 8, gy - f); c.quadraticCurveTo(gx - 4, gy - 4, gx, gy); c.quadraticCurveTo(gx + 4, gy - 4, gx + 8, gy - f); c.stroke(); }
      glitter(c, w * .85, WATER, h, "#ffffff", t, 30);
      for (let i = 0; i < 14; i++) { const ph = t * .9 + i * 1.7, a = Math.max(0, Math.sin(ph)), x = (i * 97.3 + Math.floor(ph / TAU) * 41) % w, y = WATER - 20 + ((i * 53) % Math.max(40, (h - WATER) * .8)); c.strokeStyle = `rgba(255,255,255,${.7 * a})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x, y - 4, x + 8, y); c.stroke(); }
      shadows(c, w, h, WATER, t, "#02142855");
      const r = rnd("rocks"); for (let i = 0; i < 9; i++) { const x = w * .6 + i * w * .055 + r() * 6, y = WATER - 2 + r() * 8, rr = 14 + r() * 12; c.fillStyle = ["#8a8478", "#9a9488", "#7a746a"][i % 3]; c.beginPath(); c.ellipse(x, y, rr, rr * .7, r(), 0, TAU); c.fill(); c.fillStyle = "#ffffff30"; c.beginPath(); c.ellipse(x - rr * .3, y - rr * .3, rr * .4, rr * .2, -.3, 0, TAU); c.fill(); }
      c.fillStyle = "#6a6458"; c.fillRect(w * .6, WATER + 8, w * .42, 40);
      const sp = (t % 4.5) / .6; if (sp < 1) { c.fillStyle = `rgba(255,255,255,${.8 * (1 - sp)})`; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(w * .6 + k * 4, WATER - 6 - sp * 22 * Math.sin(k * .5 + .4), 2.5, 0, TAU); c.fill(); } }
    }, line: "#ffffffdd"},
  { // the open ocean at midnight: stars, a big moon and its path, glowing plankton, a rowing boat with a lantern
    still(c, w, h, WATER) {
      const g = c.createLinearGradient(0, 0, 0, WATER); g.addColorStop(0, "#040818"); g.addColorStop(.6, "#0c1640"); g.addColorStop(1, "#1c2c5c"); c.fillStyle = g; c.fillRect(0, 0, w, WATER);
      const r = rnd("stars"); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; c.beginPath(); c.arc(r() * w, r() * (WATER - 20), r() * 1.3 + .3, 0, TAU); c.fill(); }
      const mx = w * .26, my = WATER * .32, mg = c.createRadialGradient(mx, my, 10, mx, my, 90); mg.addColorStop(0, "#e8eeff88"); mg.addColorStop(1, "#e8eeff00"); c.fillStyle = mg; c.fillRect(0, 0, w, WATER);
      c.fillStyle = "#f4f2e6"; c.beginPath(); c.arc(mx, my, 24, 0, TAU); c.fill(); c.fillStyle = "#d8d4c4"; for (const [dx, dy, rr] of [[-7, -5, 5], [6, 6, 4], [8, -8, 3], [-4, 9, 3]]) { c.beginPath(); c.arc(mx + dx, my + dy, rr, 0, TAU); c.fill(); }
      const wg = c.createLinearGradient(0, WATER, 0, h); wg.addColorStop(0, "#14284e"); wg.addColorStop(.4, "#081830"); wg.addColorStop(1, "#02060f"); c.fillStyle = wg; c.fillRect(0, WATER, w, h - WATER);
    },
    live(c, w, h, WATER, t) {
      const r = rnd("tw"); for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * (WATER - 30), a = .5 + .5 * Math.sin(t * (1 + r() * 2) + i * 3); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x - .5, y - 2, 1, 4); c.fillRect(x - 2, y - .5, 4, 1); }
      glitter(c, w * .26, WATER, h, "#e8eeff", t, 22); ripples(c, w, WATER, t, "#8ab0ff1a");
      c.save(); c.shadowColor = "#5ff2ff"; c.shadowBlur = 8; const p = rnd("plankton"); for (let i = 0; i < 40; i++) { const x = p() * w, y = WATER + 6 + p() * (h - WATER - 10), a = Math.max(0, Math.sin(t * (.6 + p()) + i * 2.1)); c.fillStyle = `rgba(110,242,255,${a * .8})`; c.beginPath(); c.arc(x + Math.sin(t * .5 + i) * 6, y, 1.4, 0, TAU); c.fill(); } c.restore();
      shadows(c, w, h, WATER, t, "#0a2a3a", "#5ff2ff");
      const ax = w * .3 + Math.sin(t * .3) * w * .2, ay = h * .86 + Math.cos(t * .4) * 10; c.save(); c.shadowColor = "#bff8ff"; c.shadowBlur = 16; c.fillStyle = "#dffcff"; c.beginPath(); c.arc(ax, ay, 3, 0, TAU); c.fill(); c.restore();
      const jx = w * .12, jy = h * .7 + Math.sin(t * .8) * 12; c.save(); c.shadowColor = "#ff9ff0"; c.shadowBlur = 12; c.fillStyle = "#ffb8f080"; c.beginPath(); c.arc(jx, jy, 10, Math.PI, 0); c.fill(); c.strokeStyle = "#ffb8f060"; c.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(jx + k * 4, jy); c.quadraticCurveTo(jx + k * 4 + Math.sin(t * 2 + k) * 4, jy + 10, jx + k * 4, jy + 22); c.stroke(); } c.restore();
      // the boat with a lantern
      c.fillStyle = "#5a3a24"; c.beginPath(); c.moveTo(w * .6, WATER - 8); c.lineTo(w + 10, WATER - 10); c.lineTo(w + 10, WATER + 18); c.quadraticCurveTo(w * .7, WATER + 22, w * .64, WATER + 8); c.closePath(); c.fill();
      c.fillStyle = "#7a5234"; c.fillRect(w * .6, WATER - 10, w * .42, 5); c.strokeStyle = "#3a2414"; c.lineWidth = 1; for (let y = WATER - 2; y < WATER + 16; y += 6) { c.beginPath(); c.moveTo(w * .63, y); c.lineTo(w, y - 2); c.stroke(); }
      const lx = w * .66, ly = WATER - 44; c.strokeStyle = "#3a2414"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(lx, WATER - 8); c.lineTo(lx, ly); c.stroke();
      const fl = .85 + .15 * Math.sin(t * 7) * Math.sin(t * 3.1), lg = c.createRadialGradient(lx, ly + 6, 2, lx, ly + 6, 70); lg.addColorStop(0, `rgba(255,207,112,${.55 * fl})`); lg.addColorStop(1, "rgba(255,207,112,0)"); c.fillStyle = lg; c.fillRect(lx - 70, ly - 64, 140, 140);
      c.fillStyle = "#2a1e14"; c.fillRect(lx - 5, ly, 10, 3); c.fillStyle = `rgba(255,220,140,${fl})`; c.fillRect(lx - 4, ly + 3, 8, 9); c.fillStyle = "#2a1e14"; c.fillRect(lx - 5, ly + 12, 10, 2);
    }, line: "#e8f4ffcc"},
];
function scene(W, c, w, h, WATER, t, tag = "") { const S = SCENES[W]; c.drawImage(layer("water" + W + tag, w, h, (g) => S.still(g, w, h, WATER)), 0, 0, w, h); S.live(c, w, h, WATER, t); }

/* ---------- the book (a panel inside the game screen) ---------- */
const css = document.createElement("style");
css.textContent = `
.fb-book{position:absolute;inset:0 10px;z-index:4;background:var(--panel);border-radius:22px;overflow:auto;padding:14px 14px 22px;color:var(--ink);text-align:left;box-shadow:0 8px 30px #0004;animation:fbIn .22s ease-out}
@keyframes fbIn{from{transform:translateY(18px);opacity:0}}
.fb-hd{display:flex;align-items:center;gap:10px}.fb-hd h2{flex:1;margin:0;font-size:24px;font-weight:600}.fb-hd .fb-x{width:44px;min-height:44px;padding:0}
.fb-tot{font-size:13px;color:var(--soft);margin:2px 0 10px}
.fb-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.fb-tabs::-webkit-scrollbar{display:none}
.fb-tabs button{flex:none;min-height:36px;border-radius:18px;padding:0 12px;font-size:13.5px;font-weight:600;background:var(--btn);display:flex;align-items:center;gap:6px}
.fb-tabs button[aria-pressed=true]{background:var(--ink);color:var(--panel)}.fb-tabs button:disabled{opacity:.55}
.fb-tabs i{width:9px;height:9px;border-radius:50%;display:inline-block}
.fb-page{border-radius:20px;overflow:hidden;background:var(--btn);box-shadow:0 2px 10px #0002}
.fb-ban{position:relative;height:96px}.fb-ban canvas{width:100%;height:100%;display:block}
.fb-ban div{position:absolute;left:12px;bottom:9px;color:#fff;text-shadow:0 1px 6px #000b}.fb-ban b{display:block;font-size:19px;font-weight:600}.fb-ban small{font-size:12.5px;opacity:.92}
.fb-ban span{position:absolute;right:10px;top:9px;background:#0009;color:#fff;font-size:12px;padding:3px 9px;border-radius:99px}
.fb-gridw{position:relative;padding:10px 10px 6px 28px}
.fb-rows{position:absolute;left:4px;top:10px;bottom:6px;display:grid;grid-template-rows:repeat(3,1fr)}
.fb-rows b{writing-mode:vertical-rl;transform:rotate(180deg);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;text-align:center;font-weight:600}
.fb-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;position:relative}
.fb-cell{position:relative;min-height:0;padding:5px 4px 6px;border-radius:14px;background:var(--panel);display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--rc) 35%,transparent)}
.fb-cell canvas{width:100%;height:50px;display:block}.fb-cell b{font-size:12px;font-weight:600;line-height:1.15;min-height:2.3em;display:flex;align-items:center}.fb-cell small{font-size:11px;color:var(--soft)}
.fb-cell.got{box-shadow:inset 0 0 0 2px var(--rc)}.fb-cell.leg{box-shadow:inset 0 0 0 2px ${GOLD},0 0 12px ${GOLD}55}
.fb-cell.sel{outline:3px solid var(--ink);outline-offset:1px}
.fb-cell .fb-st{position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:var(--rc);color:#fff;font-size:11px;display:grid;place-items:center;transform:rotate(-12deg);box-shadow:0 1px 3px #0004}
.fb-svg{position:absolute;inset:0;pointer-events:none;overflow:visible}
.fb-ac{width:1.25em;height:1.25em;vertical-align:-.28em}.fb-pay{display:flex;gap:6px;flex-wrap:wrap;padding:4px 10px 12px;font-size:12.5px}.fb-pay span{background:var(--panel);border-radius:99px;padding:4px 10px}
.fb-prog{margin:0 10px 12px;font-size:13px}.fb-bar{height:8px;border-radius:4px;background:var(--panel);overflow:hidden;margin-top:5px}.fb-bar i{display:block;height:100%;background:linear-gradient(90deg,#6fa35a,#e7b53a);border-radius:4px}
.fb-det{margin-top:12px;border-radius:20px;background:var(--btn);padding:12px;display:grid;grid-template-columns:1fr;gap:4px}
.fb-det canvas{width:100%;height:120px;display:block;border-radius:14px}
.fb-det h3{margin:6px 0 0;font-size:20px;font-weight:600}.fb-det .fb-loc{font-size:13.5px;color:var(--soft)}.fb-det p{margin:4px 0 0;font-size:14px;line-height:1.4}
.fb-tag{display:inline-block;font-size:11.5px;font-weight:600;color:#fff;border-radius:99px;padding:2px 9px;margin-right:6px;vertical-align:2px}
.fb-stats{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.fb-stats span{background:var(--panel);border-radius:12px;padding:6px 10px;font-size:13px}.fb-stats b{display:block;font-size:16px}
.fish-done{position:absolute;top:10px;right:22px;min-height:36px;padding:0 16px;border-radius:18px;background:#14201ecc;color:#fffdf6;font-weight:600;font-size:14.5px}
.fb-pick{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:7px}.fb-pick button,.over .st-b .fb-pick button{min-height:42px;border-radius:14px;padding:4px 6px;font-size:14px;line-height:1.15;font-weight:600;background:var(--btn);color:var(--soft);display:flex;align-items:center;justify-content:center;gap:7px}.over .st-b .fb-pick button[aria-pressed=true]{background:var(--ink);color:var(--panel)}.fb-pick svg{width:18px;height:18px;flex:none}
.over .st-b #fb-pick button{flex-direction:column;gap:5px;min-height:62px;font-size:12px;font-weight:600;padding:7px 2px}#fb-pick{grid-auto-columns:minmax(74px,1fr);overflow-x:auto;scrollbar-width:none;margin:0 -18px;padding:0 18px}#fb-pick i{width:26px;height:17px;border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 -4px 5px #0003,inset 0 2px 2px #fff6}#fb-pick button:disabled i{filter:grayscale(.75);opacity:.55}#fb-pick i svg{width:13px;height:13px;color:#fff}
.over .fb-open{background:var(--btn);color:var(--ink);min-height:42px;padding:0 16px;font-size:14.5px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px}.fb-open svg{width:20px;height:20px}
.fb-note{font-size:13px;color:var(--soft);line-height:1.35}
`;
document.head.appendChild(css);
const DOT = ["#5aa7c8", "#c98aa0", "#f2a85a", "#1f7ab8", "#5ff2ff"];
let open = null;
function book(W, sel) {
  const s = st(); W = clamp(W == null ? s.w : W, 0, WATERS.length - 1); if (W >= s.open) W = s.open - 1;
  const body = $("#g-body") || document.body; let el = body.querySelector(".fb-book"); if (!el) { el = document.createElement("div"); el.className = "fb-book"; body.appendChild(el); }
  const Wd = WATERS[W], all = WATERS.reduce((a, _, wi) => a + kinds(wi), 0), dl = new Set(doneLines(W));
  if (sel == null) sel = Wd.fish.findIndex((_, i) => has(W, i)); if (sel < 0) sel = 0;
  el.innerHTML = `<div class="fb-hd"><h2>Fish book</h2><button class="fb-x" data-back aria-label="Close the book">✕</button></div>
    <div class="fb-tot">${all} of ${WATERS.length * 9} fish · three in a row on a page is a bingo</div>
    <div class="fb-tabs">${WATERS.map((x, i) => `<button data-w="${i}" aria-pressed="${i === W}" ${i < s.open ? "" : "disabled"}><i style="background:${DOT[i]}"></i>${i < s.open ? esc(x.n) : SP.em("lock") + " not yet"}</button>`).join("")}</div>
    <div class="fb-page"><div class="fb-ban"><canvas width="680" height="192"></canvas><div><b>${esc(Wd.n)}</b><small>${esc(Wd.sub)}${Wd.lang ? ` · names in ${Wd.lang}` : ""}</small></div><span>${kinds(W)}/9 · ${dl.size}/8 lines${s.full[Wd.id] ? " · ★ full card" : ""}</span></div>
    <div class="fb-gridw"><div class="fb-rows">${RARITY.map((r, i) => `<b style="color:${RCOL[i]}">${r}</b>`).join("")}</div><div class="fb-grid">${Wd.fish.map((f, i) => { const got = s.c[f.key], rc = RCOL[Math.floor(i / 3)];
      return `<button class="fb-cell${got ? " got" : ""}${i === 8 ? " leg" : ""}${i === sel ? " sel" : ""}" data-f="${i}" style="--rc:${rc}" aria-label="${got ? esc(f.n) : "Not caught yet"}"><canvas width="200" height="100"></canvas><b>${got ? esc(f.n) : "???"}</b><small>${got ? fmtKg(got[1]) : "&nbsp;"}</small>${got ? `<span class="fb-st">✓</span>` : ""}</button>`; }).join("")}
      <svg class="fb-svg"></svg></div></div>
    <div class="fb-pay"><span>Each line +${lineBonus(W)} <svg class="fb-ac" viewBox="0 0 24 24"><use href="#i-acorn"/></svg></span><span>Full card +${fullBonus(W)} <svg class="fb-ac" viewBox="0 0 24 24"><use href="#i-acorn"/></svg></span></div>
    ${W === s.open - 1 && W < WATERS.length - 1 ? `<div class="fb-prog">Catch ${UNLOCK} kinds here to open the next water: <b>${Math.min(UNLOCK, kinds(W))}/${UNLOCK}</b><div class="fb-bar"><i style="width:${Math.min(100, kinds(W) / UNLOCK * 100)}%"></i></div></div>` : ""}</div>
    <div class="fb-det" id="fb-det"></div>`;
  open = {W, sel};
  const bc = el.querySelector(".fb-ban canvas"), bg = bc.getContext("2d"); bg.save(); bg.scale(2, 2); scene(W, bg, 340, 96, 58, 3, "b"); bg.restore();
  el.querySelectorAll(".fb-cell canvas").forEach((cv, i) => { const g = cv.getContext("2d"), f = Wd.fish[i], got = s.c[f.key]; g.clearRect(0, 0, 200, 100); g.save(); g.scale(2, 2);
    const L = f.look.s === "oar" || f.look.s === "eel" ? 92 : f.look.s === "sun" ? 52 : f.look.s === "flat" ? 62 : f.look.s === "bike" ? 74 : 78;
    drawFish(g, f, 50 + (f.look.s === "sun" ? 4 : 0), 25, L, got ? {} : {sil: document.documentElement.dataset.theme === "dark" || matchMedia("(prefers-color-scheme: dark)").matches ? "#ffffff30" : "#0000002a"}); g.restore(); });
  requestAnimationFrame(() => {   // bingo strokes through finished lines
    const svg = el.querySelector(".fb-svg"), cells = [...el.querySelectorAll(".fb-cell")], r0 = svg.getBoundingClientRect(); if (!r0.width) return;
    const C = i => { const r = cells[i].getBoundingClientRect(); return [r.left - r0.left + r.width / 2, r.top - r0.top + r.height / 2 - 8]; };
    svg.innerHTML = [...dl].map(li => { const [a, , b] = LINES[li], A = C(a), B = C(b), dx = B[0] - A[0], dy = B[1] - A[1], m = Math.hypot(dx, dy) || 1, e = 22;
      return `<line x1="${A[0] - dx / m * e}" y1="${A[1] - dy / m * e}" x2="${B[0] + dx / m * e}" y2="${B[1] + dy / m * e}" stroke="${GOLD}" stroke-width="7" stroke-linecap="round" opacity=".55"/>`; }).join("");
  });
  detail(el, W, sel);
  el.querySelector(".fb-x").onclick = () => { el.remove(); open = null; };
  el.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { if (!b.disabled) book(+b.dataset.w); });
  el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { el.querySelectorAll(".fb-cell").forEach(x => x.classList.toggle("sel", x === b)); open.sel = +b.dataset.f; detail(el, W, +b.dataset.f); });
}
function detail(el, W, i) {
  const f = WATERS[W].fish[i], got = st().c[f.key], d = el.querySelector("#fb-det"), cat = Math.floor(i / 3);
  d.innerHTML = `<canvas width="640" height="240"></canvas>
    <h3>${got ? esc(f.n) : "Not caught yet"}</h3>${got && f.loc ? `<div class="fb-loc">${esc(f.loc)}</div>` : ""}
    <div><span class="fb-tag" style="background:${i === 8 ? GOLD : RCOL[cat]}">${i === 8 ? "Legendary" : RARITY[cat]}</span>${got ? "" : `<span style="font-size:13px;color:var(--soft)">Keep fishing in ${esc(WATERS[W].n)}</span>`}</div>
    ${got ? `<div class="fb-stats"><span>Heaviest<b>${fmtKg(got[1])}</b></span><span>Caught<b>${got[0]}×</b></span><span>Grows to<b>${fmtKg(f.kg[1])}</b></span></div><p>${esc(f.fact)}</p>` : ""}`;
  const cv = d.querySelector("canvas"), g = cv.getContext("2d");
  g.save(); g.scale(2, 2); scene(W, g, 320, 120, 30, 5, "d");
  g.fillStyle = "#00000040"; g.fillRect(0, 30, 320, 90);
  const L = f.look.s === "oar" ? 290 : f.look.s === "eel" ? 250 : f.look.s === "sun" ? 120 : f.look.s === "flat" ? 150 : f.look.s === "bike" ? 160 : 200;
  drawFish(g, f, 160, 72, L, got ? {} : {sil: "#00000066"}); g.restore();
}
function closeBook() { const el = document.querySelector(".fb-book"); if (el) el.remove(); open = null; }
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-fbook]"); if (b) { e.preventDefault(); book(b.dataset.fbook === "" ? null : +b.dataset.fbook); } });

/* ---------- the water picker on the game's start card ---------- */
const mode = () => st().mode === "timed" ? "timed" : "relax";   // v0.6.9
const total = () => WATERS.reduce((a, _, wi) => a + kinds(wi), 0);
const BOOKI = `<svg viewBox="0 0 24 24"><path d="M12 6C9.500 4 6 3.500 2.500 4V19C6 18.500 9.500 19 12 21C14.500 19 18 18.500 21.500 19V4C18 3.500 14.500 4 12 6z" fill="#4f8aa8"/><path d="M12 7C10 5.500 7 5 4.500 5.300V17C7 16.800 10 17.300 12 18.800C14 17.300 17 16.800 19.500 17V5.300C17 5 14 5.500 12 7z" fill="#fffaf0"/><path d="M12 7V18.800" stroke="#4f8aa8" stroke-width="1.200"/><path d="M14.500 11.500C15.500 10 17.500 10 18.300 11.500C17.500 13 15.500 13 14.500 11.500L13.400 10.500V12.500z" fill="#e88a4a"/></svg>`;
function picker() {
  const s = st(), nxt = s.open < WATERS.length ? WATERS[s.open] : null;
  const LEAF = `<svg viewBox="0 0 24 24"><use href="#i-leaf"/></svg>`, CLK = `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8.500" fill="#fffdf6" stroke="#d23a2c" stroke-width="2.400"/><path d="M12 8.500V13L15 15M9.500 2.500H14.500" stroke="#3a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`, LOCK = `<svg viewBox="0 0 24 24"><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="5" y="10.500" width="14" height="10" rx="3" fill="currentColor"/></svg>`;
  return `<div class="fb-pick" id="fb-mode">${[["relax", "Relaxed", LEAF], ["timed", "90 seconds", CLK]].map(([k, l, i]) => `<button data-fm="${k}" aria-pressed="${mode() === k}">${i}${l}</button>`).join("")}</div>
    <div class="fb-pick" id="fb-pick">${WATERS.map((x, i) => `<button data-pw="${i}" aria-pressed="${i === s.w}" aria-label="${esc(x.n)}${i < s.open ? "" : ", locked"}" ${i < s.open ? "" : "disabled"}><i style="background:${DOT[i]}">${i < s.open ? "" : LOCK}</i>${esc(x.n)}</button>`).join("")}</div>
    ${nxt ? `<div class="fb-note">${Math.min(UNLOCK, kinds(s.open - 1))} of ${UNLOCK} kinds caught in ${esc(WATERS[s.open - 1].n)}. Then ${esc(nxt.n)} opens.</div>` : ""}
    <button class="fb-open" data-fbook="">${BOOKI}Fish book · ${WATERS.reduce((a, _, wi) => a + kinds(wi), 0)}/${WATERS.length * 9}</button>`;
}
function wirePicker() {
  document.querySelectorAll("[data-fm]").forEach(b => b.onclick = () => { st().mode = b.dataset.fm; SP.save(); document.querySelectorAll("[data-fm]").forEach(x => x.setAttribute("aria-pressed", x === b));
    SP.reIntro(); SP.SND && SP.SND.pop && SP.SND.pop(); });
  document.querySelectorAll("[data-pw]").forEach(b => b.onclick = () => { const s = st(); s.w = +b.dataset.pw; SP.save(); document.querySelectorAll("[data-pw]").forEach(x => x.setAttribute("aria-pressed", x === b)); SP.SND && SP.SND.pop && SP.SND.pop(); }); }

window.SPENCER_FISH = {WATERS, RARITY, LINES, UNLOCK, st, has, kinds, pick, rollKg, strength, pts, record, drawFish, scene, fmtKg, book, closeBook, picker, wirePicker, BOOKI, mode, total, lineBonus, fullBonus, cur: () => st().w};
})();
