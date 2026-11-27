/* ===================== Spencer's school: Dutch for her, Bulgarian for him =====================
   Adaptive: a skill number (1-5) per language. Fast correct answers push it up more, mistakes pull it down,
   and the next question is picked near that level (word -> phrase, recognise -> build -> type). */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), EXT = SP.EXT, esc = SP.esc;
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-nl" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><path d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5V9.7H2V7.5A2.5 2.5 0 0 1 4.5 5z" fill="#ae1c28"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#21468b"/></symbol>
<symbol id="i-bg" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><rect x="2" y="9.7" width="20" height="4.6" fill="#00966e"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#d62612"/></symbol>
<symbol id="i-cap" viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z" fill="#2b2418"/><path d="M6 11v4c0 1.5 3 3 6 3s6-1.5 6-3v-4l-6 3z" fill="#3a2e1c"/><path d="M20 9.5v5" stroke="#f2b632" stroke-width="1.6"/><circle cx="20" cy="15" r="1.2" fill="#f2b632"/></symbol>`);
document.head.insertAdjacentHTML("beforeend", `<style>
.sch{position:absolute;inset:0 10px;display:flex;flex-direction:column;gap:12px;overflow:auto;padding-bottom:10px}
.sch-top{display:flex;align-items:center;gap:10px;font-weight:600}.sch-top .hearts{color:#e0475f;letter-spacing:2px}
.sch-prog{flex:1;height:12px;border-radius:9px;background:var(--line);overflow:hidden}.sch-prog i{display:block;height:100%;background:var(--moss);transition:width .4s}
.lv5{display:flex;gap:3px;align-items:flex-end}.lv5 b{width:7px;border-radius:3px;background:var(--line)}.lv5 b.on{background:var(--red)}
.sch-card{background:var(--panel);border-radius:22px;padding:16px;box-shadow:inset 0 0 0 2px var(--line)}
.sch-q{font-size:15px;color:var(--soft);margin:0 0 6px;display:flex;align-items:center;gap:8px}.sch-q svg{width:30px;height:30px}
.sch-big{font-size:30px;font-weight:600;line-height:1.15}.sch-tr{color:var(--soft);font-size:15px;margin-top:4px}
.sch-say{margin-left:auto;min-height:40px;padding:0 12px;font-size:14px}
.sch-opts{display:grid;gap:8px}.sch-opts button{min-height:54px;text-align:left;padding:8px 14px;font-size:19px;border:2px solid var(--line);background:var(--panel)}
.sch-opts button small{display:block;color:var(--soft);font-size:13px}
.ok{border-color:#5f7a2c!important;background:#e3efcf!important;color:#2b2418!important}.bad{border-color:#d23a2c!important;background:#f8d9d4!important;color:#2b2418!important}
.tiles{display:flex;flex-wrap:wrap;gap:8px;min-height:54px;align-content:flex-start}.tiles button{min-height:46px;font-size:19px;border:2px solid var(--line);background:var(--panel);padding:0 12px}
.slot{border-bottom:2px dashed var(--line);padding-bottom:8px;min-height:62px}
.sch-fb{border-radius:18px;padding:12px 14px;display:flex;gap:10px;align-items:center;color:#2b2418}.sch-fb svg{width:42px;height:42px;flex:none}
.sch-fb.ok{background:#e3efcf}.sch-fb.bad{background:#f8d9d4}.sch-go{background:var(--red)!important;color:#fff!important;font-weight:600;width:100%}
.chip{display:inline-block;background:#f2b632;color:#2b2418;border-radius:99px;padding:2px 10px;font-size:13px;margin-left:6px}
.sch-tip{font-size:14px;color:var(--soft)}
</style>`);

/* [difficulty 1-5, English, the language, (Bulgarian: Latin letters)] */
const NL = [
  [1, "hello", "hallo"], [1, "yes", "ja"], [1, "no", "nee"], [1, "thank you", "dank je"], [1, "bye", "doei"], [1, "coffee", "koffie"],
  [1, "cat", "kat"], [1, "dog", "hond"], [1, "apple", "appel"], [1, "one", "één"], [1, "two", "twee"], [1, "three", "drie"],
  [2, "good morning", "goedemorgen"], [2, "good night (sleep well)", "welterusten"], [2, "please", "alsjeblieft"], [2, "hedgehog", "egel"], [2, "mushroom", "paddenstoel"],
  [2, "horse", "paard"], [2, "bread", "brood"], [2, "cheese", "kaas"], [2, "beer", "bier"], [2, "wine", "wijn"], [2, "four", "vier"], [2, "five", "vijf"],
  [2, "six", "zes"], [2, "seven", "zeven"], [2, "red", "rood"], [2, "green", "groen"], [2, "blue", "blauw"], [2, "yellow", "geel"], [2, "white", "wit"],
  [2, "black", "zwart"], [2, "sun", "zon"], [2, "moon", "maan"], [2, "heart", "hart"], [2, "friend", "vriend"], [2, "kiss", "kus"], [2, "cheers!", "proost!"],
  [3, "goodbye", "tot ziens"], [3, "thank you very much", "dank je wel"], [3, "how are you?", "hoe gaat het?"], [3, "good, thank you", "goed, dank je"],
  [3, "eight", "acht"], [3, "nine", "negen"], [3, "ten", "tien"], [3, "today", "vandaag"], [3, "tomorrow", "morgen"], [3, "yesterday", "gisteren"],
  [3, "star", "ster"], [3, "night", "nacht"], [3, "hug", "knuffel"], [3, "tasty", "lekker"], [3, "beautiful", "mooi"], [3, "cosy", "gezellig"],
  [3, "fly agaric", "vliegenzwam"], [3, "see you soon", "tot snel"], [3, "sleep well", "slaap lekker"], [3, "happy birthday", "fijne verjaardag"],
  [4, "I love you", "ik hou van jou"], [4, "I miss you", "ik mis je"], [4, "what's your name?", "hoe heet je?"], [4, "my name is Spencer", "ik heet Spencer"],
  [4, "where is the station?", "waar is het station?"], [4, "I don't understand", "ik begrijp het niet"], [4, "how much is it?", "hoeveel kost het?"],
  [4, "I want coffee", "ik wil koffie"], [4, "I am hungry", "ik heb honger"], [4, "I am tired", "ik ben moe"],
  [5, "the hedgehog is sleeping", "de egel slaapt"], [5, "you are beautiful", "je bent mooi"], [5, "I come from Bulgaria", "ik kom uit Bulgarije"],
  [5, "do you speak English?", "spreek je Engels?"], [5, "the horse eats an apple", "het paard eet een appel"], [5, "I love hedgehogs", "ik hou van egels"],
  [5, "sleep well and sweet dreams", "slaap lekker en droom zoet"],
];
const BG = [
  [1, "hello", "здравей", "zdravey"], [1, "yes", "да", "da"], [1, "no", "не", "ne"], [1, "thank you", "благодаря", "blagodarya"], [1, "bye", "чао", "chao"],
  [1, "coffee", "кафе", "kafe"], [1, "cat", "котка", "kotka"], [1, "dog", "куче", "kuche"], [1, "one", "едно", "edno"], [1, "two", "две", "dve"], [1, "three", "три", "tri"],
  [2, "good morning", "добро утро", "dobro utro"], [2, "good night", "лека нощ", "leka nosht"], [2, "please", "моля", "molya"], [2, "hedgehog", "таралеж", "taralezh"],
  [2, "mushroom", "гъба", "gaba"], [2, "horse", "кон", "kon"], [2, "bread", "хляб", "hlyab"], [2, "white cheese", "сирене", "sirene"], [2, "beer", "бира", "bira"],
  [2, "wine", "вино", "vino"], [2, "water", "вода", "voda"], [2, "apple", "ябълка", "yabalka"], [2, "four", "четири", "chetiri"], [2, "five", "пет", "pet"],
  [2, "six", "шест", "shest"], [2, "seven", "седем", "sedem"], [2, "red", "червен", "cherven"], [2, "green", "зелен", "zelen"], [2, "blue", "син", "sin"],
  [2, "yellow", "жълт", "zhalt"], [2, "white", "бял", "byal"], [2, "black", "черен", "cheren"], [2, "sun", "слънце", "slantse"], [2, "moon", "луна", "luna"],
  [2, "heart", "сърце", "sartse"], [2, "friend", "приятел", "priyatel"], [2, "kiss", "целувка", "tseluvka"], [2, "cheers!", "наздраве!", "nazdrave!"],
  [3, "goodbye", "довиждане", "dovizhdane"], [3, "thank you very much", "много благодаря", "mnogo blagodarya"], [3, "how are you?", "как си?", "kak si?"],
  [3, "I'm fine", "добре съм", "dobre sam"], [3, "eight", "осем", "osem"], [3, "nine", "девет", "devet"], [3, "ten", "десет", "deset"], [3, "today", "днес", "dnes"],
  [3, "tomorrow", "утре", "utre"], [3, "yesterday", "вчера", "vchera"], [3, "star", "звезда", "zvezda"], [3, "night", "нощ", "nosht"], [3, "hug", "прегръдка", "pregradka"],
  [3, "tasty", "вкусно", "vkusno"], [3, "beautiful (said to a woman)", "красива", "krasiva"], [3, "fly agaric", "мухоморка", "muhomorka"],
  [3, "see you soon", "до скоро", "do skoro"], [3, "sweet dreams", "сладки сънища", "sladki sanishta"], [3, "good evening", "добър вечер", "dobar vecher"],
  [4, "I love you", "обичам те", "obicham te"], [4, "I miss you", "липсваш ми", "lipsvash mi"], [4, "what's your name?", "как се казваш?", "kak se kazvash?"],
  [4, "my name is Spencer", "казвам се Спенсър", "kazvam se Spensar"], [4, "I don't understand", "не разбирам", "ne razbiram"], [4, "how much is it?", "колко струва?", "kolko struva?"],
  [4, "I want coffee", "искам кафе", "iskam kafe"], [4, "happy birthday", "честит рожден ден", "chestit rozhden den"], [4, "where is the station?", "къде е гарата?", "kade e garata?"],
  [5, "the hedgehog is sleeping", "таралежът спи", "taralezhat spi"], [5, "you are beautiful", "ти си красива", "ti si krasiva"],
  [5, "I am from the Netherlands", "аз съм от Холандия", "az sam ot Holandiya"], [5, "do you speak English?", "говориш ли английски?", "govorish li angliyski?"],
  [5, "the horse eats an apple", "конят яде ябълка", "konyat yade yabalka"], [5, "I love hedgehogs", "обичам таралежи", "obicham taralezhi"], [5, "I miss you a lot", "много ми липсваш", "mnogo mi lipsvash"],
];
const LANGS = {
  nl: {name: "Dutch", items: NL, voice: "nl", letters: "abcdefghijklmnoprstuvwz", cheer: ["Goed zo!", "Top!", "Lekker bezig!", "Super!"],
    tips: ["'Gezellig' means cosy, friendly and fun at once. There is no exact English word for it.", "'Lekker' is for everything good: food, weather, even sleep: 'slaap lekker'.", "The Dutch 'g' is a raspy sound at the back of the throat, like clearing it gently.", "'ij' sounds a bit like the 'ay' in 'day': wijn, vijf, ijs.", "'Alsjeblieft' means please, and also 'here you go' when you hand something over."]},
  bg: {name: "Bulgarian", items: BG, voice: "bg", letters: "абвгдежзийклмнопрстуфхцчшщъюя", cheer: ["Браво!", "Супер!", "Много добре!", "Точно така!"],
    tips: ["In Bulgaria a nod can mean 'no' and shaking your head can mean 'yes'. Watch carefully!", "The Cyrillic alphabet was developed in the First Bulgarian Empire, more than 1000 years ago.", "'ъ' sounds like the 'u' in 'but'. That's why гъба is written 'gaba'.", "On 1 March Bulgarians give each other martenitsi, red and white threads for health and spring.", "'Моля' means please, and also 'you're welcome'."]},
};

const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zЀ-ӿ0-9 ]/g, "").replace(/\s+/g, " ").trim();
function lev(a, b) { const d = Array.from({length: a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hasVoice = l => { try { return speechSynthesis.getVoices().some(v => v.lang.toLowerCase().startsWith(l)); } catch (e) { return false; } };
try { speechSynthesis.getVoices(); } catch (e) {}
function speak(text, l) { try { const u = new SpeechSynthesisUtterance(text); u.lang = l === "bg" ? "bg-BG" : "nl-NL"; const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith(l)); if (v) u.voice = v; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }

function prog(code) { const S = SP.S; S.lang = S.lang || {}; return S.lang[code] = S.lang[code] || {skill: 1, st: {}, lessons: 0}; }
function lesson(code) {
  const LG = LANGS[code], P = prog(code), items = LG.items, QN = 12;
  let q = 0, hearts = 3, right = 0, recent = [], wrongs = 0;
  const body = $("#g-body");
  const lvBars = () => [1, 2, 3, 4, 5].map(i => `<b class="${P.skill >= i - 0.01 ? "on" : ""}" style="height:${6 + i * 3}px"></b>`).join("");
  const top = () => `<div class="sch-top"><span class="hearts">${"♥".repeat(hearts)}<span style="opacity:.25">${"♥".repeat(3 - hearts)}</span></span><div class="sch-prog"><i style="width:${q / QN * 100}%"></i></div><span class="lv5" title="difficulty">${lvBars()}</span><small>${P.skill.toFixed(1)}</small></div>`;
  const showTr = () => code === "bg" && P.skill < 3.6;
  const tr = it => it[3] && showTr() ? `<div class="sch-tr">${esc(it[3])}</div>` : "";
  function pick() {
    const sk = P.skill, all = items.map((it, i) => ({it, i}));
    let pool = all.filter(o => Math.abs(o.it[0] - sk) <= 0.9 && !recent.includes(o.i));
    if (pool.length < 4) pool = all.filter(o => o.it[0] <= Math.ceil(sk) + 1 && !recent.includes(o.i));
    const wt = o => { const s = P.st[o.i]; return 1 + (!s ? 1.5 : s[1] > s[0] ? 2.5 : 0) + (o.it[0] > sk ? 0.4 : 0); };
    let r = Math.random() * pool.reduce((a, o) => a + wt(o), 0);
    for (const o of pool) if ((r -= wt(o)) <= 0) return o; return pool[0];
  }
  function kind(it) {
    const sk = P.skill, k = ["see"]; if (sk >= 1.8) k.push("pick"); if (sk >= 2.7) k.push("build"); if (sk >= 3.7) k.push("type");
    return Math.random() < 0.55 ? k[k.length - 1] : k[Math.floor(Math.random() * k.length)];
  }
  const others = (o, n, col) => shuffle(items.map((x, i) => ({x, i})).filter(y => y.i !== o.i && y.x[col] !== o.it[col] && Math.abs(y.x[0] - o.it[0]) <= 1)).slice(0, n);
  function next() {
    if (q >= QN || hearts <= 0) return finish();
    const o = pick(), it = o.it, k = kind(it), t0 = performance.now(); recent.push(o.i); if (recent.length > 6) recent.shift();
    const say = hasVoice(LG.voice) ? `<button class="sch-say" id="say">Hear it</button>` : "";
    let html = top() + `<div class="sch-card">`;
    if (k === "see") html += `<p class="sch-q"><svg viewBox="0 0 24 24"><use href="#i-cap"/></svg>What does this mean?${say}</p><div class="sch-big" lang="${code}">${esc(it[2])}</div>${tr(it)}</div><div class="sch-opts">${shuffle([o, ...others(o, 3, 1)]).map(y => `<button data-ok="${y.i === o.i ? 1 : 0}">${esc((y.it || y.x)[1])}</button>`).join("")}</div>`;
    else if (k === "pick") html += `<p class="sch-q"><svg viewBox="0 0 24 24"><use href="#i-cap"/></svg>How do you say this in ${LG.name}?</p><div class="sch-big">${esc(it[1])}</div></div><div class="sch-opts">${shuffle([o, ...others(o, 3, 2)]).map(y => { const z = y.it || y.x; return `<button data-ok="${y.i === o.i ? 1 : 0}" lang="${code}">${esc(z[2])}${z[3] && showTr() ? `<small>${esc(z[3])}</small>` : ""}</button>`; }).join("")}</div>`;
    else if (k === "build") {
      const words = it[2].split(" "), pieces = words.length > 1 ? words.concat(others(o, 2, 2).map(y => y.x[2].split(" ")[0]).filter(wd => !words.includes(wd))) : it[2].replace(/[?!,.]/g, "").split("").concat(shuffle(LG.letters.split("")).slice(0, 2));
      html += `<p class="sch-q"><svg viewBox="0 0 24 24"><use href="#i-cap"/></svg>Build it in ${LG.name}</p><div class="sch-big">${esc(it[1])}</div></div><div class="slot tiles" id="slot" lang="${code}"></div><div class="tiles" id="pool" lang="${code}">${shuffle(pieces.map((p, i) => ({p, i}))).map(x => `<button data-p="${esc(x.p)}">${esc(x.p)}</button>`).join("")}</div><button class="sch-go" id="check">Check</button>`;
    } else html += `<p class="sch-q"><svg viewBox="0 0 24 24"><use href="#i-cap"/></svg>Type it in ${LG.name}</p><div class="sch-big">${esc(it[1])}</div>${code === "bg" ? `<div class="sch-tr">Cyrillic or Latin letters are both fine</div>` : ""}</div><input type="text" id="ans" lang="${code}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="your answer"><button class="sch-go" id="check">Check</button>`;
    body.innerHTML = `<div class="sch">${html}<div id="fb"></div></div>`;
    const sb = $("#say"); if (sb) sb.onclick = () => speak(it[2], LG.voice);
    const done = (ok, shown) => answer(o, it, k, ok, (performance.now() - t0) / 1000, shown);
    if (k === "see" || k === "pick") body.querySelectorAll(".sch-opts button").forEach(b => b.onclick = () => {
      body.querySelectorAll(".sch-opts button").forEach(x => { x.disabled = true; if (x.dataset.ok === "1") x.classList.add("ok"); });
      if (b.dataset.ok !== "1") b.classList.add("bad"); done(b.dataset.ok === "1");
    });
    else if (k === "build") {
      const slot = $("#slot"), pool = $("#pool"), sep = it[2].includes(" ") ? " " : "";
      const mv = b => { (b.parentNode === pool ? slot : pool).appendChild(b); SP.tone(700, 900, .04, "sine", .08); };
      body.querySelectorAll("#pool button").forEach(b => b.onclick = () => mv(b));
      $("#check").onclick = () => { const got = [...slot.children].map(b => b.dataset.p).join(sep), want = sep ? it[2] : it[2].replace(/[?!,.]/g, ""); done(norm(got) === norm(want)); };
    } else {
      const inp = $("#ans"); inp.focus();
      const go = () => {
        const a = norm(inp.value); if (!a) return;
        const targets = [norm(it[2])].concat(it[3] ? [norm(it[3])] : []);
        const exact = targets.includes(a), close = !exact && targets.some(x => x.length > 4 && lev(a, x) <= 1);
        done(exact || close, close ? "Almost perfect! It's spelled: " : "");
      };
      $("#check").onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
    }
  }
  function answer(o, it, k, ok, secs, note) {
    const fastAt = {see: 3.5, pick: 4.5, build: 9, type: 11}[k], fast = ok && secs < fastAt;
    const st = P.st[o.i] = P.st[o.i] || [0, 0]; st[ok ? 0 : 1]++;
    if (ok) { right++; P.skill += (fast ? 0.32 : 0.14) * (it[0] >= P.skill - 0.4 ? 1 : 0.5); SP.SND.pop(); if (LG.voice && hasVoice(LG.voice) && SP.S.sound) speak(it[2], LG.voice); }
    else { hearts--; wrongs++; P.skill -= 0.3; SP.SND.no(); }
    P.skill = Math.max(1, Math.min(5.4, P.skill)); q++; SP.save();
    body.querySelectorAll("#check,#ans,#pool button,#slot button").forEach(x => x.disabled = true);
    const cheer = LG.cheer[Math.floor(Math.random() * LG.cheer.length)];
    const tip = q % 4 === 0 ? `<p class="sch-tip">${esc(LG.tips[Math.floor(Math.random() * LG.tips.length)])}</p>` : "";
    $("#fb").innerHTML = `<div class="sch-fb ${ok ? "ok" : "bad"}"><svg viewBox="0 0 24 24"><use href="#i-hog"/></svg><div>${ok ? `<b lang="${code}">${esc(cheer)}</b>${fast ? `<span class="chip">speed bonus: harder next</span>` : ""}${note ? `<br>${esc(note)}<b lang="${code}">${esc(it[2])}</b>` : ""}` : `<b>Correct answer:</b><br><span lang="${code}">${esc(it[2])}</span>${it[3] ? ` <small>(${esc(it[3])})</small>` : ""} = ${esc(it[1])}`}</div></div>${tip}<button class="sch-go" id="cont" style="margin-top:10px">Continue</button>`;
    $("#cont").onclick = next; $("#cont").scrollIntoView({block: "nearest"});
  }
  function finish() {
    P.lessons++; SP.save();
    const perfect = wrongs === 0 && q >= QN;
    SP.G.score = right + (perfect ? 3 : 0);
    if (perfect) SP.toast("A perfect lesson! +6 bonus acorns");
    SP.endGame();
  }
  next();
}
for (const code of ["nl", "bg"]) {
  const LG = LANGS[code];
  EXT[code] = {title: `Learn ${LG.name}`, html: `<div id="sch-intro"></div>`,
    intro: () => `${code === "nl" ? `Dutch, the language of ${(window.SPENCER_PACK || {}).him || "the Netherlands"}${(window.SPENCER_PACK || {}).him ? " and Enschede" : ""}.` : `Bulgarian, the language of ${(window.SPENCER_PACK || {}).her || "Bulgaria"}${(window.SPENCER_PACK || {}).her ? " and Sofia" : ""}.`} Lessons of 12 questions and 3 hearts. Answer fast and the next questions get harder; make a mistake and they get easier. Your level now: ${prog(code).skill.toFixed(1)} of 5.`,
    start: () => lesson(code), reward: s => s * 2, summary: () => `${LG.name} level ${prog(code).skill.toFixed(1)} of 5.`};
}
SP.section({title: "School", note: () => "Learn a little of each other's language.", items: () => [
  {id: "nl", name: "Learn Dutch", icon: "i-nl", sub: () => "level " + prog("nl").skill.toFixed(1)},
  {id: "bg", name: "Learn Bulgarian", icon: "i-bg", sub: () => "level " + prog("bg").skill.toFixed(1)},
]});
})();
