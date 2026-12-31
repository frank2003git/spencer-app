/* ============================================================================================================
   mail.js – hand-written letters between the two of you.
   Write a letter on your phone; it lands in the other one's Letters inbox (new-letter dot, a toast, a notification,
   and their hedgehog glows). Stored on the relay as one retained message per writer: app/<me>/mail = {v, notes: [...]}
   (only readable with a relay login, never in the public files). You can edit or take back your own letters.
   ============================================================================================================ */
(() => {
const SP = window.SP, NET = window.NET, $ = s => document.querySelector(s);
const MAX_NOTES = 80, MAX_BODY = 3000;
const mail = {};            // who -> {notes: [...]}
let firstMail = true; setTimeout(() => firstMail = false, 8000);

function readList() { const S = SP.S; S.notesRead = S.notesRead || []; return S.notesRead; }
const fromPartner = () => ((mail[NET.partner] || {}).notes || []).slice().sort((a, b) => b.at - a.at);
const mine = () => ((mail[NET.me] || {}).notes || []).slice().sort((a, b) => b.at - a.at);
function unread() { const r = readList(); return fromPartner().filter(n => !r.includes(n.id)).length; }

NET.sub(/^app\/(kalina|frank)\/mail$/, (m, s, parts) => {
  let d = null; try { d = JSON.parse(m.toString()); } catch (e) { return; }
  if (!d || !Array.isArray(d.notes)) return;
  const who = parts[1], before = new Set(((mail[who] || {}).notes || []).map(n => n.id));
  mail[who] = d;
  if (who === NET.partner) {
    const fresh = d.notes.filter(n => !before.has(n.id) && !readList().includes(n.id));
    if (fresh.length && !firstMail) { SP.toast(`A letter from ${NET.name(who)}!`); SP.blush(2500); SP.SND.level(); }
    SP.mailDot();
    if (SP.sheet.classList.contains("on") && $("#ml-inbox")) refreshInbox();
  }
});

function publishMine(notes) {
  if (!NET.connected || !NET.me) { SP.toast("Not connected right now: try again in a moment."); return false; }
  const d = {v: 1, notes: notes.slice(-MAX_NOTES)};
  mail[NET.me] = d;
  return NET.pub(`app/${NET.me}/mail`, d, {retain: true, qos: 1});
}
const town = w => w === "frank" ? "Enschede" : "Sofia";   // the postmark
const fmtDate = t => new Date(t).toLocaleDateString(undefined, {day: "numeric", month: "short"}) + ", " + new Date(t).toLocaleTimeString(undefined, {hour: "2-digit", minute: "2-digit"});

/* ---------- in the Letters sheet: the inbox goes on top ---------- */
function inboxHtml() {
  if (!NET.me) return "";
  return `<div id="ml-inbox">${inboxInner()}</div>`;
}
function inboxInner() {
  const r = readList(), list = fromPartner(), who = NET.name(NET.partner);
  let h = list.length ? `<h3>From ${SP.esc(who)}</h3>` : "";
  const nw = n => !r.includes(n.id); h += SP.post.pile(list.slice().sort((a, b) => nw(b) - nw(a) || b.at - a.at).map(n => SP.post.env({attr: `data-note="${SP.esc(n.id)}"`, id: n.id, title: SP.esc(n.title || "A letter"), sub: fmtDate(n.at) + (nw(n) ? " · new" : ""), nw: nw(n), at: n.at, from: town(NET.partner)})), Math.max(3, list.filter(nw).length), `older ones from ${SP.esc(who)}`);
  return h + (list.length ? `<h3>From ${SP.esc(SP.S.name)} the Messenger</h3>` : "");
}
function refreshInbox() { const box = $("#ml-inbox"); if (box) { box.innerHTML = inboxInner(); wireInbox(); } }
function wireInbox() {
  SP.sheet.querySelectorAll("[data-note]").forEach(b => b.onclick = () => openNote(b.dataset.note));
}
function openNote(id) {
  const n = fromPartner().find(x => x.id === id); if (!n) return;
  const r = readList(); if (!r.includes(id)) { r.push(id); SP.save(); }
  SP.openSheet(SP.head(SP.esc(n.title || "A letter")) + `<div class="paper" style="white-space:pre-wrap">${SP.esc(n.body)}<div class="sig">${SP.esc(NET.name(NET.partner))}</div></div>
    <p style="font-size:13px;color:var(--soft);margin-top:8px">${fmtDate(n.at)}${n.ed ? " · edited" : ""}</p>
    <div class="row" style="margin-top:10px"><button id="ml-back">All letters</button><button id="ml-reply" style="background:var(--red);color:#fff">Write back</button></div>`);
  $("#ml-back").onclick = () => SP.lettersSheet(); $("#ml-reply").onclick = () => compose(null, "Re: " + (n.title || "your letter"));
  SP.blush(); SP.setFace("happy", 1500); SP.mailDot();
}

/* ---------- below the level letters: write + your sent letters ---------- */
function render(box) {
  if (!NET.me) { box.innerHTML = `<p style="margin-top:16px;font-size:14px">Connect once (setup QR code) to write letters to each other.</p>`; return; }
  wireInbox();
  const list = mine(), who = NET.name(NET.partner);
  box.innerHTML = `<div id="ow-sent"></div>
    ${list.length ? `<h3 style="margin:16px 0 8px">Sent to ${SP.esc(who)}</h3>` + SP.post.pile(list.map(n => SP.post.env({attr: `data-mine="${SP.esc(n.id)}"`, id: n.id, title: SP.esc(n.title || "A letter"), sub: fmtDate(n.at) + (n.ed ? " · edited" : ""), at: n.at, from: town(NET.me)})), 2, "more you sent") : ""}`;
  if ($("#ml-new")) $("#ml-new").onclick = () => compose();
  if (window.SPENCER_WHEN && $("#ml-when")) { $("#ml-when").onclick = () => window.SPENCER_WHEN.write(); window.SPENCER_WHEN.sent($("#ow-sent")); }
  box.querySelectorAll("[data-mine]").forEach(b => b.onclick = () => compose(b.dataset.mine));
}
function compose(editId, title0) {
  const n = editId ? mine().find(x => x.id === editId) : null, who = NET.name(NET.partner);
  SP.openSheet(SP.head(n ? "Edit your letter" : `A letter to ${SP.esc(who)}`, n ? "" : `${SP.esc(SP.S.name)} delivers it to ${SP.esc(who)}'s Letters straight away.`) + `
    <label for="ml-title">Title</label><input id="ml-title" type="text" maxlength="60" value="${SP.esc(n ? n.title : title0 || "")}" placeholder="for example: Good morning">
    <label for="ml-body">Letter</label><textarea id="ml-body" maxlength="${MAX_BODY}" rows="9" class="hand">${SP.esc(n ? n.body : "")}</textarea>
    <p id="ml-count" style="font-size:13px;color:var(--soft);margin:4px 0 10px"></p>
    <div class="row"><button id="ml-send" style="background:var(--red);color:#fff;font-weight:600">${n ? "Save changes" : "Send"}</button>
    <button id="ml-cancel">Cancel</button>${n ? `<button id="ml-del">Take back</button>` : ""}</div>`);
  const body = $("#ml-body"), cnt = () => $("#ml-count").textContent = `${body.value.length} / ${MAX_BODY}`;
  body.oninput = cnt; cnt(); setTimeout(() => { const f = n ? body : $("#ml-title"); if (f) f.focus(); }, 250);
  try { const draft = !n && localStorage.getItem("aboop-draft"); if (draft && !body.value) { const d = JSON.parse(draft); body.value = d.body || ""; if (!$("#ml-title").value) $("#ml-title").value = d.title || ""; cnt(); } } catch (e) {}
  const keepDraft = () => { if (!n) try { localStorage.setItem("aboop-draft", JSON.stringify({title: $("#ml-title").value, body: body.value})); } catch (e) {} };
  body.addEventListener("input", keepDraft); $("#ml-title").addEventListener("input", keepDraft);
  $("#ml-cancel").onclick = () => SP.lettersSheet();
  $("#ml-send").onclick = () => {
    const title = $("#ml-title").value.trim().slice(0, 60), text = body.value.trim().slice(0, MAX_BODY);
    if (!text) return SP.toast("Write something first.");
    let notes = mine();
    if (n) notes = notes.map(x => x.id === n.id ? Object.assign({}, x, {title, body: text, ed: Date.now()}) : x);
    else notes.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), title, body: text});
    if (!publishMine(notes.sort((a, b) => a.at - b.at))) return;
    try { localStorage.removeItem("aboop-draft"); } catch (e) {}
    if (!n) {
      NET.cmd(NET.partnerHog, "alert letter");
      if (window.SPENCER_PUSH) window.SPENCER_PUSH.notify(NET.partner, "letter", `${NET.name(NET.me)} wrote you a letter`, title || "Open Spencer to read it.");
      SP.toast(`Sent! ${SP.S.name} is on his way to ${who}.`); SP.SND.level(); SP.blush();
    } else SP.toast("Letter updated.");
    SP.lettersSheet();
  };
  const del = $("#ml-del"); if (del) del.onclick = () => {
    if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = "Tap again to take it back"; return; }
    if (publishMine(mine().filter(x => x.id !== n.id).sort((a, b) => a.at - b.at))) { SP.toast("Letter taken back."); SP.lettersSheet(); }
  };
}

const topHtml = () => NET.me ? `<div class="row" style="margin:2px 0 16px"><button id="ml-new" style="background:var(--red);color:#fff;font-weight:600;flex:1.3">Write a letter</button><button id="ml-when" style="flex:1">One for later</button></div>` : "";
window.SPENCER_MAIL = {topHtml, render, inboxHtml, unread, compose, mail};
})();
