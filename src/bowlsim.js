"use strict";
{
/* ===================== Pins that really fall (v0.9.5, polish list 7) =====================
   A small rigid-body world, only for ten pins and one ball. A pin is five balls on an axis (belly, foot, neck, head) and a flat foot of
   eight points; the lane, the gutters, the side walls and the pit are planes. No drawing here, so it can be tested by itself.
   Units: half a lane = 1 (52 cm), z runs from the foul line (0) to the pins (15.5 …). */
const PINS = [[0, 15.5], [-.29, 15.95], [.29, 15.95], [-.58, 16.4], [0, 16.4], [.58, 16.4], [-.87, 16.85], [-.29, 16.85], [.29, 16.85], [.87, 16.85]];
const COM = .28, H = .73, BR = .2, MB = 5.6, SPH = [[.10, .086], [.22, .115], [.375, .078], [.52, .05], [.665, .064]].map(([y, r]) => [y - COM, r]), FOOT = [...Array(8)].map((_, i) => [Math.cos(i / 8 * 6.2832) * .062, -COM, Math.sin(i / 8 * 6.2832) * .062]);
const II = 1 / .0415, IY = 1 / .0052, GR = 18.5, PIT = 17.35, WALL = 1.36;                // 9.81 m/s² = 18.7 of our units
const ground = (x, z) => z > PIT ? -.7 : Math.abs(x) > 1.02 ? -.13 : 0;
function sim({rnd = Math.random} = {}) {
  const pins = [], S = {pins, ball: null, hits: 0, t: 0, onHit: null, rack, put, step, throwBall, down: p => p.gone || p.y < .2 || up(p) < .9 || p.z > PIT, calm: () => pins.every(p => p.gone || p.sleep || p.z > PIT + .1)};
  const up = p => 1 - 2 * (p.q[0] * p.q[0] + p.q[2] * p.q[2]);      // the y of its own up-axis
  function put(p, i) { const [x, z] = PINS[i]; Object.assign(p, {i, x, y: COM, z, v: [0, 0, 0], w: [0, 0, 0], q: [0, rnd() * .02, 0, 1], sleep: true, still: 0, gone: false}); return p; }
  function rack() { pins.length = 0; PINS.forEach((_, i) => pins.push(put({}, i))); }
  function throwBall(x, vx, vz, o = {}) { S.ball = Object.assign({x, y: BR, z: .6, vx, vy: 0, vz, gut: false, hit: false, t: 0, hook: 0, rx: 0}, o); S.hits = 0; }
  /* q·v for a vector on the axis / anywhere */
  const rot = (q, a, b, c) => { const [x, y, z, w] = q, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
  const axis = q => rot(q, 0, 1, 0);
  /* inverse inertia (long axis u): I⁻¹ a = II·a + (IY − II)(a·u)u */
  const inv = (u, a) => { const d = (a[0] * u[0] + a[1] * u[1] + a[2] * u[2]) * (IY - II); return [a[0] * II + u[0] * d, a[1] * II + u[1] * d, a[2] * II + u[2] * d]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vel = (p, r) => { const c = cross(p.w, r); return [p.v[0] + c[0], p.v[1] + c[1], p.v[2] + c[2]]; }, kick = (p, u, r, j) => { p.v[0] += j[0]; p.v[1] += j[1]; p.v[2] += j[2]; const d = inv(u, cross(r, j)); p.w[0] += d[0]; p.w[1] += d[1]; p.w[2] += d[2]; };
  const mass = (u, r, n) => { const c = cross(r, n); return dot(inv(u, c), c) + 1; };
  /** against something that doesn't move: point r from the middle, normal n, how deep */
  function fixed(p, u, r, n, deep, e, mu) { const v = vel(p, r), vn = dot(v, n); if (vn < 0) { const jn = -(1 + (vn < -.7 ? e : 0)) * vn / mass(u, r, n); kick(p, u, r, [n[0] * jn, n[1] * jn, n[2] * jn]); const v2 = vel(p, r), a = dot(v2, n), t = [v2[0] - n[0] * a, v2[1] - n[1] * a, v2[2] - n[2] * a], l = Math.hypot(...t); if (l > 1e-5) { const tn = [t[0] / l, t[1] / l, t[2] / l], jt = Math.min(mu * jn, l / mass(u, r, tn)); kick(p, u, r, [-tn[0] * jt, -tn[1] * jt, -tn[2] * jt]); } } if (deep > .001) { const k = (deep - .001) * .28; p.x += n[0] * k; p.y += n[1] * k; p.z += n[2] * k; } }
  function step(dt) {
    S.t += dt; const b = S.ball;
    if (b) { b.t += dt; if (!b.gut) { b.vx += b.hook * dt * Math.min(1, Math.max(0, (b.z - 4) / 5)) * 1.5; b.vz *= 1 - .03 * dt; } b.x += b.vx * dt; b.z += b.vz * dt; const g = ground(b.x, b.z) + BR; if (b.y > g || b.vy) { b.vy -= GR * dt; b.y += b.vy * dt; if (b.y < g) { b.y = g; b.vy = b.vy < -1 ? -b.vy * .25 : 0; } } if (!b.gut && Math.abs(b.x) > 1.03 && b.z < PIT) { b.gut = true; b.vx = 0; if (S.onGutter) S.onGutter(); } if (b.gut && b.z < PIT) b.x += (Math.sign(b.x) * 1.19 - b.x) * Math.min(1, dt * 14); if (b.z > 18.3) { b.z = 18.3; b.vz *= -.12; b.vx *= .5; } if (b.z > PIT) { b.vz *= 1 - 1.5 * dt; b.vx *= 1 - 1.5 * dt; if (Math.abs(b.x) > 1.05) { b.x = Math.sign(b.x) * 1.05; b.vx *= -.3; } } }
    for (const p of pins) { if (p.gone || p.sleep) continue; p.v[1] -= GR * dt; p.x += p.v[0] * dt; p.y += p.v[1] * dt; p.z += p.v[2] * dt; const [wx, wy, wz] = p.w, q = p.q, h = dt * .5, [x, y, z, w] = q; q[0] += h * (wx * w + wy * z - wz * y); q[1] += h * (wy * w + wz * x - wx * z); q[2] += h * (wz * w + wx * y - wy * x); q[3] += h * (-wx * x - wy * y - wz * z); const l = 1 / Math.hypot(...q); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; p.w[0] *= 1 - .5 * dt; p.w[1] *= 1 - 1.6 * dt; p.w[2] *= 1 - .5 * dt; }
    /* the ball against the pins: the ball stays on the lane, so it only takes the sideways part */
    if (b) for (const p of pins) { if (p.gone || Math.abs(p.z - b.z) > .75 || Math.abs(p.x - b.x) > .75) continue; const u = axis(p.q); for (const [o, r] of SPH) { const c = [p.x + u[0] * o, p.y + u[1] * o, p.z + u[2] * o], d = [c[0] - b.x, c[1] - b.y, c[2] - b.z], l = Math.hypot(...d), deep = r + BR - l; if (deep <= 0 || !l) continue; const n = [d[0] / l, d[1] / l, d[2] / l], rr = [u[0] * o - n[0] * r, u[1] * o - n[1] * r, u[2] * o - n[2] * r], v = vel(p, rr), vn = (v[0] - b.vx) * n[0] + v[1] * n[1] + (v[2] - b.vz) * n[2]; p.sleep = false; p.still = 0;
      if (vn < 0) { const j = -(1.62) * vn / (mass(u, rr, n) + (n[0] * n[0] + n[2] * n[2]) / MB); kick(p, u, rr, [n[0] * j, n[1] * j, n[2] * j]); b.vx -= n[0] * j / MB; b.vz -= n[2] * j / MB; if (!b.hit) b.hit = true; S.hits++; if (S.onHit) S.onHit(Math.min(1, -vn / 9), "ball", p); } p.x += n[0] * deep * .5; p.z += n[2] * deep * .5; } }
    /* pins against pins */
    for (let i = 0; i < pins.length; i++) { const p = pins[i]; if (p.gone) continue; for (let k = i + 1; k < pins.length; k++) { const q = pins[k]; if (q.gone || (p.sleep && q.sleep)) continue; const dx = q.x - p.x, dz = q.z - p.z, dy = q.y - p.y; if (dx * dx + dy * dy + dz * dz > .81) continue; const u = axis(p.q), s = axis(q.q); let best = null;
      for (const [o, r] of SPH) for (const [o2, r2] of SPH) { const d = [q.x + s[0] * o2 - p.x - u[0] * o, q.y + s[1] * o2 - p.y - u[1] * o, q.z + s[2] * o2 - p.z - u[2] * o], l = Math.hypot(...d), deep = r + r2 - l; if (deep > 0 && l > 0 && (!best || deep > best.deep)) best = {deep, n: [d[0] / l, d[1] / l, d[2] / l], o, r, o2, r2}; } if (!best) continue;
      const {n, o, r, o2, r2, deep} = best, a = [u[0] * o + n[0] * r, u[1] * o + n[1] * r, u[2] * o + n[2] * r], c = [s[0] * o2 - n[0] * r2, s[1] * o2 - n[1] * r2, s[2] * o2 - n[2] * r2], va = vel(p, a), vb = vel(q, c), vn = dot([vb[0] - va[0], vb[1] - va[1], vb[2] - va[2]], n); if (vn < -.02 || deep > .012) { p.sleep = q.sleep = false; p.still = q.still = 0; }
      if (vn < 0) { const j = -1.66 * vn / (mass(u, a, n) + mass(s, c, n)); kick(p, u, a, [-n[0] * j, -n[1] * j, -n[2] * j]); kick(q, s, c, [n[0] * j, n[1] * j, n[2] * j]); if (vn < -.8 && S.onHit) S.onHit(Math.min(1, -vn / 8), "pin", p); } const m = deep * .3; p.x -= n[0] * m; p.z -= n[2] * m; q.x += n[0] * m; q.z += n[2] * m; } }
    /* the floor, the gutters, the side walls and the pit */
    for (const p of pins) { if (p.gone || p.sleep) continue; const u = axis(p.q), up1 = u[1];
      if (up1 > .3) for (const f of FOOT) { const r = rot(p.q, f[0], f[1], f[2]), g = ground(p.x + r[0], p.z + r[2]), deep = g - (p.y + r[1]); if (deep > 0) fixed(p, u, r, [0, 1, 0], deep, .12, .42); }
      for (const [o, rad] of SPH) { const cx = p.x + u[0] * o, cy = p.y + u[1] * o, cz = p.z + u[2] * o, g = ground(cx, cz), deep = g + rad - cy; if (deep > 0 && deep < .3) fixed(p, u, [u[0] * o, u[1] * o - rad, u[2] * o], [0, 1, 0], deep, .38, .3); if (Math.abs(cx) + rad > WALL && cz > 14.4) { const k = Math.sign(cx); fixed(p, u, [u[0] * o + k * rad, u[1] * o, u[2] * o], [-k, 0, 0], Math.abs(cx) + rad - WALL, .55, .2); if (Math.abs(p.v[0]) > 1 && S.onHit) S.onHit(.25, "wall", p); } if (cz + rad > 18.6) fixed(p, u, [u[0] * o, u[1] * o, u[2] * o + rad], [0, 0, -1], cz + rad - 18.6, .1, .5); }
      const e = dot(p.v, p.v) + dot(p.w, p.w) * .04; if (e < (up1 > .995 ? .006 : .02)) { p.still += dt; if (p.still > .22) { p.sleep = true; p.v = [0, 0, 0]; p.w = [0, 0, 0]; } } else p.still = 0; }
  }
  rack(); return S;
}
window.SPENCER_BOWLSIM = {sim, PINS, COM, H, BR, PIT};
}
