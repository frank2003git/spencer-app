"use strict";
{
/* ===================== Real sounds (v0.9.2, polish list 40, first part) =====================
   Everything is made in the phone: filtered noise for grass, sand and water, struck partials for wood, glass and the cup.
   No files, no downloads. Follows Settings → Sound. SFX.<name>(strength 0..1). loop(kind) = a sound that goes on (rolling). */
const SP = window.SP; let AC = null, noise = null, out = null;
const ctx = () => { if (!SP.S.sound) return null; try { AC = AC || SP.audio(); if (AC.state === "suspended") AC.resume(); if (!out) { out = AC.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(AC.destination); room(); } return AC; } catch (e) { return null; } };
/** a small wooden room: a short, dark echo behind everything, so nothing sounds like it comes straight from a chip */
function room() { try { const n = Math.floor(AC.sampleRate * .42), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const e = Math.pow(1 - i / n, 3.200); l += ((Math.random() * 2 - 1) - l) * (.55 - .4 * i / n); d[i] = l * e; } const c = AC.createConvolver(), g = AC.createGain(); c.buffer = b; g.gain.value = .22; out.connect(c).connect(g).connect(AC.destination); } catch (e) {} }
const buf = () => { if (noise) return noise; const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noise = b; };
/** a puff of noise: f → f1 (Hz), q = how narrow, a = seconds to swell, dur = seconds to die away */
function puff({f = 800, f1 = f, q = 1, dur = .2, a = .004, vol = .2, at = 0, type = "bandpass"}) {
  const A = ctx(); if (!A) return; const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf(); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + a + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + a + dur + .05); }
/** something struck: partials [frequency, loudness, seconds] */
function hit(parts, vol = .2, at = 0) { const A = ctx(); if (!A) return; const t = A.currentTime + at; for (const [f, v, d] of parts) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * vol, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .03); } }
const r = (a, b) => a + Math.random() * (b - a);
const LOOPS = {grass: [900, .7, "bandpass"], sand: [2600, .5, "bandpass"], wood: [320, 1.6, "bandpass"], gravel: [1500, .6, "bandpass"], water: [520, .5, "lowpass"], wind: [420, .8, "bandpass"]};
/** something like a small voice: a buzzy source through two mouth resonances */
function voice(f0, f1, dur, vol = .2, at = 0, open = 900) { const A = ctx(); if (!A) return; const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(), a = A.createBiquadFilter(), b = A.createBiquadFilter(), v = A.createOscillator(), vg = A.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); v.frequency.value = 6.500; vg.gain.value = f0 * .012; v.connect(vg).connect(o.frequency); a.type = "lowpass"; a.frequency.setValueAtTime(open * .8, t); a.frequency.linearRampToValueAtTime(open * 1.700, t + dur * .35); a.frequency.linearRampToValueAtTime(open, t + dur); b.type = "peaking"; b.frequency.value = open * 1.500; b.Q.value = 2.500; b.gain.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.025, dur * .3)); g.gain.setValueAtTime(vol, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .04); o.connect(a).connect(b).connect(g).connect(out); o.start(t); v.start(t); o.stop(t + dur + .08); v.stop(t + dur + .08); }
const blip = (f0, f1, dur, vol) => { const A = ctx(); if (!A) return; const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .02); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .04); };
window.SFX = {puff, hit, voice, blip, bus: () => ctx() ? out : null,
  putt: (p = .5) => { hit([[r(1700, 1850), .5, .05], [r(2900, 3150), .3, .03], [r(520, 580), .8, .06]], .1 + p * .16); puff({f: 3200, f1: 1800, q: .8, dur: .035, vol: .06 + p * .1}); },
  knock: (p = .5) => { const f = r(.92, 1.08); hit([[210 * f, 1, .12], [520 * f, .55, .07], [1180 * f, .25, .04]], .08 + p * .3); puff({f: 900, f1: 400, q: .7, dur: .04, vol: .05 + p * .1}); },
  boing: (p = .5) => { hit([[r(150, 170), 1, .22], [r(310, 330), .5, .16]], .14 + p * .2); puff({f: 300, f1: 160, q: 1.2, dur: .1, vol: .1}); },
  cup: () => { [0, .07, .125, .17, .2].forEach((at, i) => hit([[r(760, 820) - i * 26, .8, .07], [r(1650, 1800), .35, .04]], .2 - i * .03, at)); hit([[180, 1, .16]], .22, .05); },
  splash: (p = .7) => { puff({f: 1400, f1: 380, q: .5, dur: .5, vol: .22 * p + .08, a: .012}); puff({f: 4200, f1: 1800, q: .6, dur: .3, vol: .1 * p, a: .02, at: .03}); for (let i = 0; i < 6; i++) hit([[r(500, 1300), 1, .06]], .05, .12 + i * r(.04, .08)); },
  drip: () => hit([[r(700, 1100), 1, .08]], .07),
  sand: (p = .5) => { puff({f: 3000, f1: 1500, q: .5, dur: .22, vol: .1 + p * .16, a: .008}); },
  rustle: (p = .5) => { for (let i = 0; i < 3; i++) puff({f: r(2600, 4200), f1: 2000, q: .7, dur: r(.05, .1), vol: .05 + p * .07, at: i * .045, a: .015}); },
  whoosh: (p = .5) => puff({f: 380, f1: 1300, q: 1.1, dur: .22, vol: .08 + p * .14, a: .08}),
  hoof: (p = .3, stone = false) => { const f = r(.9, 1.1); if (stone) { hit([[900 * f, 1, .035], [1900 * f, .5, .02], [260 * f, .7, .05]], p * .55); puff({f: 2600, q: .8, dur: .02, vol: p * .16}); } else { hit([[105 * f, 1, .08], [190 * f, .5, .05]], p * .8); puff({f: 420 * f, f1: 200, q: .7, dur: .06, vol: p * .3, type: "lowpass"}); } },
  pick: (n = 0) => { const f = 660 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12][n % 6]); hit([[f, 1, .16], [f * 2, .35, .1]], .13); puff({f: 3800, q: .7, dur: .03, vol: .04}); },
  pin: (p = .5) => { const f = r(.88, 1.14); hit([[780 * f, 1, .07], [1490 * f, .7, .05], [2630 * f, .4, .03], [330 * f, .5, .08]], .05 + p * .2); puff({f: 2400 * f, f1: 1100, q: .8, dur: .025, vol: .03 + p * .12}); },
  bird: (v = 1) => { const A = ctx(); if (!A) return; const t = A.currentTime, f = r(2400, 3400), n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const o = A.createOscillator(), g = A.createGain(), at = t + i * r(.1, .15); o.frequency.setValueAtTime(f * r(.95, 1.1), at); o.frequency.exponentialRampToValueAtTime(f * r(1.15, 1.35), at + .05); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.018 * v, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + .08); o.connect(g).connect(out); o.start(at); o.stop(at + .1); } },
  cricket: (v = 1) => { const f = r(4100, 4500); for (let i = 0; i < 3; i++) hit([[f, 1, .035]], .012 * v, i * .055); },
  /** a sound that goes on: const l = SFX.loop("grass"); l.set(volume 0..1, speed 0..1); l.stop() */
  loop(kind) { let s = null, b, g; const [f, q, ty] = LOOPS[kind] || LOOPS.grass; return {
    set(v, sp = .5) { if (v < .004 && !s) return; const A = ctx(); if (!A) { if (s) this.stop(); return; } if (!s) { s = A.createBufferSource(); b = A.createBiquadFilter(); g = A.createGain(); s.buffer = buf(); s.loop = true; b.type = ty; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); }
      { const t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * .3, t, .04); g.gain.setTargetAtTime(0, t + .22, .06); }      // v0.9.5: silent by itself when nobody keeps it going (the ball fell in the cup, the phone locked)
      b.frequency.setTargetAtTime(f * (.55 + sp * .9), A.currentTime, .05); },
    stop() { if (!s) return; const q = s; try { g.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => { try { q.stop(); } catch (e) {} }, 300); } catch (e) {} s = null; }}; }};
}
