/* Hoglet Homes logic (shared by the game, homes.js, and the level maker, make_homes.js).
   A puzzle: N x N cells split into N gardens. Put N hoglets so that every row, every column and every garden has exactly
   one, and no two hoglets touch, not even diagonally.
   grade(N, regions) runs a human-style solver (no guessing) and returns the hardest step it needed:
     1 = singles (the only free cell of a row / column / garden), 2 = a garden or row fenced into one line,
     3 = two or three gardens sharing two or three lines, 4 = "if a hoglet sat here, a garden would have no room left";
     0 = not solvable this way (we don't use those). */
(function (root) {
const nb8 = (N, i) => { const r = (i / N) | 0, c = i % N, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc); } return out; };
function groups(N, g) {   // rows, columns and gardens as lists of cells
  const G = []; for (let r = 0; r < N; r++) G.push({t: "row", n: r, cells: [...Array(N).keys()].map(c => r * N + c)});
  for (let c = 0; c < N; c++) G.push({t: "col", n: c, cells: [...Array(N).keys()].map(r => r * N + c)});
  for (let k = 0; k < N; k++) G.push({t: "reg", n: k, cells: [...Array(N * N).keys()].filter(i => g[i] === k)});
  return G;
}
function grade(N, g, wantSteps) {
  const cand = new Array(N * N).fill(true), q = new Array(N * N).fill(false), G = groups(N, g), steps = [];
  let hardest = 0, ok = true;
  const place = i => { q[i] = true; cand[i] = false; const r = (i / N) | 0, c = i % N;
    for (let k = 0; k < N * N; k++) if (k !== i && ((k / N | 0) === r || k % N === c || g[k] === g[i])) cand[k] = false;
    for (const k of nb8(N, i)) cand[k] = false; };
  const free = grp => grp.cells.filter(i => cand[i]), has = grp => grp.cells.some(i => q[i]);
  const elim = (cells, why, lvl) => { let n = 0; for (const i of cells) if (cand[i]) { cand[i] = false; n++; } if (n) { hardest = Math.max(hardest, lvl); if (wantSteps) steps.push({lvl, why, cells}); } return n; };
  const lineOf = (t, i) => t === "row" ? (i / N) | 0 : i % N;
  for (let guard = 0; guard < 500; guard++) {
    let moved = false;
    for (const grp of G) {   // 1: singles
      if (has(grp)) continue; const f = free(grp);
      if (!f.length) { ok = false; break; }
      if (f.length === 1) { place(f[0]); hardest = Math.max(hardest, 1); if (wantSteps) steps.push({lvl: 1, why: `only free square in ${grp.t} ${grp.n}`, place: f[0]}); moved = true; break; }
    }
    if (!ok) break; if (moved) continue;
    // 2: a garden fenced into one row/column, or a row/column fenced into one garden
    for (const grp of G) {
      if (has(grp)) continue; const f = free(grp); if (!f.length) continue;
      for (const t of ["row", "col"]) {
        if (grp.t === "reg") { const ls = new Set(f.map(i => lineOf(t, i))); if (ls.size === 1) { const L = [...ls][0];
          const out = [...Array(N).keys()].map(k => t === "row" ? L * N + k : k * N + L).filter(i => g[i] !== grp.n); if (elim(out, `garden ${grp.n} sits in ${t} ${L}`, 2)) moved = true; } }
        else if (grp.t === t) { const rs = new Set(f.map(i => g[i])); if (rs.size === 1) { const R = [...rs][0];
          const out = G[2 * N + R].cells.filter(i => lineOf(t, i) !== grp.n); if (elim(out, `${t} ${grp.n} only has garden ${R}`, 2)) moved = true; } }
      }
      if (moved) break;
    }
    if (moved) continue;
    // 3: k gardens inside k lines (k = 2, 3), and k lines inside k gardens
    const open = G.slice(2 * N).filter(grp => !has(grp));
    outer: for (const k of [2, 3]) for (const t of ["row", "col"]) {
      const combos = (arr, kk, st = 0, cur = [], out = []) => { if (cur.length === kk) { out.push(cur.slice()); return out; } for (let i = st; i < arr.length; i++) { cur.push(arr[i]); combos(arr, kk, i + 1, cur, out); cur.pop(); } return out; };
      for (const set of combos(open, k)) {
        const lines = new Set(); set.forEach(grp => free(grp).forEach(i => lines.add(lineOf(t, i))));
        if (lines.size === k) { const regs = new Set(set.map(s => s.n)); const out = [];
          for (const L of lines) for (let x = 0; x < N; x++) { const i = t === "row" ? L * N + x : x * N + L; if (!regs.has(g[i])) out.push(i); }
          if (elim(out, `${k} gardens share ${k} ${t}s`, 3)) { moved = true; break outer; } }
      }
      const lineGroups = G.filter(grp => grp.t === t && !has(grp));
      for (const set of combos(lineGroups, k)) {
        const regs = new Set(); set.forEach(grp => free(grp).forEach(i => regs.add(g[i])));
        if (regs.size === k) { const ls = new Set(set.map(s => s.n)); const out = [];
          for (const R of regs) for (const i of G[2 * N + R].cells) if (!ls.has(lineOf(t, i))) out.push(i);
          if (elim(out, `${k} ${t}s share ${k} gardens`, 3)) { moved = true; break outer; } }
      }
    }
    if (moved) continue;
    // 4: a square that would leave some row, column or garden with no room
    for (let i = 0; i < N * N && !moved; i++) {
      if (!cand[i]) continue;
      const gone = new Set([i]); const r = (i / N) | 0, c = i % N;
      for (let k = 0; k < N * N; k++) if ((k / N | 0) === r || k % N === c || g[k] === g[i]) gone.add(k);
      nb8(N, i).forEach(k => gone.add(k));
      for (const grp of G) { if (has(grp) || grp.cells.includes(i)) continue;
        if (!grp.cells.some(x => cand[x] && !gone.has(x))) { if (elim([i], `would block ${grp.t} ${grp.n}`, 4)) moved = true; break; } }
    }
    if (!moved) break;
  }
  const done = q.filter(Boolean).length === N;
  return {level: ok && done ? hardest : 0, q, steps};
}
function count(N, g, cap = 2) {   // brute force: number of solutions (up to cap)
  let n = 0; const usedC = new Array(N).fill(false), usedR = new Array(N).fill(false);
  (function go(r, prev) { if (n >= cap) return; if (r === N) { n++; return; }
    for (let c = 0; c < N; c++) { const reg = g[r * N + c]; if (usedC[c] || usedR[reg] || (r && Math.abs(prev - c) < 2)) continue; usedC[c] = usedR[reg] = true; go(r + 1, c); usedC[c] = usedR[reg] = false; } })(0, -9);
  return n;
}
function check(N, g, queens) {   // which hoglets break a rule (for the red marks)
  const bad = new Set(), list = [...queens];
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const i = list[a], j = list[b], ri = (i / N) | 0, rj = (j / N) | 0, ci = i % N, cj = j % N;
    if (ri === rj || ci === cj || g[i] === g[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) { bad.add(i); bad.add(j); }
  }
  return bad;
}
root.SPENCER_HOMES_LOGIC = {grade, count, check, nb8};
})(typeof window !== "undefined" ? window : globalThis);
