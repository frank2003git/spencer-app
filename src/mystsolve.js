/* Quill & Dagger solver: shared by the game (Spencer's hints, checking) and the tests (node src/mystsolve.js).
   A solution gives every suspect one thing and one place (one-to-one). */
(function (root) {
function perms(n) { const out = [], a = [...Array(n).keys()]; (function go(k) { if (k === n) return out.push(a.slice()); for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(0); return out; }
function make(C) {
  const idx = {s: {}, w: {}, l: {}}, cards = {s: C.S, w: C.W, l: C.L};
  for (const k of "swl") cards[k].forEach((c, i) => { idx[k][c.id] = i; });
  const ref = r => {   // "s.casca" -> {k: "s", set: [0]} ; "w#blade" -> all things tagged blade
    const k = r[0], m = r.slice(2);
    if (r[1] === ".") { if (!(m in idx[k])) throw new Error(`${C.id}: unknown card ${r}`); return {k, set: [idx[k][m]]}; }
    const set = cards[k].map((c, i) => (c.tags || []).includes(m) ? i : -1).filter(i => i >= 0);
    if (!set.length) throw new Error(`${C.id}: no card has tag ${r}`); return {k, set};
  };
  // a = {w: [thing index per suspect], l: [place index per suspect]}
  const linked = (A, x, i, y, j) => {
    if (x.k === y.k) return i === j;
    if (x.k === "s") return y.k === "w" ? A.w[i] === j : A.l[i] === j;
    if (y.k === "s") return linked(A, y, j, x, i);
    const [wi, li] = x.k === "w" ? [i, j] : [j, i];
    return A.w.some((w, s) => w === wi && A.l[s] === li);
  };
  const ev = (c, A) => {
    const op = c[0];
    if (op === "and") return c.slice(1).every(d => ev(d, A));
    if (op === "or") return c.slice(1).some(d => ev(d, A));
    if (op === "not") return !ev(c[1], A);
    const x = ref(c[1]), y = ref(c[2]);
    const any = x.set.some(i => y.set.some(j => linked(A, x, i, y, j)));
    if (op === "=") return any;
    if (op === "!=") return !any;
    throw new Error(`${C.id}: bad clue ${JSON.stringify(c)}`);
  };
  const crimeL = idx.l[C.crime.at];
  const culprit = A => A.l.indexOf(crimeL);
  const fits = (A, skip = -1) => {
    for (let i = 0; i < C.clues.length; i++) if (i !== skip && !ev(C.clues[i][1], A)) return false;
    const k = culprit(A);
    for (const [who, , c] of C.says || []) { const liar = idx.s[who] === k; if (ev(c, A) === liar) return false; }
    return true;
  };
  const n = C.S.length, P = perms(n);
  const all = (skip = -1) => { const out = []; for (const w of P) for (const l of P) { const A = {w, l}; if (fits(A, skip)) out.push(A); } return out; };
  const truth = {w: C.sol.map(r => idx.w[r[1]]), l: C.sol.map(r => idx.l[r[2]])};
  { const order = C.sol.map(r => idx.s[r[0]]); const w = [], l = []; order.forEach((s, k) => { w[s] = truth.w[k]; l[s] = truth.l[k]; }); truth.w = w; truth.l = l; }
  return {idx, ev, fits, all, truth, culprit, n, ref};
}
function check(C) {   // for the tests: exactly one solution, the true one; which clues could go
  const M = make(C), sols = M.all(), same = A => A && A.w.join() === M.truth.w.join() && A.l.join() === M.truth.l.join();
  const redundant = C.clues.map((_, i) => M.all(i).length === 1 ? i : -1).filter(i => i >= 0);
  return {id: C.id, count: sols.length, ok: sols.length === 1 && same(sols[0]), redundant};
}
root.SPENCER_MYST_SOLVE = {make, check};
if (typeof module !== "undefined" && require.main === module) {
  global.window = global; require("./mystcases.js");
  let bad = 0;
  for (const C of window.SPENCER_CASES) { const r = check(C); if (!r.ok) bad++; console.log(`${r.ok ? "OK  " : "BAD "} ${r.id.padEnd(11)} solutions=${r.count}${r.redundant.length ? "  redundant clue(s): " + r.redundant.join(",") : ""}`); }
  process.exit(bad ? 1 : 0);
}
})(typeof window !== "undefined" ? window : globalThis);
