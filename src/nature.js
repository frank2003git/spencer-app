/* ============================================================================================================
   nature.js – the scene you can touch.
   - The branch is a damped spring: grab it anywhere and push or pull it, let go and it swings back. It bends more
     towards the tip. Shake it hard (or let it snap back from a big pull) and leaves come loose and flutter down,
     land on the moss, and fade after a while; new leaves grow back. Now and then the wind takes one by itself.
   - The little companions do something when you tap them: the ladybird flies a loop, the acorn rolls (sometimes Spencer keeps it), the baby fly agaric squishes and puffs spores,
     and the big mushroom boings and glows.
   ============================================================================================================ */
(() => {
const SP = window.SP, $ = s => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
const W = $("#world");
const ANCHOR = [360, -210];   // v0.5.4: 90 lower (owner: it hid behind the energy / hunger bars)
// the branch's rest shape: two quadratic curves (same as in core.html)
const CURVES = [[[360, -210], [300, -160], [240, -172]], [[240, -172], [200, -178], [170, -150]]];
const N = 24;
const rest = [];
for (let i = 0; i <= N; i++) {
  const u = i / N * 2, k = Math.min(1, Math.floor(u)), t = u - k, [a, b, c] = CURVES[Math.min(1, k)];
  const tt = k === 2 ? 1 : t;
  rest.push([(1 - tt) * (1 - tt) * a[0] + 2 * (1 - tt) * tt * b[0] + tt * tt * c[0], (1 - tt) * (1 - tt) * a[1] + 2 * (1 - tt) * tt * b[1] + tt * tt * c[1]]);
}
const bendAt = s => Math.pow(s, 1.25);                 // anchor stiff, tip floppy
const rot = (p, a) => { const dx = p[0] - ANCHOR[0], dy = p[1] - ANCHOR[1], c = Math.cos(a), s = Math.sin(a); return [ANCHOR[0] + dx * c - dy * s, ANCHOR[1] + dx * s + dy * c]; };
/* v0.9.0 the branch is a real shape: thick at the trunk, thin at the tip, with a light edge on top and a few twigs */
const half = i => 6.2 - 4.6 * Math.pow(i / N, .8) + (i % 7 === 3 ? .35 : 0), TWIGS = [[8, 150, 24, 2.2], [15, 118, 17, 1.7], [19, -152, 15, 1.500]];      // twig: place, direction, length, thickness
const ROOT = [408, -250, 9.5, .64, .768];      // where it comes from, off the screen: x, y, half its thickness, and the way across
const pt = p => p[0].toFixed(1) + " " + p[1].toFixed(1);
const nearestS = (x, y) => { let best = 0, bd = 1e9; rest.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = i; } }); return best / N; };

const B = {th: 0, v: 0, drag: null, target: 0, leaves: [], fallen: [], grow: 0, t: 0, windT: 0, wind: 0}   // wind 0..1: the real weather, set by sky.js;
function svgPoint(e) { const m = W.getScreenCTM(); if (!m) return [0, 0]; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y - (B.dy || 0)]; }

function bind() {
  const wood = $("#branch-wood"), hit = $("#branch-hit"); if (!wood || !hit) return;
  B.leaves = [...document.querySelectorAll("#branch .leaf")].map(el => { const i = +el.dataset.i, [x, y] = rest[i]; return {el, x, y, r: +el.dataset.r, k: +el.dataset.s, s: i / N, on: true, ph: Math.random() * TAU, grow: 1}; });
  $("#branch-twigs").innerHTML = TWIGS.map(t => `<path stroke-width="${t[3]}"/>`).join(""); shape();
  // fallen leaves live above the ground but under the mushroom and Spencer
  let f = $("#fallen"); const tod = $("#tod"); if (f && tod) W.insertBefore(f, tod);
  B.fallen = [];
  hit.addEventListener("pointerdown", e => {
    e.stopPropagation(); hit.setPointerCapture && hit.setPointerCapture(e.pointerId);
    const p = svgPoint(e), s = Math.max(0.25, nearestS(p[0], p[1]));
    B.drag = {s, a0: Math.atan2(p[1] - ANCHOR[1], p[0] - ANCHOR[0]) - B.th * bendAt(s), id: e.pointerId, maxV: 0};
    hit.style.cursor = "grabbing";
  });
  hit.addEventListener("pointermove", e => {
    if (!B.drag || e.pointerId !== B.drag.id) return;
    const p = svgPoint(e), a = Math.atan2(p[1] - ANCHOR[1], p[0] - ANCHOR[0]);
    let d = a - B.drag.a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    B.target = Math.max(-0.75, Math.min(0.5, d / bendAt(B.drag.s)));
  });
  const release = () => {
    if (!B.drag) return;
    const pulled = Math.abs(B.th);
    B.drag = null; B.target = 0; hit.style.cursor = "grab";
    if (pulled > 0.3) shed(Math.min(3, Math.floor(pulled * 5)), 0.6);   // snapping back shakes leaves loose
    SP.tone(180, 140, .18, "sine", .03);
  };
  hit.addEventListener("pointerup", release); hit.addEventListener("pointercancel", release);
  bindCritters();
}

/* ---------------- leaves coming loose and falling ---------------- */
function shed(n, chance) {
  const on = B.leaves.filter(l => l.on && l.grow > 0.9);
  for (const l of on.sort(() => Math.random() - 0.5)) {
    if (n <= 0) break; if (Math.random() > chance) continue; n--;
    l.on = false; l.el.setAttribute("opacity", 0); l.grow = 0;
    const p = rot([l.x, l.y], B.th * bendAt(l.s)), f = $("#fallen"); if (!f) return;
    const el = document.createElementNS(NS, "g"), fill = l.el.querySelector("path").getAttribute("fill"); el.innerHTML = `<g transform="translate(-14 0)">${window.SP_ART.leaf(fill)}</g>`;
    f.appendChild(el);
    B.fallen.push({el, x: p[0], y: p[1] + (B.dy || 0), vx: (Math.random() - 0.5) * 30 + B.v * 18, vy: 0, r: l.r + B.th * 57, vr: (Math.random() - 0.5) * 120, ph: Math.random() * TAU, k: l.k, landed: 0, age: 0});
    SP.tone(1100 + Math.random() * 300, 500, .18, "sine", .015);
  }
}
const groundY = x => window.SP_ART.groundY(x) + 6;      // the edge of the grass, plus a little depth so they spread out

function shape() {      // draw the branch as it is bent now
  const wood = $("#branch-wood"); if (!wood) return; const pts = rest.map((p, i) => rot(p, B.th * bendAt(i / N))), up = [], dn = [];
  pts.forEach((p, i) => { const q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, h = half(i), nx = dy / d, ny = -dx / d, k = ny < 0 ? 1 : -1; up.push([p[0] + nx * h * k, p[1] + ny * h * k]); dn.push([p[0] - nx * h * k, p[1] - ny * h * k]); });
  /* the thick end goes on past the edge of the screen (the picture moves a little with the phone) */ up.unshift([ROOT[0] - ROOT[3] * ROOT[2], ROOT[1] - ROOT[4] * ROOT[2]]); dn.unshift([ROOT[0] + ROOT[3] * ROOT[2], ROOT[1] + ROOT[4] * ROOT[2]]); pts.unshift([ROOT[0], ROOT[1]]);
  const tip = pts[N + 1], e = [tip[0] + (tip[0] - pts[N][0]) * .5, tip[1] + (tip[1] - pts[N][1]) * .5];
  wood.setAttribute("d", "M" + up.map(pt).join("L") + `Q${pt(e)} ` + pt(dn[N + 1]) + "L" + dn.slice(0, N + 1).reverse().map(pt).join("L") + "z");
  $("#branch-light").setAttribute("d", "M" + up.slice(0, N).map((p, i) => pt([p[0] * .7 + pts[i][0] * .3, p[1] * .7 + pts[i][1] * .3])).join("L"));
  $("#branch-hit").setAttribute("d", "M" + pts.map(pt).join("L")); const sn = $("#branch-snow"); if (sn) sn.setAttribute("d", "M" + up.map(p => pt([p[0], p[1] - .5])).join("L"));
  [...$("#branch-twigs").children].forEach((t, k) => { const [i, a, l] = TWIGS[k], p = pts[i + 1], q = (a + B.th * bendAt(i / N) * 57.3) / 57.3, c = Math.cos(q), n = Math.sin(q); t.setAttribute("d", `M${pt(p)}Q${pt([p[0] + c * l * .55 - n * 2.5, p[1] + n * l * .55 + c * 2.5])} ${pt([p[0] + c * l, p[1] + n * l])}`); });
}

/* ---------------- the loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; B.t += dt;
  const wood = $("#branch-wood");
  if (wood && !document.hidden && !$("#game").classList.contains("on")) {
    // spring: stiffer while held; a soft breeze when left alone
    const breeze = (0.025 * Math.sin(B.t * 0.7) + 0.012 * Math.sin(B.t * 1.9 + 1)) * (1 + B.wind * 2.2) + 0.03 * B.wind * Math.sin(B.t * 3.1);
    const tgt = B.drag ? B.target : breeze, k = B.drag ? 140 : 55, c = B.drag ? 14 : 2.6;
    const acc = -k * (B.th - tgt) - c * B.v; B.v += acc * dt; B.th += B.v * dt;
    if (!B.drag && Math.abs(B.v) > 3.2) shed(1, Math.min(0.5, (Math.abs(B.v) - 3.2) * 0.25));
    if (B.drag) B.drag.maxV = Math.max(B.drag.maxV, Math.abs(B.v));
    if (B.drag && Math.abs(B.v) > 4.5) shed(1, 0.12);                       // shaking it while holding
    shape();
    for (const l of B.leaves) {
      if (!l.on) {                                                           // regrow slowly (40 s)
        l.grow = Math.min(1, l.grow + dt / 40);
        if (l.grow >= 1) l.on = true;
      }
      if (l.on) l.el.removeAttribute("opacity"); else l.el.setAttribute("opacity", l.grow < 0.05 ? 0 : (l.grow * 0.9).toFixed(2));
      const a = B.th * bendAt(l.s), p = rot([l.x, l.y], a), flutter = Math.sin(B.t * 1.7 + l.ph) * (3.5 + B.wind * 9) + Math.sin(B.t * 3.1 + l.ph) * Math.min(14, Math.abs(B.v) * 7);
      const sc = (l.on ? 1 : 0.4 + 0.6 * l.grow) * l.k, hang = a * 57.3 * .45;       // the stalk stays on the branch, the leaf swings under it
      l.el.setAttribute("transform", `translate(${pt(p)}) rotate(${(l.r + hang + flutter).toFixed(1)}) scale(${sc.toFixed(2)})`);
    }
    // falling leaves: gravity, air drag, side-to-side flutter
    for (let i = B.fallen.length - 1; i >= 0; i--) {
      const f = B.fallen[i]; f.age += dt;
      if (!f.landed) {
        f.vy += 115 * dt; f.vy *= 1 - 1.55 * dt; f.vx *= 1 - 1.2 * dt;
        const sway = Math.sin(f.age * 2.6 + f.ph) * 34;
        f.x += (f.vx + sway) * dt; f.y += f.vy * dt; f.r += (f.vr + Math.cos(f.age * 2.6 + f.ph) * 90) * dt;
        const gy = groundY(f.x);
        if (f.y >= gy) { f.y = gy; f.landed = f.age; f.r = (f.r % 180) * 0.15; }
      }
      const fade = f.landed ? Math.max(0, 1 - Math.max(0, f.age - f.landed - 25) / 3) : 1;
      f.el.setAttribute("transform", `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.r.toFixed(1)}) scale(${f.k.toFixed(2)} ${(f.k * (f.landed ? .55 : .55 + .45 * Math.abs(Math.cos(f.age * 2.1 + f.ph)))).toFixed(2)})`);
      f.el.setAttribute("opacity", fade.toFixed(2));
      if (fade <= 0 || f.x < -40 || f.x > 400) { f.el.remove(); B.fallen.splice(i, 1); }
    }
    // now and then the wind takes a leaf
    if (B.t > B.windT) { B.windT = B.t + (35 + Math.random() * 50) / (1 + B.wind * 2); if (B.t > 10) { B.v += (Math.random() - 0.5) * 2.4; shed(1, 0.8); } }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------------- the companions ---------------- */
function tween(ms, fn, done) { const t0 = performance.now(); const step = now => { const t = Math.min(1, (now - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else if (done) done(); }; requestAnimationFrame(step); }
const busy = new Set();
function once(id, fn) { return e => { e.stopPropagation(); if (busy.has(id)) return; busy.add(id); fn(() => busy.delete(id)); }; }
function spores(x, y, n, col = "#fff8e0") {
  const g = $("#fallen"); if (!g) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElementNS(NS, "circle"); c.setAttribute("r", 1 + Math.random() * 1.4); c.setAttribute("fill", col); g.appendChild(c);
    const vx = (Math.random() - 0.5) * 22, vy = -14 - Math.random() * 18, ph = Math.random() * TAU;
    tween(1600 + Math.random() * 600, t => { c.setAttribute("cx", (x + vx * t * 1.6 + Math.sin(t * 6 + ph) * 3).toFixed(1)); c.setAttribute("cy", (y + vy * t * 1.6).toFixed(1)); c.setAttribute("opacity", (1 - t).toFixed(2)); }, () => c.remove());
  }
}
let acornT = 0;
function bindCritters() {
  const bug = $("#c-bug"), acorn = $("#c-acorn"), baby = $("#c-baby"), cap = document.querySelector("#shroom path[fill='#d23a2c']");
  for (const el of [bug, acorn, baby, cap]) if (el) el.style.cursor = "pointer";
  // ladybird: a loop over the cap and back
  // v0.6.8 secrets: every garden friend reports its taps (before the once() guard, so quick taps all count)
  [["bug", bug], ["acorn", acorn], ["baby", baby], ["cap", cap]].forEach(([k, el]) => el && el.addEventListener("pointerdown", () => SP.eggTap && SP.eggTap(k)));
  if (bug) bug.addEventListener("pointerdown", once("bug", done => {
    SP.tone(330, 360, .5, "sawtooth", .012);
    tween(2400, t => {
      const a = t * TAU, r = 26 * Math.sin(t * Math.PI);
      const x = Math.sin(a) * r * 1.4, y = -Math.abs(Math.sin(a * 0.5)) * 46 - (1 - Math.cos(a)) * r * 0.4;
      const flap = 1 + Math.sin(t * 160) * 0.18 * Math.sin(t * Math.PI);
      bug.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) translate(100.5 103.5) scale(${flap.toFixed(2)} 1) rotate(${(Math.cos(a) * 30).toFixed(0)}) translate(-100.5 -103.5)`);
    }, () => { bug.removeAttribute("transform"); done(); });
  }));
  // acorn: rolls away and back with a bounce; sometimes Spencer keeps it
  if (acorn) acorn.addEventListener("pointerdown", once("acorn", done => {
    const dir = Math.random() < 0.5 ? -1 : 1; SP.tone(700, 500, .08, "triangle", .05);
    tween(1300, t => { const x = Math.sin(t * Math.PI) * 18 * dir, y = -Math.abs(Math.sin(t * Math.PI * 3)) * 9 * (1 - t), r = t * 720 * dir;
      acorn.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)} 136 258)`); }, () => {
      acorn.removeAttribute("transform"); done();
      if (Date.now() - acornT > 10 * 60000 && Math.random() < 0.35) { acornT = Date.now(); SP.S.acorns += 1; SP.save(); SP.render(); SP.toast(`${SP.S.name} kept that acorn. +1`); SP.SND.coin(); }
    });
  }));
  // baby fly agaric: squish + spores
  if (baby) baby.addEventListener("pointerdown", once("baby", done => {
    SP.tone(240, 520, .14, "triangle", .05); spores(24, 218, 7);
    tween(700, t => { const k = Math.sin(t * Math.PI * 2.5) * (1 - t) * 0.35;
      baby.setAttribute("transform", `translate(14 222) translate(10 14) scale(${(1 + k * 0.6).toFixed(2)} ${(1 - k).toFixed(2)}) translate(-10 -14)`); }, () => { baby.setAttribute("transform", "translate(14 222)"); done(); });
  }));
  // the big mushroom: boing + a glow pulse + spores from under the cap
  if (cap) cap.addEventListener("pointerdown", once("cap", done => {
    const sh = $("#shroom"), glow = $("#glow"); SP.tone(160, 320, .25, "sine", .06); spores(74, 160, 12, "#fff3c4");
    tween(900, t => { const k = Math.sin(t * Math.PI * 3) * (1 - t) * 0.08;
      sh.setAttribute("transform", `translate(73 236) scale(${(1 + k).toFixed(3)} ${(1 - k).toFixed(3)}) translate(-73 -236)`);
      if (glow) glow.setAttribute("opacity", Math.max(+(glow.dataset.base || 0), Math.sin(t * Math.PI)).toFixed(2)); },
      () => { sh.removeAttribute("transform"); if (window.SPENCER_CLOCK) window.SPENCER_CLOCK.paint(); if (SP.S.asleep && glow) glow.setAttribute("opacity", 1); done(); });
  }));
}

window.SPENCER_NATURE = {bind, B, shed};
bind();
})();
