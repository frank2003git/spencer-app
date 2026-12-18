/* ============================================================================================================
   health.js (v0.5.5, firmware 0.5.4 adds crash/start counts, Wi-Fi drops, memory, sensor and its clock) – Hedgehog health check: is each hedgehog online, charging, on good Wi-Fi, up to date,
   and has it restarted in a worrying way (crash, freeze, power dip)? Built only from the status every hedgehog
   already sends (every 5 min + on changes), so no firmware change is needed.
   The app keeps a short history on this phone (only while the app was open: the relay keeps just the latest status),
   for the battery line and the list of restarts.
   Settings → App → Health check, or the card in "Your hedgehog". If the partner's hedgehog needs attention,
   a toast says so once per problem per day.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
if (!SP || !NET) return;
const FW_BUILT_IN = "0.5.5";           // the newest firmware this app knows of; hog_admin.py also announces newer ones (app/fw)
let fwNews = "";
const vmax = (...v) => v.filter(Boolean).sort((a, b) => b.localeCompare(a, undefined, {numeric: true}))[0] || "";
const latest = () => vmax(FW_BUILT_IN, fwNews, ...Object.values(H).map(r => r && r.last && r.last.v));   // a hedgehog running newer counts too
const KEY = "spencer-health-v1", DAY = 864e5, BAD_RR = /CRASH|watchdog|BROWN/i, CALM_RR = /update|deep sleep/i;   // updates and sleep wake-ups are normal starts
let H = {}; try { H = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { H = {}; }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} };
const rec = hog => H[hog] = H[hog] || {seen: [], boots: [], rx: 0, last: null, warned: {}};
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const when = t => new Date(t).toLocaleString([], {weekday: "short", hour: "2-digit", minute: "2-digit"});
const owner = hog => { const n = hog === NET.myHog ? "Your hedgehog" : NET.partner ? `${NET.name(NET.partner)}'s hedgehog` : "The other hedgehog"; return n[0].toUpperCase() + n.slice(1); };

/* ---------- collecting ---------- */
function onStatus(hog, e) {
  if (!hog || !e) return;
  const r = rec(hog), now = Date.now();
  r.rx = now;
  if (e.on === 0 && e.v === undefined) { r.offAt = now; store(); return; }          // the relay's "gone" message: no details
  const p = r.last;
  if (e.up != null) {                                                                // a restart: the awake time went down
    const boot = now - e.up * 1000;
    if (!p || p.up == null || e.up < p.up || boot - (p.boot || 0) > 10 * 6e4) {   // (a kept status can be 5 min old, so 10 min slack)
      if (!r.boots.some(b => Math.abs(b.t - boot) < 10 * 6e4)) { r.boots.push({t: boot, rr: e.rr || "?", v: e.v || ""}); r.boots = r.boots.filter(b => now - b.t < 14 * DAY).slice(-30); }
    }
    e = Object.assign({}, e, {boot});
  }
  r.last = Object.assign({}, e, {t: now}); r.offAt = e.on ? 0 : now;
  const s = r.seen, q = s[s.length - 1];
  if (!q || now - q.t > 4 * 6e4) s.push({t: now, p: e.dock && e.gp ? e.gp : e.pct, d: e.dock ? 1 : 0, c: e.chg ? 1 : 0, w: e.rssi});
  r.seen = s.filter(x => now - x.t < 3 * DAY).slice(-900);
  store();
  if (hog === NET.partnerHog) warnPartner(hog);
  const open = $("#hl-body"); if (open) open.innerHTML = body();
}
NET.on("hogStatus", ({hog, e}) => onStatus(hog, e));
NET.sub(/^app\/fw$/, msg => { try { const m = JSON.parse(msg.toString()); if (m && m.v) { fwNews = String(m.v); const o = $("#hl-body"); if (o) o.innerHTML = body(); } } catch (e) {} });

/* ---------- the checks: [level 0 ok / 1 check / 2 needs attention, title, detail] ---------- */
function checks(hog) {
  const r = H[hog], e = r && r.last, out = [];
  if (!r || !e) return [[1, "No report yet", "It reports in when it is awake and online. Open the app while it sits on the mushroom."]];
  const now = Date.now(), quiet = now - r.rx;
  // online
  if (r.offAt) out.push(e.dock ? [2, "Offline", `It was on the mushroom, where it stays awake, but it went off the relay ${ago(r.offAt)}. Wi-Fi down, or the mushroom's power?`]
                              : [0, "Asleep", `Off the mushroom it naps after 10 minutes (${ago(r.offAt)}). A nose press or the mushroom wakes it.`]);
  else if (!NET.connected) out.push([1, "This phone is offline", "The rest is from its last report " + ago(e.t) + "."]);
  else if (e.ts && now - e.ts * 1000 > 12 * 6e4 && now - e.ts * 1000 < 30 * DAY) out.push([1, "Quiet", `Its last report is from ${ago(e.ts * 1000)} (normally every 5 minutes). It may have lost Wi-Fi.`]);
  else if (quiet > 12 * 6e4) out.push([1, "Quiet", `No report for ${Math.round(quiet / 6e4)} minutes (normally every 5). It may have lost Wi-Fi.`]);
  else out.push([0, "Online", `Last report ${ago(e.t)}.`]);
  // battery
  const pc = e.dock && e.gp ? e.gp : e.pct, v = e.bat ? ` (${(+e.bat).toFixed(2)} V)` : "";
  if (e.full && e.dock) out.push([0, "Battery full", "On the mushroom, topped up."]);   // 0.5.6: full only counts on the mushroom (just after lifting it still said full)
  else if (e.dock && e.chg) out.push([0, `Charging, ${pc} %`, "On the mushroom." + v]);
  else if (e.dock) {
    const s = r.seen.slice(-3), stuck = s.length >= 2 && s.every(x => x.d && !x.c);
    out.push(pc < 95 && stuck ? [1, `On the mushroom, not charging (${pc} %)`, "Check that it sits straight on the three gold pins." + v] : [0, `On the mushroom, ${pc} %`, v.trim()]);
  }
  else out.push(pc < 20 ? [2, `Battery low, ${pc} %`, "Put it on the mushroom soon." + v] : pc < 35 ? [1, `Battery ${pc} %`, "Time for the mushroom tonight." + v] : [0, `Battery ${pc} %`, "Off the mushroom." + v]);
  // Wi-Fi
  if (e.rssi != null && e.rssi < 0) { const w = e.rssi;
    out.push(w > -67 ? [0, "Wi-Fi strong", `${w} dBm`] : w > -80 ? [1, "Wi-Fi weak", `${w} dBm: boops may arrive late. Closer to the router helps.`] : [2, "Wi-Fi very weak", `${w} dBm: it may drop off. Move the mushroom closer to the router.`]); }
  // restarts
  const day = r.boots.filter(b => now - b.t < DAY && !CALM_RR.test(b.rr)), bad = day.filter(b => BAD_RR.test(b.rr));
  if (e.lc && now - e.lc * 1000 < DAY && !bad.length) bad.push({t: e.lc * 1000, rr: e.rr && BAD_RR.test(e.rr) ? e.rr : "CRASH"});   // 0.5.4: seen even while the app was closed
  if (bad.length) out.push([2, `Restarted after a ${/BROWN/i.test(bad[bad.length - 1].rr) ? "power dip" : /watchdog/i.test(bad[bad.length - 1].rr) ? "freeze" : "crash"}`, `${when(bad[bad.length - 1].t)} (${bad.length}× today). It recovered by itself; if it repeats, note what it was doing.`]);
  else if (day.length > 3) out.push([1, `${day.length} restarts today`, "More than usual. Switching it off and on counts too; updates and waking up don't."]);
  else if (e.wr > 5) out.push([1, `Wi-Fi dropped ${e.wr}× since its last start`, "It reconnects by itself, but boops can be late. A weak or busy Wi-Fi?"]);
  else out.push([0, "Running smoothly", e.up != null ? `Awake for ${e.up < 3600 ? Math.round(e.up / 60) + " min" : e.up < 86400 ? Math.round(e.up / 3600) + " h" : Math.round(e.up / 86400) + " days"}, last start: ${e.rr || "?"}.${e.cc ? ` ${e.cc} crash${e.cc > 1 ? "es" : ""} in total (${e.bc} starts).` : ""}` : ""]);
  if (e.im === 0) out.push([1, "Motion sensor not found", "Tricks and the motion games can't work until it's connected again."]);
  if (e.hp && e.hp < 40) out.push([1, "Low on memory", `${e.hp} KB free. A restart (master switch off and on) clears it.`]);
  // firmware
  const L = latest(); if (e.v) out.push(e.v.localeCompare(L, undefined, {numeric: true}) < 0 ? [1, `Firmware ${e.v}`, `${L} is ready: it can be updated over Wi-Fi from the laptop.`] : [0, `Firmware ${e.v}`, "Up to date."]);
  return out;
}
const level = hog => Math.max(...checks(hog).map(c => c[0]));
const VERDICT = [["All good", "#3f7d3a"], ["Check this", "#c98a12"], ["Needs attention", "#c8201a"]];

/* ---------- drawing ---------- */
function batteryLine(hog) {
  const s = ((H[hog] || {}).seen || []).filter(x => x.p != null && Date.now() - x.t < 2 * DAY);
  if (s.length < 3) return "";
  const t0 = Date.now() - 2 * DAY, X = t => ((t - t0) / (2 * DAY) * 300).toFixed(1), Y = p => (46 - p * 0.42).toFixed(1);
  let d = "", prev = 0;
  for (const x of s) { d += (x.t - prev > 90 * 6e4 ? "M" + X(x.t) + " " + Y(x.p) + "l0 0" : "L" + X(x.t) + " " + Y(x.p)); prev = x.t; }   // gaps = app was closed
  const dock = s.filter(x => x.d).map(x => `<rect x="${X(x.t)}" y="47" width="3" height="3" fill="#c8201a" opacity=".55"/>`).join("");
  return `<div style="margin:6px 0 2px;font-size:12px;opacity:.75">Battery, last 2 days (gaps: the app was closed · red marks: on the mushroom)</div>
    <svg viewBox="0 0 300 52" style="width:100%;height:56px;background:rgba(0,0,0,.04);border-radius:10px">
      <line x1="0" x2="300" y1="${Y(20)}" y2="${Y(20)}" stroke="#c8201a" stroke-dasharray="3 4" opacity=".35"/>
      <path d="${d}" fill="none" stroke="#3f7d3a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dock}</svg>`;
}
function boots(hog) {
  const b = ((H[hog] || {}).boots || []).filter(x => !/deep sleep/i.test(x.rr)).slice(-5).reverse();   // sleep wake-ups would crowd the list
  return b.length ? `<details style="margin-top:6px"><summary style="min-height:40px;display:flex;align-items:center;cursor:pointer;font-size:14px;opacity:.8">Recent starts (${b.length})</summary>
    ${b.map(x => `<div style="font-size:13px;padding:3px 0;${BAD_RR.test(x.rr) ? "color:#c8201a" : "opacity:.8"}">${when(x.t)} · ${SP.esc(x.rr)}${x.v ? " · " + SP.esc(x.v) : ""}</div>`).join("")}</details>` : "";
}
function card(hog) {
  const c = checks(hog), L = Math.max(...c.map(x => x[0])), [vt, vc] = VERDICT[L];
  return `<div class="hl-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:16px">${SP.esc(owner(hog))}</b>
      <span style="background:${vc};color:#fff;border-radius:99px;padding:3px 10px;font-size:13px;font-weight:700;white-space:nowrap">${vt}</span></div>
    ${c.map(([l, t, d]) => `<div class="hl-row"><i style="background:${VERDICT[l][1]}"></i><div><b>${SP.esc(t)}</b>${d ? `<small>${SP.esc(d)}</small>` : ""}</div></div>`).join("")}
    ${batteryLine(hog)}${boots(hog)}</div>`;
}
function body() {
  const hogs = [NET.myHog, NET.partnerHog].filter(Boolean);
  if (!hogs.length) return `<p>Link the app first (Settings → App → Hedgehog link).</p>`;
  return hogs.map(card).join("") + `<p style="font-size:12px;opacity:.6">Each hedgehog reports every 5 minutes. The history is kept on this phone, only while the app was open.</p>`;
}
function sheet() {
  SP.openSheet(SP.head("Health check", "How the hedgehogs are doing") + `<style>.hl-card{background:rgba(0,0,0,.045);border-radius:16px;padding:12px 14px;margin:8px 0 12px}
    .hl-row{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(0,0,0,.07)}.hl-row:first-of-type{border-top:0}
    .hl-row i{flex:none;width:10px;height:10px;border-radius:50%;margin-top:6px}.hl-row b{display:block;font-size:15px}.hl-row small{display:block;font-size:13px;opacity:.75;margin-top:1px}</style>
    <div id="hl-body">${body()}</div>`);
}

/* ---------- a toast when hers/his needs attention (once per problem per day) ---------- */
function warnPartner(hog) {
  const r = H[hog]; if (!r) return;
  const d = new Date().toDateString(), news = checks(hog).filter(([l, t]) => l === 2 && r.warned[t.replace(/[0-9]+/g, "")] !== d);
  if (!news.length) return;
  news.forEach(([, t]) => r.warned[t.replace(/[0-9]+/g, "")] = d); store();
  SP.toast(`${owner(hog)}: ${news.map(c => c[1].toLowerCase()).join(", ")}. Settings → Health check`);
}

/* ---------- entry points ---------- */
document.addEventListener("click", e => {
  if (e.target.closest("#hl-open")) { e.preventDefault(); sheet(); }
  if (e.target.closest("#vs-open") && window.SPENCER_VISIT) { e.preventDefault(); window.SPENCER_VISIT.sheet(); }
});
window.SPENCER_HEALTH = {checks, level, sheet, H, onStatus, latest};
})();
