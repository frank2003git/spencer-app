/* Make src/homeslevels.js for Hoglet Homes: node src/make_homes.js
   Levels get bigger and harder; every puzzle has exactly one answer AND can be solved by reasoning alone (grade > 0).
   Fixed seed, so the levels are the same on every phone (and for both of you). Don't rerun casually: it changes them. */
global.window = global; require("./homeslogic.js");
const L = window.SPENCER_HOMES_LOGIC;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function placement(N, R) {
  const p = [], used = new Array(N).fill(false);
  (function go(r) { if (r === N) return true; const cols = [...Array(N).keys()].sort(() => R() - .5);
    for (const c of cols) { if (used[c] || (r && Math.abs(p[r - 1] - c) < 2)) continue; used[c] = true; p[r] = c; if (go(r + 1)) return true; used[c] = false; } return false; })(0);
  return p;
}
function grow(N, p, R) {
  const g = new Array(N * N).fill(-1); p.forEach((c, r) => { g[r * N + c] = r; });
  for (let left = N * N - N; left; left--) {
    const cells = []; for (let i = 0; i < N * N; i++) if (g[i] >= 0) { const r = (i / N) | 0, c = i % N;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && g[rr * N + cc] < 0) cells.push([rr * N + cc, g[i]]); } }
    const [i, reg] = cells[(R() * cells.length) | 0]; g[i] = reg;
  }
  // number the gardens by where they first appear (reading order), so colours are spread nicely
  const map = {}; let k = 0; return g.map(x => (x in map ? map[x] : (map[x] = k++)));
}
function make(N, grades, R) {
  for (let t = 0; t < 400000; t++) {
    const p = placement(N, R);
    for (let k = 0; k < 40; k++) {
      const g = grow(N, p, R); if (L.count(N, g) !== 1) continue;
      const G = L.grade(N, g); if (!grades.includes(G.level)) continue;
      const sol = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (G.q[r * N + c]) sol[r] = c;
      return [N, g.map(x => x.toString(36)).join(""), sol.join(""), G.level];
    }
  }
  throw new Error("no puzzle for " + N);
}
const R = rng(30122026), levels = [], plan = [[5, [1], 3], [5, [2], 2], [6, [1, 2], 6], [6, [3], 3], [7, [2], 4], [7, [3], 6], [7, [4], 2], [8, [2, 3], 8], [8, [4], 6], [9, [3], 4], [9, [4], 6]];
const t0 = Date.now();
for (const [N, gr, n] of plan) for (let i = 0; i < n; i++) levels.push(make(N, gr, R));
const daily = []; for (let i = 0; i < 120; i++) daily.push(make(i % 3 === 0 ? 7 : 8, [2, 3, 4], R));
require("fs").writeFileSync(__dirname + "/homeslevels.js", "/* Hoglet Homes puzzles, made by make_homes.js: [size, gardens (base 36 per square), answer (column per row), grade]. */\n" +
  "window.SPENCER_HOMES = {levels: " + JSON.stringify(levels) + ",\ndaily: " + JSON.stringify(daily) + "};\n");
console.log(levels.length, "levels,", daily.length, "daily in", ((Date.now() - t0) / 1000).toFixed(1), "s; grades", levels.map(l => l[3]).join(""));
