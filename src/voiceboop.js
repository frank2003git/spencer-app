/* ============================================================================================================
   voiceboop.js (v0.5.5) – voice boops: record up to 4 seconds on the phone, the other hedgehog says it (list item 8).
   Phone: microphone → 16 kHz mono → 140 Hz high-pass (the 28 mm speaker can't do bass) → silence trimmed → even
   loudness → 4:1 IMA ADPCM, exactly like tools/make_sounds.py, so it sounds the same as the built-in clips.
   Relay: aboop/PAIR/app/<me>/vm, retained, binary: "VM1" + uint32 id (unix s) + uint32 samples + ADPCM.
   Firmware 0.5.5 plays it once (blush + shiver), holds it back in quiet hours, ignores it after 6 hours.
   The recorder lives at the top of the Voice box sheet (Settings → Voice box).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
if (!SP || !NET) return;
const RATE = 16000, MAX_S = 4, GAP_MS = 30000;
const them = () => NET.partner ? NET.name(NET.partner) : "your love";

/* ---------- IMA ADPCM (must match aboop/adpcm.h and make_sounds.py) ---------- */
const IDX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157,
  173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066,
  2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500,
  20350, 22385, 24623, 27086, 29794, 32767];
function step(pred, index, nib) {
  const st = STEP[index]; let diff = st >> 3;
  if (nib & 4) diff += st; if (nib & 2) diff += st >> 1; if (nib & 1) diff += st >> 2;
  pred = nib & 8 ? pred - diff : pred + diff; pred = Math.max(-32768, Math.min(32767, pred));
  index = Math.max(0, Math.min(88, index + IDX[nib])); return [pred, index];
}
function encode(pcm) {   // Int16Array → Uint8Array (low nibble first)
  const out = new Uint8Array((pcm.length + 1) >> 1); let pred = 0, index = 0;
  for (let i = 0; i < pcm.length; i++) {
    let diff = pcm[i] - pred, nib = 0; if (diff < 0) { nib = 8; diff = -diff; }
    let st = STEP[index]; if (diff >= st) { nib |= 4; diff -= st; } st >>= 1; if (diff >= st) { nib |= 2; diff -= st; } st >>= 1; if (diff >= st) nib |= 1;
    out[i >> 1] |= i & 1 ? nib << 4 : nib; [pred, index] = step(pred, index, nib);
  }
  return out;
}
function decode(data, n) {
  const out = new Int16Array(n); let pred = 0, index = 0;
  for (let i = 0; i < n; i++) { const nib = i & 1 ? data[i >> 1] >> 4 : data[i >> 1] & 15; [pred, index] = step(pred, index, nib); out[i] = pred; }
  return out;
}

/* ---------- clean-up, like make_sounds.py ---------- */
async function toRate(buf) {   // AudioBuffer → Float32Array, mono 16 kHz, high-passed
  const n = Math.ceil(buf.duration * RATE), oc = new OfflineAudioContext(1, Math.max(1, n), RATE);
  const src = oc.createBufferSource(); src.buffer = buf;
  const hp = oc.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 140; hp.Q.value = Math.SQRT1_2;
  src.connect(hp).connect(oc.destination); src.start();
  return (await oc.startRendering()).getChannelData(0);
}
function clean(s) {
  const win = 320, rms = [];
  for (let i = 0; i < s.length; i += win) { let a = 0, k = 0; for (let j = i; j < Math.min(s.length, i + win); j++, k++) a += s[j] * s[j]; rms.push(Math.sqrt(a / Math.max(1, k))); }
  const top = Math.max(...rms, 0); if (top < 1e-3) return null;
  const idx = rms.map((r, i) => r > 0.06 * top ? i : -1).filter(i => i >= 0), runs = [];
  for (const i of idx) { if (runs.length && i - runs[runs.length - 1][1] <= 18) runs[runs.length - 1][1] = i; else runs.push([i, i]); }
  let keep = runs.filter(r => r[1] - r[0] + 1 >= 8 || Math.max(...rms.slice(r[0], r[1] + 1)) >= 0.3 * top); if (!keep.length) keep = runs;
  const a = Math.max(0, (keep[0][0] - 6) * win), b = Math.min(s.length, (keep[keep.length - 1][1] + 12) * win, a + MAX_S * RATE);
  const cut = s.slice(a, b), sp = rms.slice(keep[0][0], keep[keep.length - 1][1] + 1).filter(r => r > 0.06 * top);
  const speech = Math.sqrt(sp.reduce((t, r) => t + r * r, 0) / Math.max(1, sp.length)) || 1e-3;
  let peak = 0; for (const v of cut) peak = Math.max(peak, Math.abs(v));
  const g = Math.min(0.158 / speech, 0.891 / Math.max(peak, 1e-4)), f = 128, out = new Int16Array(cut.length);
  for (let i = 0; i < cut.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(cut[i] * g * Math.min(1, (i + 1) / f, (cut.length - i) / f) * 32767)));
  return out;
}
function packet(pcm) {
  const data = encode(pcm), p = new Uint8Array(11 + data.length), dv = new DataView(p.buffer);
  p.set([86, 77, 49]); dv.setUint32(3, Math.floor(Date.now() / 1000), true); dv.setUint32(7, pcm.length, true); p.set(data, 11);
  return p;
}

/* ---------- recording ---------- */
let rec = null, chunks = [], ready = null, stopT = 0, lastSent = 0, ctx = null;
const msg = t => { const m = $("#vbr-msg"); if (m) m.textContent = t; };
function btn(label, on) { const b = $("#vbr-rec"); if (b) { b.textContent = label; b.setAttribute("aria-pressed", on ? "true" : "false"); } }
async function start() {
  if (!navigator.mediaDevices || !window.MediaRecorder) return msg("This phone's browser can't record here.");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
    chunks = []; rec = new MediaRecorder(stream);
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); clearTimeout(stopT); btn("Record", false); await finish(); };
    rec.start(); btn("Stop", true); msg(`Recording… (up to ${MAX_S} s)`);
    stopT = setTimeout(() => rec && rec.state === "recording" && rec.stop(), (MAX_S + 0.6) * 1000);
  } catch (e) { msg("No microphone: allow it in the browser's site settings."); }
}
async function finish() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const buf = await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer());
    const pcm = clean(await toRate(buf));
    if (!pcm || pcm.length < RATE * 0.25) { ready = null; draw(); return msg("Didn't catch anything. Try again, a bit closer."); }
    ready = packet(pcm); draw(); msg(`${(pcm.length / RATE).toFixed(1)} s · listen, then send.`);
  } catch (e) { console.warn(e); msg("Couldn't read the recording. Try again."); }
}
function listen() {   // exactly what the hedgehog will play (decoded ADPCM)
  if (!ready) return;
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  const n = new DataView(ready.buffer).getUint32(7, true), pcm = decode(ready.subarray(11), n);
  const b = ctx.createBuffer(1, n, RATE), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = pcm[i] / 32768;
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
}
function send() {
  if (!ready) return;
  if (!NET.connected || !NET.me) return msg("Not connected.");
  if (Date.now() - lastSent < GAP_MS) return msg("Give the last one a moment to arrive.");
  if (!NET.pub(`app/${NET.me}/vm`, ready, {retain: true, qos: 1})) return msg("Couldn't send. Try again.");
  lastSent = Date.now(); ready = null; draw();
  if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(NET.partner, "voiceboop", `${NET.name(NET.me)} sent you a voice boop`, "Listen to your hedgehog.");
  msg(`Sent! ${(t => t[0].toUpperCase() + t.slice(1))(them())}'s hedgehog says it now (or after quiet hours).`);
}
function draw() {
  const l = $("#vbr-listen"), s = $("#vbr-send"); if (l) l.disabled = !ready; if (s) s.disabled = !ready;
}
function html() {
  return `<div style="background:rgba(200,32,26,.07);border-radius:16px;padding:12px 14px;margin:4px 0 14px">
    <b style="font-size:16px">Voice boop</b><p style="font-size:14px;margin:4px 0 8px">Say something (up to ${MAX_S} seconds) and ${SP.esc(them())}'s hedgehog says it.</p>
    <div class="row"><button id="vbr-rec" style="background:var(--red);color:#fff">Record</button><button id="vbr-listen" disabled>Listen</button><button id="vbr-send" disabled>Send</button></div>
    <p id="vbr-msg" style="font-size:13px;opacity:.75;margin:6px 0 0"></p></div>`;
}
function wire() {
  const r = $("#vbr-rec"); if (!r) return;
  r.onclick = () => rec && rec.state === "recording" ? rec.stop() : start();
  $("#vbr-listen").onclick = listen; $("#vbr-send").onclick = send; draw();
}
// put the recorder at the top of the Voice box sheet whenever it opens
new MutationObserver(() => { const b = $("#vb-body"); if (b && !$("#vbr-rec")) { b.insertAdjacentHTML("afterbegin", html()); wire(); } })
  .observe(document.getElementById("sheet") || document.body, {childList: true, subtree: true});
window.SPENCER_VOICEBOOP = {encode, decode, clean, packet, setReady: p => { ready = p; draw(); }, send};
})();
