/* ============================================================================================================
   weather.js (v0.5.5) – Live weather in Enschede and Sofia, side by side.
   Open-Meteo (free, no key, no account; one request for both cities), refreshed every 15 minutes while the app is open
   and kept on the phone for when it's offline. A small pill hanging under the needs bar (HTML, so the gap matches the bars on every screen size); tap it for both
   cities in detail (now, today's low/high, the local time there, sunrise/sunset).
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
if (!SP) return;
const CITIES = {frank: ["Enschede", 52.2215, 6.8937, "Europe/Amsterdam"], kalina: ["Sofia", 42.6977, 23.3219, "Europe/Sofia"]};
const URL_ = "https://api.open-meteo.com/v1/forecast?latitude=52.2215,42.6977&longitude=6.8937,23.3219" +
  "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,precipitation" +
  "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=1";
const KEY = "spencer-weather-v1", EVERY = 15 * 6e4;
let W = null; try { W = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
let busy = false, failAt = 0;

async function load(force) {
  if (busy || (!force && W && Date.now() - W.t < EVERY) || (!force && Date.now() - failAt < 2 * 6e4)) return;   // after a failure: wait 2 min
  busy = true;
  try {
    const r = await fetch(URL_, {cache: "no-store"}); if (!r.ok) throw new Error(r.status);
    const j = await r.json(), a = Array.isArray(j) ? j : [j];
    if (a.length < 2) throw new Error("one city");
    W = {t: Date.now(), c: {frank: pick(a[0]), kalina: pick(a[1])}};
    try { localStorage.setItem(KEY, JSON.stringify(W)); } catch (e) {}
    paint(true); if (window.SPENCER_SKY) SPENCER_SKY.paint(); const b = $("#wx-body"); if (b) b.innerHTML = body();
  } catch (e) { failAt = Date.now(); console.warn("[weather]", e); }
  busy = false;
}
const pick = x => ({T: x.current.temperature_2m, F: x.current.apparent_temperature, code: x.current.weather_code, day: x.current.is_day,
  wind: x.current.wind_speed_10m, pr: x.current.precipitation, hi: x.daily.temperature_2m_max[0], lo: x.daily.temperature_2m_min[0],
  rise: x.daily.sunrise[0], set: x.daily.sunset[0]});

/* ---------- weather codes (WMO) → word + icon ---------- */
const kind = c => c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloudy" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : c <= 67 ? "rain"
  : c <= 77 ? "snow" : c <= 82 ? "rain" : c <= 86 ? "snow" : "storm";
const WORD = {clear: ["clear sky", "clear night"], partly: ["some clouds", "some clouds"], cloudy: ["cloudy", "cloudy"], fog: ["foggy", "foggy"],
  drizzle: ["drizzle", "drizzle"], rain: ["rain", "rain"], snow: ["snow", "snow"], storm: ["thunderstorm", "thunderstorm"]};
function icon(c, day, s = 22) {
  const k = kind(c), sun = day ? `<circle cx="9" cy="9" r="5" fill="#ffd23f"/>` : `<path d="M12 3a6 6 0 1 0 5 9a5 5 0 1 1-5-9z" fill="#fff3c4"/>`;
  const cloud = (f = "#e9edf2") => `<path d="M7 20h11a4 4 0 0 0 0-8a6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 20z" fill="${f}" stroke="#0004" stroke-width=".6"/>`;
  const g = {clear: day ? `<circle cx="12" cy="12" r="6" fill="#ffd23f"/><g stroke="#ffd23f" stroke-width="2" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="12" y1="2.5" x2="12" y2="4.5" transform="rotate(${a} 12 12)"/>`).join("")}</g>` : `<path d="M14 3a8 8 0 1 0 7 11a7 7 0 1 1-7-11z" fill="#fff3c4"/>`,
    partly: sun + cloud(), cloudy: cloud("#c9d1da"), fog: `<g stroke="#c9d1da" stroke-width="2.4" stroke-linecap="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="2" y1="14" x2="18" y2="14"/><line x1="6" y1="19" x2="22" y2="19"/></g>`,
    drizzle: cloud("#c9d1da") + `<g fill="#5aa9e6"><circle cx="9" cy="22" r="1"/><circle cx="14" cy="23" r="1"/></g>`,
    rain: cloud("#b5bfca") + `<g stroke="#5aa9e6" stroke-width="1.8" stroke-linecap="round"><line x1="8" y1="21" x2="7" y2="24"/><line x1="12" y1="21" x2="11" y2="24"/><line x1="16" y1="21" x2="15" y2="24"/></g>`,
    snow: cloud("#dfe6ee") + `<g fill="#fff" stroke="#9fb6cc" stroke-width=".6"><circle cx="8" cy="22.5" r="1.4"/><circle cx="13" cy="23" r="1.4"/><circle cx="17.5" cy="22" r="1.4"/></g>`,
    storm: cloud("#8e9aa8") + `<path d="M12 18l-3 5h3l-1 4 4-6h-3l1-3z" fill="#ffd23f"/>`}[k];
  return `<svg viewBox="0 0 24 26" width="${s}" height="${s}" aria-hidden="true">${g}</svg>`;
}
const deg = v => `${Math.round(v)}°`;
const timeIn = (tz, at = Date.now()) => new Date(at).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", timeZone: tz});
const order = () => (NET && NET.me === "kalina") ? ["kalina", "frank"] : ["frank", "kalina"];

/* ---------- the home chip ---------- */
let painted = "";
function paint(force) {   // an HTML pill hanging under the needs bar (same 8 px gap as between the two bars)
  const el = document.getElementById("wx"); if (!el) return;
  if (!el.onclick) el.onclick = e => { e.stopPropagation(); sheet(); };
  if (!W || !W.c || Date.now() - W.t > 6 * 3600e3) { if (!el.classList.contains("wait")) { el.classList.add("wait"); painted = ""; el.innerHTML = order().map(k => `<span class="c">${icon(3, 1, 22)}<span><small>${CITIES[k][0]}</small><b>0°</b></span></span>`).join('<span class="sep"></span>'); } return; }   // nothing (new enough) yet: its place is kept, so nothing below it moves when the weather comes in
  el.classList.remove("wait");
  const key = W.t + "|" + order().join();
  if (!force && key === painted && el.firstChild) return;
  painted = key;
  el.innerHTML = order().map(k => { const c = W.c[k]; return `<span class="c">${icon(c.code, c.day, 22)}<span><small>${CITIES[k][0]}</small><b>${deg(c.T)}</b></span></span>`; }).join('<span class="sep"></span>');
}
setInterval(() => { if (!document.hidden) { paint(false); load(false); } }, 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) load(false); });
paint(false); setTimeout(() => load(false), 1200);

/* ---------- the sheet ---------- */
function card(k) {
  const [n, , , tz] = CITIES[k], c = W.c[k], kd = kind(c.code);
  const hm = s => (s || "").slice(11, 16);
  return `<div style="background:rgba(0,0,0,.045);border-radius:16px;padding:12px 14px;margin:8px 0;display:flex;gap:12px;align-items:center">
    <div style="flex:none">${icon(c.code, c.day, 56)}</div>
    <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-size:17px">${n}</b><span style="font-size:13px;opacity:.7">${timeIn(tz)} there</span></div>
      <div style="font-size:30px;font-weight:700;line-height:1.1">${deg(c.T)} <span style="font-size:15px;font-weight:500;opacity:.75">${WORD[kd][c.day ? 0 : 1]}</span></div>
      <div style="font-size:13px;opacity:.75">feels like ${deg(c.F)} · today ${deg(c.lo)} to ${deg(c.hi)} · wind ${Math.round(c.wind)} km/h</div>
      <div style="font-size:13px;opacity:.75">sunrise ${hm(c.rise)} · sunset ${hm(c.set)}</div></div></div>`;
}
function body() {
  if (!W || !W.c) return `<p>Fetching the weather…</p>`;
  const [a, b] = order(), A = W.c[a], B = W.c[b], d = Math.round(A.T - B.T), nb = CITIES[b][0];
  const line = Math.abs(d) < 1 ? "Exactly the same temperature, almost like being in the same place." :
    d > 0 ? `It's ${d}° colder in ${nb}${B.T < 3 ? ": a scarf day!" : "."}` : `It's ${-d}° warmer in ${nb}.`;
  const snowy = [A, B].some(c => kind(c.code) === "snow") ? " Snow somewhere: Spencer approves." : "";
  return order().map(card).join("") + `<p style="font-size:15px">${line}${snowy}</p>
    <p style="font-size:12px;opacity:.6">Updated ${new Date(W.t).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"})} · weather data by Open-Meteo.com</p>`;
}
function sheet() { SP.openSheet(SP.head("Weather", "Here and there") + `<div id="wx-body">${body()}</div>` + (window.SPENCER_SKY ? SPENCER_SKY.seg() : "")); if (window.SPENCER_SKY) SPENCER_SKY.wire(); load(Date.now() - ((W && W.t) || 0) > 5 * 6e4); }

window.SPENCER_WEATHER = {load, sheet, W: () => W, kind, icon};
})();
