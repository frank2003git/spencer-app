/* ===================== Spencer's school v2 (v0.5.2): a Duolingo-style course, Dutch for her, Bulgarian for him =====================
   Owner: "build up knowledge in small steps – not learn 'apple' and 'shoe' and then have to translate 'Ik ga een kip kopen'".
   A path of units and lessons. Every lesson brings 2–7 new words (introduced one by one with a picture), then only practises
   what is already known: pick the meaning, pick the word, match pairs, fill the gap, build the sentence from tiles, and the
   other way round. Sentences only contain words taught in that lesson or before (checked by the tests). Mistakes come back
   at the end of the lesson; every word has a strength that grows when right and drops when wrong, and Practice picks the
   weakest and oldest ones. Bulgarian starts with the alphabet. Pronunciation practice comes later; "Hear it" uses the
   phone's own voice when it has one. */
(() => {
const SP = window.SP, $ = s => document.querySelector(s), EXT = SP.EXT, esc = SP.esc;
document.querySelector('svg[aria-hidden="true"]').insertAdjacentHTML("beforeend", `
<symbol id="i-nl" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><path d="M4.5 5h15A2.5 2.5 0 0 1 22 7.5V9.7H2V7.5A2.5 2.5 0 0 1 4.5 5z" fill="#ae1c28"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#21468b"/></symbol>
<symbol id="i-bg" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#fff" stroke="#0002"/><rect x="2" y="9.7" width="20" height="4.6" fill="#00966e"/><path d="M2 14.3h20v2.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5z" fill="#d62612"/></symbol>
<symbol id="i-cap" viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z" fill="#2b2418"/><path d="M6 11v4c0 1.5 3 3 6 3s6-1.5 6-3v-4l-6 3z" fill="#3a2e1c"/><path d="M20 9.5v5" stroke="#f2b632" stroke-width="1.6"/><circle cx="20" cy="15" r="1.2" fill="#f2b632"/></symbol>`);
document.head.insertAdjacentHTML("beforeend", `<style>
.crs{position:absolute;inset:0 10px;overflow:auto;padding-bottom:24px}
.crs-head{position:sticky;top:0;z-index:2;display:flex;gap:8px;align-items:center;padding:6px 2px 10px;background:var(--bg)}
.crs-head .pill{background:var(--btn);border-radius:99px;padding:6px 12px;font-weight:600;font-size:14px}.crs-head svg{width:28px;height:28px}
.crs-head button{margin-left:auto;min-height:40px;border-radius:20px;font-weight:600;font-size:14px}
.unit{border-radius:20px;padding:12px 14px;color:#fff;margin:8px 0 6px;display:flex;align-items:center;gap:10px}.unit b{font-size:18px;display:block}.unit small{opacity:.9}
.unit button{margin-left:auto;background:#ffffff33;color:#fff;min-height:36px;border-radius:18px;font-size:13px;padding:0 12px}
.path{display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px 0 6px}
.node{position:relative;width:70px;height:62px;border-radius:50%;padding:0;min-height:0;font-size:24px;font-weight:700;color:#fff;box-shadow:0 6px 0 #0003}
.node.lock{background:var(--line)!important;color:var(--soft);box-shadow:0 6px 0 #0001}.node.done{background:#e8b830!important}
.node.cur{animation:crsPulse 1.4s ease-in-out infinite}@keyframes crsPulse{50%{transform:scale(1.07)}}
.node .st{position:absolute;bottom:-14px;left:50%;transform:translateX(-50%);font-size:12px;color:#e8b830;white-space:nowrap}
.node .go{position:absolute;top:50%;left:calc(100% + 10px);transform:translateY(-50%);background:var(--panel);color:var(--ink);font-size:12px;border-radius:10px;padding:3px 8px;box-shadow:0 2px 6px #0002;white-space:nowrap}
.crs-tipcard{background:var(--panel);border-radius:18px;padding:14px;box-shadow:inset 0 0 0 2px var(--line);margin:6px 0}
.ls{position:absolute;inset:0 10px;display:flex;flex-direction:column;gap:12px;overflow:auto;padding-bottom:12px}
.ls-top{display:flex;align-items:center;gap:10px}.ls-top button{min-height:38px;width:38px;padding:0;border-radius:50%}
.ls-bar{flex:1;height:14px;border-radius:9px;background:var(--line);overflow:hidden}.ls-bar i{display:block;height:100%;background:#5fbf4a;border-radius:9px;transition:width .35s}
.ls-q{font-size:15px;color:var(--soft);margin:0}.ls-card{background:var(--panel);border-radius:22px;padding:16px;box-shadow:inset 0 0 0 2px var(--line);text-align:center}
.ls-pic{font-size:54px;line-height:1.1}.ls-big{font-size:34px;font-weight:600;line-height:1.15}.ls-big.letter{font-size:72px}.ls-tr{color:var(--soft);font-size:15px;margin-top:2px}.ls-en{font-size:18px;margin-top:6px}
.ls-say{min-height:38px;padding:0 12px;font-size:14px;margin-top:8px}
.ls-opts{display:grid;gap:8px}.ls-opts button{min-height:54px;text-align:left;padding:8px 14px;font-size:19px;border:2px solid var(--line);background:var(--panel);border-radius:16px}
.ls-opts.two{grid-template-columns:1fr 1fr}.ls-opts button small{display:block;color:var(--soft);font-size:13px}
.ls-match{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ls-match button{min-height:52px;font-size:17px;border:2px solid var(--line);background:var(--panel);border-radius:14px;padding:4px 8px}
.ls-match button.sel{border-color:#3d82dc;background:#e3eefc;color:#2b2418}.ls-match button.gone{visibility:hidden}
.ok{border-color:#5f7a2c!important;background:#e3efcf!important;color:#2b2418!important}.bad{border-color:#d23a2c!important;background:#f8d9d4!important;color:#2b2418!important}
.tiles{display:flex;flex-wrap:wrap;gap:8px;min-height:54px;align-content:flex-start;justify-content:center}.tiles button{min-height:46px;font-size:18px;border:2px solid var(--line);background:var(--panel);padding:0 12px;border-radius:12px;box-shadow:0 3px 0 var(--line)}
.slot{border-bottom:2px dashed var(--line);padding-bottom:8px;min-height:62px}
.ls-gap{font-size:24px;font-weight:600}.ls-gap span{display:inline-block;min-width:70px;border-bottom:3px solid var(--red);margin:0 4px}
.ls-fb{border-radius:18px;padding:12px 14px;color:#2b2418}.ls-fb.ok{background:#e3efcf}.ls-fb.bad{background:#f8d9d4;color:#2b2418}.ls-fb b{display:block}
.ls-go{background:var(--red)!important;color:#fff!important;font-weight:600;width:100%;min-height:52px;border-radius:16px}
.ls-go:disabled{opacity:.4}.ls-done{text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;flex:1}
.ls-done .big{font-size:64px}.ls-stats{display:flex;gap:10px}.ls-stats div{background:var(--panel);border-radius:14px;padding:10px 14px;box-shadow:inset 0 0 0 2px var(--line)}.ls-stats b{display:block;font-size:22px}
</style>`);
/* ---------- the courses. Items: [text, English, picture, Latin letters (Bulgarian)]. A lesson lists its new items (by
   text) and its sentences: [the words in order (each one an item already taught), English, how it's written]. The tests
   check that every sentence only uses words taught in that lesson or before it. ---------- */
const NL_COURSE = [
  {title: "Hello!", col: "#e0475f", tip: "Dutch greetings are short and friendly. 'Doei' is a casual bye; 'dank je' is thank you, 'alsjeblieft' is please (and also 'here you go').",
    lessons: [
      {n: [["hallo", "hello", "👋"], ["doei", "bye", "👋"], ["ja", "yes", "👍"], ["nee", "no", "👎"]], s: []},
      {n: [["dank je", "thank you", "🙏"], ["alsjeblieft", "please", "🙂"]], s: [[["ja", "dank je"], "yes, thank you", "Ja, dank je."], [["nee", "dank je"], "no, thank you", "Nee, dank je."]]},
      {n: [["goedemorgen", "good morning", "☀️"], ["welterusten", "good night", "🌙"]], s: [[["hallo"], "hello", "Hallo!"], [["welterusten"], "good night", "Welterusten!"]]},
    ]},
  {title: "Me and you", col: "#f2913d", tip: "ik = I, je = you. 'To be': ik ben (I am), je bent (you are). 'niet' (not) comes after the verb: ik ben niet moe.",
    lessons: [
      {n: [["ik", "I", "🙋"], ["je", "you", "👉"], ["ben", "am", ""], ["bent", "are", ""]], s: []},
      {n: [["moe", "tired", "😴"], ["blij", "happy", "😊"], ["goed", "good", "👍"]], s: [[["ik", "ben", "moe"], "I am tired", "Ik ben moe."], [["je", "bent", "blij"], "you are happy", "Je bent blij."], [["ik", "ben", "blij"], "I am happy", "Ik ben blij."]]},
      {n: [["en", "and", "➕"], ["niet", "not", "🚫"]], s: [[["ik", "ben", "niet", "moe"], "I am not tired", "Ik ben niet moe."], [["je", "bent", "niet", "blij"], "you are not happy", "Je bent niet blij."], [["ik", "ben", "moe", "en", "blij"], "I am tired and happy", "Ik ben moe en blij."]]},
      {n: [["hoe gaat het?", "how are you?", "💬"]], s: [[["hoe gaat het?"], "how are you?", "Hoe gaat het?"], [["goed", "dank je"], "good, thank you", "Goed, dank je."]]},
    ]},
  {title: "Animals", col: "#5f9a2c", tip: "Dutch has two words for 'the': de and het. Most words take de (de kat); some take het (het paard). 'een' = a / an.",
    lessons: [
      {n: [["egel", "hedgehog", "🦔"], ["kat", "cat", "🐱"], ["hond", "dog", "🐶"], ["een", "a", "1️⃣"]], s: [[["een", "egel"], "a hedgehog", "Een egel."], [["een", "kat", "en", "een", "hond"], "a cat and a dog", "Een kat en een hond."]]},
      {n: [["de", "the", ""], ["het", "the / it", ""], ["paard", "horse", "🐴"], ["kip", "chicken", "🐔"], ["is", "is", ""]], s: [[["de", "kat", "is", "blij"], "the cat is happy", "De kat is blij."], [["het", "paard", "is", "moe"], "the horse is tired", "Het paard is moe."], [["de", "kip", "is", "niet", "blij"], "the chicken is not happy", "De kip is niet blij."]]},
      {n: [["klein", "small", "🤏"], ["groot", "big", "🐘"]], s: [[["de", "egel", "is", "klein"], "the hedgehog is small", "De egel is klein."], [["het", "paard", "is", "groot"], "the horse is big", "Het paard is groot."], [["de", "hond", "is", "niet", "klein"], "the dog is not small", "De hond is niet klein."]]},
      {n: [["egels", "hedgehogs", "🦔🦔"], ["katten", "cats", "🐱🐱"], ["zijn", "are (they)", ""]], s: [[["de", "katten", "zijn", "klein"], "the cats are small", "De katten zijn klein."], [["egels", "zijn", "blij"], "hedgehogs are happy", "Egels zijn blij."]]},
    ]},
  {title: "Food and drink", col: "#c9452f", tip: "ik eet = I eat, ik drink = I drink. With 'je' or 'the cat' the verb usually gets a -t: je drinkt, de kat drinkt (but eet already ends in t).",
    lessons: [
      {n: [["appel", "apple", "🍎"], ["brood", "bread", "🍞"], ["kaas", "cheese", "🧀"]], s: [[["een", "appel", "en", "kaas"], "an apple and cheese", "Een appel en kaas."]]},
      {n: [["eet", "eat / eats", "🍽️"], ["drink", "drink", "🥤"]], s: [[["ik", "eet", "een", "appel"], "I eat an apple", "Ik eet een appel."], [["de", "egel", "eet", "kaas"], "the hedgehog eats cheese", "De egel eet kaas."]]},
      {n: [["water", "water", "💧"], ["koffie", "coffee", "☕"], ["drinkt", "drinks", ""]], s: [[["ik", "drink", "koffie"], "I drink coffee", "Ik drink koffie."], [["je", "drinkt", "water"], "you drink water", "Je drinkt water."], [["de", "kat", "drinkt", "water"], "the cat drinks water", "De kat drinkt water."]]},
      {n: [["lekker", "tasty", "😋"], ["heel", "very", ""]], s: [[["de", "kaas", "is", "lekker"], "the cheese is tasty", "De kaas is lekker."], [["de", "koffie", "is", "heel", "lekker"], "the coffee is very tasty", "De koffie is heel lekker."], [["het", "brood", "is", "niet", "lekker"], "the bread is not tasty", "Het brood is niet lekker."]]},
    ]},
  {title: "Colours and numbers", col: "#3d82dc", tip: "After 'is' a colour stays as it is: de kip is wit. One apple, two appels: most plurals add -s or -en.",
    lessons: [
      {n: [["rood", "red", "🔴"], ["groen", "green", "🟢"], ["wit", "white", "⚪"], ["zwart", "black", "⚫"]], s: [[["de", "kip", "is", "wit"], "the chicken is white", "De kip is wit."], [["de", "appel", "is", "rood"], "the apple is red", "De appel is rood."], [["de", "kat", "is", "zwart"], "the cat is black", "De kat is zwart."]]},
      {n: [["één", "one", "1️⃣"], ["twee", "two", "2️⃣"], ["drie", "three", "3️⃣"], ["appels", "apples", "🍎🍎"]], s: [[["twee", "appels"], "two apples", "Twee appels."], [["drie", "egels"], "three hedgehogs", "Drie egels."], [["ik", "eet", "twee", "appels"], "I eat two apples", "Ik eet twee appels."]]},
      {n: [["blauw", "blue", "🔵"], ["geel", "yellow", "🟡"], ["vier", "four", "4️⃣"], ["vijf", "five", "5️⃣"]], s: [[["vijf", "katten"], "five cats", "Vijf katten."], [["de", "kaas", "is", "geel"], "the cheese is yellow", "De kaas is geel."], [["vier", "appels", "zijn", "groen"], "four apples are green", "Vier appels zijn groen."]]},
    ]},
  {title: "Going shopping", col: "#8a5ad0", tip: "'Ik ga een kip kopen' = I'm going to buy a chicken. The action word (kopen) goes to the very end of the sentence!",
    lessons: [
      {n: [["ga", "go", "🚶"], ["naar", "to", "➡️"], ["winkel", "shop", "🏪"]], s: [[["ik", "ga", "naar", "de", "winkel"], "I go to the shop", "Ik ga naar de winkel."]]},
      {n: [["kopen", "buy", "🛒"], ["wil", "want", "🙏"]], s: [[["ik", "ga", "een", "kip", "kopen"], "I am going to buy a chicken", "Ik ga een kip kopen."], [["ik", "wil", "een", "appel"], "I want an apple", "Ik wil een appel."], [["ik", "ga", "brood", "kopen"], "I am going to buy bread", "Ik ga brood kopen."]]},
      {n: [["vandaag", "today", "📅"], ["morgen", "tomorrow", "🌅"]], s: [[["morgen", "ga", "ik", "naar", "de", "winkel"], "tomorrow I go to the shop", "Morgen ga ik naar de winkel."], [["vandaag", "wil", "ik", "koffie"], "today I want coffee", "Vandaag wil ik koffie."]]},
    ]},
  {title: "Love and home", col: "#d63a6a", tip: "'Ik hou van jou' = I love you. 'jou' is the stressed form of 'je'. 'Ik mis je' = I miss you.",
    lessons: [
      {n: [["hou van", "love", "❤️"], ["jou", "you (stressed)", "💞"]], s: [[["ik", "hou van", "jou"], "I love you", "Ik hou van jou."], [["ik", "hou van", "egels"], "I love hedgehogs", "Ik hou van egels."], [["ik", "hou van", "koffie"], "I love coffee", "Ik hou van koffie."]]},
      {n: [["mis", "miss", "🥺"], ["kus", "kiss", "💋"], ["knuffel", "hug", "🤗"]], s: [[["ik", "mis", "je"], "I miss you", "Ik mis je."], [["een", "kus", "en", "een", "knuffel"], "a kiss and a hug", "Een kus en een knuffel."]]},
      {n: [["slaap lekker", "sleep well", "😴"], ["tot morgen", "see you tomorrow", "👋"]], s: [[["welterusten", "en", "slaap lekker"], "good night and sleep well", "Welterusten en slaap lekker."], [["tot morgen"], "see you tomorrow", "Tot morgen!"]]},
    ]},
  {title: "Questions", col: "#2f8a8f", tip: "In a question the verb comes first: je bent moe → ben je moe? With 'je' after it, the verb loses its -t: je eet → wat eet je?",
    lessons: [
      {n: [["wat", "what", "❓"], ["waar", "where", "📍"]], s: [[["waar", "is", "de", "winkel"], "where is the shop?", "Waar is de winkel?"], [["wat", "eet", "je"], "what do you eat?", "Wat eet je?"], [["waar", "is", "de", "egel"], "where is the hedgehog?", "Waar is de egel?"]]},
      {n: [["hoeveel", "how much", "💶"], ["kost", "costs", ""]], s: [[["ben", "je", "moe"], "are you tired?", "Ben je moe?"], [["hoeveel", "kost", "het"], "how much is it?", "Hoeveel kost het?"], [["hoeveel", "kost", "de", "kaas"], "how much is the cheese?", "Hoeveel kost de kaas?"]]},
    ]},
];
const BG_COURSE = [
  {title: "The alphabet", col: "#8a5ad0", letters: true, tip: "Bulgarian is written in Cyrillic. Some letters look and sound like ours, some look familiar but sound different (В = v, Н = n, Р = r, С = s, У = u, Х = h), and some are new.",
    lessons: [
      {n: [["А а", "a, as in 'car'", "", "a"], ["Е е", "e, as in 'bed'", "", "e"], ["О о", "o, as in 'hot'", "", "o"], ["К к", "k", "", "k"], ["М м", "m", "", "m"], ["Т т", "t", "", "t"], ["мама", "mum", "👩", "mama"]], s: []},
      {n: [["В в", "v, as in 'van'", "", "v"], ["Н н", "n", "", "n"], ["Р р", "r (rolled)", "", "r"], ["С с", "s", "", "s"], ["У у", "u, as in 'put'", "", "u"], ["Х х", "h, as in 'loch'", "", "h"], ["сок", "juice", "🧃", "sok"], ["нос", "nose", "👃", "nos"]], s: []},
      {n: [["Б б", "b", "", "b"], ["Г г", "g, as in 'go'", "", "g"], ["Д д", "d", "", "d"], ["З з", "z", "", "z"], ["И и", "i, as in 'see'", "", "i"], ["Л л", "l", "", "l"], ["П п", "p", "", "p"], ["бира", "beer", "🍺", "bira"], ["вода", "water", "💧", "voda"]], s: []},
      {n: [["Ж ж", "zh, as in 'measure'", "", "zh"], ["Й й", "y, as in 'boy'", "", "y"], ["Ф ф", "f", "", "f"], ["Ц ц", "ts, as in 'cats'", "", "ts"], ["Ч ч", "ch, as in 'chat'", "", "ch"], ["Ш ш", "sh", "", "sh"], ["Щ щ", "sht", "", "sht"], ["кафе", "coffee", "☕", "kafe"], ["чай", "tea", "🍵", "chay"]], s: []},
      {n: [["Ъ ъ", "ă, like the u in 'but'", "", "ă"], ["Ю ю", "yu, as in 'you'", "", "yu"], ["Я я", "ya, as in 'yard'", "", "ya"], ["Ь ь", "a soft sign (makes the letter before it soft)", "", "'"], ["ябълка", "apple", "🍎", "yabalka"], ["любов", "love", "❤️", "lyubov"]], s: []},
    ]},
  {title: "Hello!", col: "#e0475f", tip: "Здравей (zdravey) is a friendly hello; чао (chao) a casual bye. Watch out: in Bulgaria a nod can mean no and a head-shake yes!",
    lessons: [
      {n: [["здравей", "hello", "👋", "zdravey"], ["чао", "bye", "👋", "chao"], ["да", "yes", "👍", "da"], ["не", "no / not", "👎", "ne"]], s: []},
      {n: [["благодаря", "thank you", "🙏", "blagodarya"], ["моля", "please", "🙂", "molya"]], s: [[["да", "благодаря"], "yes, thank you", "Да, благодаря."], [["не", "благодаря"], "no, thank you", "Не, благодаря."]]},
      {n: [["добро утро", "good morning", "☀️", "dobro utro"], ["лека нощ", "good night", "🌙", "leka nosht"]], s: [[["здравей"], "hello", "Здравей!"], [["лека нощ"], "good night", "Лека нощ!"]]},
    ]},
  {title: "Me and you", col: "#f2913d", tip: "аз = I, ти = you. 'To be': аз съм (I am), ти си (you are). Describing words change for a woman: гладен (m) → гладна (f), красив → красива.",
    lessons: [
      {n: [["аз", "I", "🙋", "az"], ["ти", "you", "👉", "ti"], ["съм", "am", "", "sam"], ["си", "are", "", "si"]], s: []},
      {n: [["добре", "fine / well", "👍", "dobre"], ["гладен", "hungry (man)", "🤤", "gladen"], ["уморен", "tired (man)", "😴", "umoren"]], s: [[["аз", "съм", "гладен"], "I am hungry", "Аз съм гладен."], [["аз", "съм", "уморен"], "I am tired", "Аз съм уморен."], [["добре", "съм"], "I'm fine", "Добре съм."]]},
      {n: [["и", "and", "➕", "i"]], s: [[["аз", "не", "съм", "уморен"], "I am not tired", "Аз не съм уморен."], [["аз", "съм", "гладен", "и", "уморен"], "I am hungry and tired", "Аз съм гладен и уморен."]]},
      {n: [["как си?", "how are you?", "💬", "kak si?"], ["красива", "beautiful (woman)", "🌸", "krasiva"]], s: [[["как си?"], "how are you?", "Как си?"], [["ти", "си", "красива"], "you are beautiful", "Ти си красива."]]},
    ]},
  {title: "Animals", col: "#5f9a2c", tip: "Bulgarian has no separate word for 'the': it is glued to the end of the word! котка → котката (the cat), куче → кучето (the dog), таралеж → таралежът (the hedgehog). Small: малък (m), малка (f), малко (n).",
    lessons: [
      {n: [["таралеж", "hedgehog", "🦔", "taralezh"], ["котка", "cat", "🐱", "kotka"], ["куче", "dog", "🐶", "kuche"], ["кон", "horse", "🐴", "kon"]], s: [[["таралеж", "и", "котка"], "a hedgehog and a cat", "Таралеж и котка."], [["куче", "и", "кон"], "a dog and a horse", "Куче и кон."]]},
      {n: [["е", "is", "", "e"], ["котката", "the cat", "🐱", "kotkata"], ["таралежът", "the hedgehog", "🦔", "taralezhat"], ["малък", "small (m)", "🤏", "malak"], ["малка", "small (f)", "🤏", "malka"]], s: [[["котката", "е", "малка"], "the cat is small", "Котката е малка."], [["таралежът", "е", "малък"], "the hedgehog is small", "Таралежът е малък."]]},
      {n: [["кучето", "the dog", "🐶", "kucheto"], ["голямо", "big (n)", "🐘", "golyamo"], ["конят", "the horse", "🐴", "konyat"], ["голям", "big (m)", "🐘", "golyam"]], s: [[["кучето", "е", "голямо"], "the dog is big", "Кучето е голямо."], [["конят", "е", "голям"], "the horse is big", "Конят е голям."], [["конят", "не", "е", "малък"], "the horse is not small", "Конят не е малък."]]},
      {n: [["кокошка", "chicken", "🐔", "kokoshka"], ["котките", "the cats", "🐱🐱", "kotkite"], ["са", "are (they)", "", "sa"], ["малки", "small (plural)", "🤏", "malki"]], s: [[["котките", "са", "малки"], "the cats are small", "Котките са малки."], [["кокошка", "и", "котка"], "a chicken and a cat", "Кокошка и котка."]]},
    ]},
  {title: "Food and drink", col: "#c9452f", tip: "ям = I eat, пия = I drink. He / she / it: яде, пие. You (ти): ядеш, пиеш. And 'the cheese' = сиренето (glued again).",
    lessons: [
      {n: [["хляб", "bread", "🍞", "hlyab"], ["сирене", "white cheese", "🧀", "sirene"]], s: [[["хляб", "и", "сирене"], "bread and cheese", "Хляб и сирене."], [["ябълка", "и", "вода"], "an apple and water", "Ябълка и вода."]]},
      {n: [["ям", "I eat", "🍽️", "yam"], ["пия", "I drink", "🥤", "piya"]], s: [[["аз", "ям", "ябълка"], "I eat an apple", "Аз ям ябълка."], [["аз", "пия", "кафе"], "I drink coffee", "Аз пия кафе."], [["аз", "пия", "бира"], "I drink beer", "Аз пия бира."]]},
      {n: [["яде", "eats", "", "yade"], ["пие", "drinks", "", "pie"]], s: [[["таралежът", "яде", "ябълка"], "the hedgehog eats an apple", "Таралежът яде ябълка."], [["котката", "пие", "вода"], "the cat drinks water", "Котката пие вода."]]},
      {n: [["сиренето", "the cheese", "🧀", "sireneto"], ["вкусно", "tasty (n)", "😋", "vkusno"], ["много", "very / a lot", "", "mnogo"]], s: [[["сиренето", "е", "вкусно"], "the cheese is tasty", "Сиренето е вкусно."], [["сиренето", "е", "много", "вкусно"], "the cheese is very tasty", "Сиренето е много вкусно."]]},
    ]},
  {title: "Colours and numbers", col: "#3d82dc", tip: "Colours change like other describing words: червен (m), червена (f), червено (n). Two apples = две ябълки.",
    lessons: [
      {n: [["ябълката", "the apple", "🍎", "yabalkata"], ["червена", "red (f)", "🔴", "chervena"], ["черна", "black (f)", "⚫", "cherna"], ["бяла", "white (f)", "⚪", "byala"]], s: [[["ябълката", "е", "червена"], "the apple is red", "Ябълката е червена."], [["котката", "е", "черна"], "the cat is black", "Котката е черна."], [["котката", "не", "е", "бяла"], "the cat is not white", "Котката не е бяла."]]},
      {n: [["две", "two", "2️⃣", "dve"], ["три", "three", "3️⃣", "tri"], ["ябълки", "apples", "🍎🍎", "yabalki"], ["котки", "cats", "🐱🐱", "kotki"]], s: [[["две", "ябълки"], "two apples", "Две ябълки."], [["три", "котки"], "three cats", "Три котки."], [["аз", "ям", "две", "ябълки"], "I eat two apples", "Аз ям две ябълки."]]},
      {n: [["четири", "four", "4️⃣", "chetiri"], ["пет", "five", "5️⃣", "pet"], ["бяло", "white (n)", "⚪", "byalo"]], s: [[["сиренето", "е", "бяло"], "the cheese is white", "Сиренето е бяло."], [["пет", "ябълки"], "five apples", "Пет ябълки."], [["четири", "котки"], "four cats", "Четири котки."]]},
    ]},
  {title: "Going shopping", col: "#8a5ad0", tip: "'Отивам да купя кокошка' = I'm going to buy a chicken. Word for word: 'I go that I buy a chicken'. 'в магазина' = to the shop.",
    lessons: [
      {n: [["отивам", "I'm going", "🚶", "otivam"], ["в", "to / in", "➡️", "v"], ["магазина", "the shop", "🏪", "magazina"]], s: [[["отивам", "в", "магазина"], "I'm going to the shop", "Отивам в магазина."]]},
      {n: [["да купя", "to buy (I)", "🛒", "da kupya"], ["искам", "I want", "🙏", "iskam"]], s: [[["отивам", "да купя", "кокошка"], "I'm going to buy a chicken", "Отивам да купя кокошка."], [["искам", "ябълка"], "I want an apple", "Искам ябълка."], [["искам", "да купя", "хляб"], "I want to buy bread", "Искам да купя хляб."]]},
      {n: [["днес", "today", "📅", "dnes"], ["утре", "tomorrow", "🌅", "utre"]], s: [[["утре", "отивам", "в", "магазина"], "tomorrow I'm going to the shop", "Утре отивам в магазина."], [["днес", "искам", "кафе"], "today I want coffee", "Днес искам кафе."]]},
    ]},
  {title: "Love and home", col: "#d63a6a", tip: "'Обичам те' = I love you (те = you, as in 'love you'). 'Липсваш ми' = I miss you; word for word: 'you are missing to me'.",
    lessons: [
      {n: [["обичам", "I love", "❤️", "obicham"], ["те", "you (object)", "💞", "te"]], s: [[["обичам", "те"], "I love you", "Обичам те."], [["много", "те", "обичам"], "I love you very much", "Много те обичам."], [["обичам", "кафе"], "I love coffee", "Обичам кафе."]]},
      {n: [["липсваш ми", "I miss you", "🥺", "lipsvash mi"], ["целувка", "kiss", "💋", "tseluvka"], ["прегръдка", "hug", "🤗", "pregradka"]], s: [[["липсваш ми"], "I miss you", "Липсваш ми."], [["целувка", "и", "прегръдка"], "a kiss and a hug", "Целувка и прегръдка."]]},
      {n: [["сладки сънища", "sweet dreams", "💤", "sladki sanishta"], ["до утре", "see you tomorrow", "👋", "do utre"]], s: [[["лека нощ", "и", "сладки сънища"], "good night and sweet dreams", "Лека нощ и сладки сънища."], [["до утре"], "see you tomorrow", "До утре!"]]},
    ]},
  {title: "Questions", col: "#2f8a8f", tip: "A question can just be said with a rising voice, or with 'ли' after the word you ask about: гладен ли си? = are you hungry? 'The shop' as the subject: магазинът.",
    lessons: [
      {n: [["какво", "what", "❓", "kakvo"], ["къде", "where", "📍", "kade"], ["магазинът", "the shop (subject)", "🏪", "magazinat"], ["ядеш", "you eat", "🍽️", "yadesh"]], s: [[["къде", "е", "магазинът"], "where is the shop?", "Къде е магазинът?"], [["какво", "ядеш"], "what do you eat?", "Какво ядеш?"], [["къде", "е", "таралежът"], "where is the hedgehog?", "Къде е таралежът?"]]},
      {n: [["ли", "(question word)", "❔", "li"], ["колко струва?", "how much is it?", "💶", "kolko struva?"]], s: [[["гладен", "ли", "си"], "are you hungry?", "Гладен ли си?"], [["уморен", "ли", "си"], "are you tired?", "Уморен ли си?"], [["колко струва?"], "how much is it?", "Колко струва?"]]},
    ]},
];

const COURSES = {
  nl: {name: "Dutch", flag: "i-nl", units: NL_COURSE, voice: "nl", cheer: ["Goed zo!", "Top!", "Lekker bezig!", "Super!", "Prima!"]},
  bg: {name: "Bulgarian", flag: "i-bg", units: BG_COURSE, voice: "bg", cheer: ["Браво!", "Супер!", "Много добре!", "Точно така!", "Отлично!"]},
};
/* flatten: every lesson gets a key, every item knows the lesson that teaches it */
for (const code in COURSES) {
  const C = COURSES[code]; C.lessons = []; C.items = {};
  C.units.forEach((u, ui) => u.lessons.forEach((l, li) => {
    const key = `${ui}-${li}`, L = {key, ui, li, unit: u, n: l.n.map(a => a[0]), s: l.s.map(([w, en, t]) => ({w, en, t})), idx: C.lessons.length, letters: !!u.letters};
    l.n.forEach(([t, en, pic, tr]) => { C.items[t] = {t, en, pic: pic || "", tr: tr || "", lesson: L.idx, letter: !!u.letters && /^\S \S$/.test(t)}; });   // letters are written "А а"
    C.lessons.push(L);
  }));
}
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zЀ-ӿ0-9 ]/g, "").replace(/\s+/g, " ").trim();
function lev(a, b) { const d = Array.from({length: a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hasVoice = l => { try { return speechSynthesis.getVoices().some(v => v.lang.toLowerCase().startsWith(l)); } catch (e) { return false; } };
try { speechSynthesis.getVoices(); } catch (e) {}
function speak(text, l) { try { const u = new SpeechSynthesisUtterance(text); u.lang = l === "bg" ? "bg-BG" : "nl-NL"; const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith(l)); if (v) u.voice = v; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }

function prog(code) { const S = SP.S; S.course = S.course || {}; const P = S.course[code] = S.course[code] || {done: {}, str: {}, xp: 0, streak: {d: "", n: 0}}; S.lang = S.lang || {}; S.lang[code] = S.lang[code] || {skill: 1, st: {}, lessons: 0}; return P; }
const curIdx = code => { const C = COURSES[code], P = prog(code); const i = C.lessons.findIndex(L => !P.done[L.key]); return i < 0 ? C.lessons.length : i; };
const known = (code, upto) => Object.values(COURSES[code].items).filter(it => it.lesson <= upto);
const showTr = (code, it) => code === "bg" && it.tr && COURSES.bg.lessons[it.lesson].ui <= 3 && !it.letter;   // Latin letters help in the first units
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* ---------- the path ---------- */
let curCode = "nl";
function path(code) {
  curCode = code; const C = COURSES[code], P = prog(code), cur = curIdx(code), body = $("#g-body");
  $("#g-score").textContent = P.xp;
  let h = `<div class="crs"><div class="crs-head"><svg viewBox="0 0 24 24"><use href="#${C.flag}"/></svg><span class="pill">🔥 ${P.streak.n} day${P.streak.n === 1 ? "" : "s"}</span><span class="pill">⭐ ${P.xp} XP</span>
    <button id="crs-prac" ${cur < 2 ? "disabled" : ""}>Practice</button></div>`;
  C.units.forEach((u, ui) => {
    const ls = C.lessons.filter(L => L.ui === ui), open = ls.some(L => L.idx <= cur);
    h += `<div class="unit" style="background:${open ? u.col : "#9a9384"}"><div><small>Unit ${ui + 1}</small><b>${esc(u.title)}</b></div><button data-tip="${ui}">Tip</button></div><div class="path">`;
    ls.forEach((L, k) => {
      const st = P.done[L.key], isCur = L.idx === cur, off = [0, 40, 60, 40, 0, -40, -60, -40][k % 8];
      h += `<button class="node ${st ? "done" : isCur ? "cur" : L.idx > cur ? "lock" : ""}" data-l="${L.idx}" style="background:${u.col};transform:translateX(${off}px)" ${L.idx > cur ? "disabled" : ""} aria-label="Lesson ${k + 1}">
        ${st ? "★" : L.letters ? "Аб" : k + 1}${isCur ? `<span class="go">${P.done[C.lessons[0].key] ? "next" : "start"}</span>` : ""}${st ? `<span class="st">${"★".repeat(st)}</span>` : ""}</button>`;
    });
    h += `</div>`;
  });
  if (cur >= C.lessons.length) h += `<div class="crs-tipcard"><b>You finished the whole path!</b><br>Practice keeps the words fresh. More units are on the way.</div>`;
  body.innerHTML = h + `</div>`;
  body.querySelectorAll("[data-l]").forEach(b => b.onclick = () => lesson(code, C.lessons[+b.dataset.l]));
  body.querySelectorAll("[data-tip]").forEach(b => b.onclick = () => { const u = C.units[+b.dataset.tip]; SP.openSheet(SP.head(`Unit ${+b.dataset.tip + 1}: ${esc(u.title)}`) + `<div class="crs-tipcard">${esc(u.tip)}</div>`); });
  $("#crs-prac").onclick = () => practice(code);
  const c = body.querySelector(".node.cur"); if (c) setTimeout(() => c.scrollIntoView({block: "center", behavior: "smooth"}), 50);
}

/* ---------- building a lesson ---------- */
function pickOthers(code, it, n, upto, field) {   // distractors: known items of the same kind, different text / meaning
  const pool = known(code, upto).filter(x => x.t !== it.t && x.letter === it.letter && x[field] !== it[field]);
  const close = pool.filter(x => Math.abs(x.lesson - it.lesson) <= 2);
  return shuffle(close.length >= n ? close : pool).slice(0, n);
}
function buildSteps(code, L) {
  const C = COURSES[code], P = prog(code), steps = [], newIt = L.n.map(t => C.items[t]);
  for (const it of newIt) { steps.push({k: "intro", it}); if (it.letter || pickOthers(code, it, 3, L.idx, "en").length >= 3) steps.push({k: it.letter ? "sound" : "meaning", it}); }
  const kn = known(code, L.idx);
  if (kn.length >= 4) steps.push({k: "match", items: shuffle(newIt.concat(shuffle(kn.filter(x => !L.n.includes(x.t))).slice(0, Math.max(0, 4 - newIt.length)))).slice(0, 5)});
  for (const it of shuffle(newIt.slice())) if (pickOthers(code, it, 3, L.idx, it.letter ? "en" : "t").length >= 3) steps.push({k: it.letter ? "sound" : "word", it});
  if (L.letters) for (const it of newIt.filter(x => !x.letter)) { steps.push({k: "read", it}); if (pickOthers(code, it, 3, L.idx, "en").length >= 3) steps.push({k: "meaning", it}); }
  for (const s of L.s) steps.push({k: "build", s});
  L.s.forEach((s, i) => steps.push({k: s.w.length >= 3 && i % 2 === 0 ? "gap" : "translate", s}));
  const old = kn.filter(x => !L.n.includes(x.t)).sort((a, b) => strength(P, a) - strength(P, b)).slice(0, 2);   // a little review: the weakest old ones
  for (const it of old) steps.push({k: Math.random() < 0.5 ? "meaning" : (it.letter ? "sound" : "word"), it, review: true});
  return steps;
}
const strength = (P, it) => { const s = P.str[it.t]; if (!s) return 0; const days = (Date.now() - s[1]) / 864e5; return s[0] - Math.min(3, days * 0.5); };
function practice(code) {
  const C = COURSES[code], P = prog(code), upto = curIdx(code) - 1;
  const kn = known(code, upto).sort((a, b) => strength(P, a) - strength(P, b)).slice(0, 8);
  const sents = shuffle(C.lessons.filter(L => L.idx <= upto).flatMap(L => L.s)).slice(0, 3);
  const steps = [];
  if (kn.length >= 4) steps.push({k: "match", items: kn.slice(0, 5)});
  kn.forEach((it, i) => steps.push({k: it.letter ? "sound" : ["meaning", "word", "type"][i % 3], it, review: true}));
  sents.forEach((s, i) => steps.push({k: i % 2 ? "translate" : "build", s}));
  run(code, {key: "practice", idx: upto, n: [], s: [], practice: true}, steps);
}
function lesson(code, L) { run(code, L, buildSteps(code, L)); }

/* ---------- running a lesson ---------- */
function run(code, L, steps) {
  const C = COURSES[code], P = prog(code), body = $("#g-body"), total = steps.length, upto = L.idx, asked = steps.filter(x => x.k !== "intro").length;
  let i = 0, mistakes = 0, firstTry = 0, retried = new Set();
  const say = text => hasVoice(C.voice) ? `<button class="ls-say" data-say="${esc(text)}">🔊 Hear it</button>` : "";
  const trOf = it => showTr(code, it) ? `<div class="ls-tr">${esc(it.tr)}</div>` : "";
  const textOf = s => s.t || s.w.join(" ");
  function frame(inner, canCheck) {
    body.innerHTML = `<div class="ls"><div class="ls-top"><button id="ls-x" aria-label="Stop the lesson">✕</button><div class="ls-bar"><i style="width:${i / (total + retried.size) * 100}%"></i></div></div>${inner}
      <div id="ls-fb"></div><button class="ls-go" id="ls-go" ${canCheck ? "disabled" : ""}>${canCheck ? "Check" : "Continue"}</button></div>`;
    $("#ls-x").onclick = () => { if (confirmX()) path(code); };
    body.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say, C.voice));
  }
  let sure = 0; const confirmX = () => { if (Date.now() - sure < 2500) return true; sure = Date.now(); SP.toast("Tap ✕ again to stop the lesson."); return false; };
  function mark(it, ok) { if (!it) return; const s = P.str[it.t] = P.str[it.t] || [0, 0]; s[0] = ok ? Math.min(5, s[0] + 1) : Math.max(0, s[0] - 2); s[1] = Date.now(); }
  function feedback(ok, correct, st, its) {
    (its || [st.it]).forEach(x => mark(x, ok));
    if (ok) { if (!retried.has(st)) firstTry++; SP.SND.pop(); } else { mistakes++; SP.SND.no(); if (!retried.has(st)) { retried.add(st); steps.push(st); } }
    const cheer = C.cheer[Math.floor(Math.random() * C.cheer.length)];
    $("#ls-fb").innerHTML = `<div class="ls-fb ${ok ? "ok" : "bad"}">${ok ? `<b lang="${code}">${esc(cheer)}</b>` : `<b>Correct answer:</b><span lang="${code}">${esc(correct)}</span><br><small>It comes back at the end of the lesson.</small>`}</div>`;
    body.querySelectorAll(".ls-opts button,.tiles button,#ls-in").forEach(x => x.disabled = true);
    const go = $("#ls-go"); go.disabled = false; go.textContent = "Continue"; go.onclick = () => { i++; next(); }; go.scrollIntoView({block: "nearest"});
  }
  function opts(list, correct, st, show) {   // a multiple-choice list; show(x) = the label
    return `<div class="ls-opts">${list.map(x => `<button data-v="${esc(x === correct ? "1" : "0")}">${show(x)}</button>`).join("")}</div>`;
  }
  function wireOpts(st, correctText, its) {
    body.querySelectorAll(".ls-opts button").forEach(b => b.onclick = () => {
      body.querySelectorAll(".ls-opts button").forEach(x => { if (x.dataset.v === "1") x.classList.add("ok"); });
      const ok = b.dataset.v === "1"; if (!ok) b.classList.add("bad"); feedback(ok, correctText, st, its);
    });
  }
  function next() {
    if (i >= steps.length) return finish();
    const st = steps[i];
    if (st.k === "intro") {
      const it = st.it;
      frame(`<p class="ls-q">${it.letter ? "A new letter" : "A new word"}</p><div class="ls-card"><div class="ls-pic">${it.pic || ""}</div><div class="ls-big ${it.letter ? "letter" : ""}" lang="${code}">${esc(it.t)}</div>${trOf(it)}<div class="ls-en">${esc(it.en)}</div>${say(it.t)}</div>`, false);
      if (hasVoice(C.voice) && SP.S.sound) speak(it.t, C.voice);
      $("#ls-go").onclick = () => { i++; next(); }; return;
    }
    if (st.k === "read") {   // the alphabet: how do you read this word? (wrong readings swap in letters she knows)
      const it = st.it, lettersKnown = known(code, upto).filter(x => x.letter), fake = new Set();
      for (let g = 0; g < 40 && fake.size < 3; g++) { const chars = [...it.t]; const j = Math.floor(Math.random() * chars.length), o = lettersKnown[Math.floor(Math.random() * lettersKnown.length)];
        const tr = chars.map((ch, k) => { const L2 = lettersKnown.find(x => x.t.endsWith(k === j ? o.t.slice(-1) : ch)); return L2 ? L2.tr : ch; }).join("").replace("'", ""); if (tr !== it.tr) fake.add(tr); }
      const list = shuffle([it.tr, ...fake]);
      frame(`<p class="ls-q">Read it: how does it sound?</p><div class="ls-card"><div class="ls-big" lang="${code}">${esc(it.t)}</div><div class="ls-en">${it.pic || ""} ${esc(it.en)}</div></div>` +
        `<div class="ls-opts">${list.map(x => `<button data-v="${x === it.tr ? "1" : "0"}">${esc(x)}</button>`).join("")}</div>`, true);
      wireOpts(st, it.tr); return;
    }
    if (st.k === "meaning") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "en")]);
      frame(`<p class="ls-q">What does it mean?${st.review ? " · review" : ""}</p><div class="ls-card"><div class="ls-big ${it.letter ? "letter" : ""}" lang="${code}">${esc(it.t)}</div>${trOf(it)}${say(it.t)}</div>` + opts(list, it, st, x => esc(x.en)), true);
      wireOpts(st, it.en); return;
    }
    if (st.k === "sound") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "en")]);
      frame(`<p class="ls-q">How does this letter sound?</p><div class="ls-card"><div class="ls-big letter" lang="${code}">${esc(it.t)}</div></div>` + opts(list, it, st, x => esc(x.en)), true);
      wireOpts(st, it.en); return;
    }
    if (st.k === "word") {
      const it = st.it, list = shuffle([it, ...pickOthers(code, it, 3, upto, "t")]);
      frame(`<p class="ls-q">How do you say this in ${C.name}?${st.review ? " · review" : ""}</p><div class="ls-card"><div class="ls-pic">${it.pic || ""}</div><div class="ls-big" style="font-size:26px">${esc(it.en)}</div></div>` +
        opts(list, it, st, x => `<span lang="${code}">${esc(x.t)}</span>${showTr(code, x) ? `<small>${esc(x.tr)}</small>` : ""}`), true);
      wireOpts(st, it.t); return;
    }
    if (st.k === "type") {
      const it = st.it;
      frame(`<p class="ls-q">Type it in ${C.name}</p><div class="ls-card"><div class="ls-pic">${it.pic || ""}</div><div class="ls-big" style="font-size:26px">${esc(it.en)}</div>${code === "bg" ? `<div class="ls-tr">Cyrillic or Latin letters are both fine</div>` : ""}</div>
        <input id="ls-in" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" style="font-size:20px" lang="${code}">`, true);
      const inp = $("#ls-in"), go = $("#ls-go"); inp.oninput = () => { go.disabled = !inp.value.trim(); }; setTimeout(() => inp.focus(), 50);
      const check = () => { const a = norm(inp.value); if (!a) return; const tg = [norm(it.t)].concat(it.tr ? [norm(it.tr)] : []); const ok = tg.includes(a) || tg.some(x => x.length > 4 && lev(a, x) <= 1); feedback(ok, it.t + (it.tr && code === "bg" ? ` (${it.tr})` : ""), st); };
      go.onclick = check; inp.onkeydown = e => { if (e.key === "Enter" && !go.disabled && go.textContent === "Check") check(); }; return;
    }
    if (st.k === "match") {
      const its = st.items, L1 = shuffle(its.slice()), L2 = shuffle(its.slice());
      frame(`<p class="ls-q">Tap the pairs</p><div class="ls-match">${L1.map((x, k) => `<button data-a="${esc(x.t)}" lang="${code}">${esc(x.t)}</button><button data-b="${esc(L2[k].t)}">${esc(L2[k].en)}</button>`).join("")}</div>`, false);
      const go = $("#ls-go"); go.disabled = true; let a = null, b = null, left = its.length, miss = false;
      const tryPair = () => { if (!a || !b) return; if (a.dataset.a === b.dataset.b) { a.classList.add("gone"); b.classList.add("gone"); SP.tone(880, 1320, .06, "sine", .06); mark(COURSES[code].items[a.dataset.a], true); left--; if (!left) { if (!miss) firstTry++; go.disabled = false; } }
        else { a.classList.add("bad"); b.classList.add("bad"); miss = true; mistakes++; SP.SND.no(); const x = a, y = b; setTimeout(() => { x.classList.remove("bad", "sel"); y.classList.remove("bad", "sel"); }, 450); }
        a.classList.remove("sel"); b.classList.remove("sel"); a = b = null; };
      body.querySelectorAll("[data-a]").forEach(x => x.onclick = () => { if (a) a.classList.remove("sel"); a = x; x.classList.add("sel"); tryPair(); });
      body.querySelectorAll("[data-b]").forEach(x => x.onclick = () => { if (b) b.classList.remove("sel"); b = x; x.classList.add("sel"); tryPair(); });
      go.onclick = () => { i++; next(); }; return;
    }
    if (st.k === "build" || st.k === "translate") {
      const s = st.s, toTarget = st.k === "build";
      const want = toTarget ? s.w : s.en.replace(/[?!,.]/g, "").split(" ");
      const extra = toTarget ? shuffle(known(code, upto).filter(x => !x.letter && !s.w.includes(x.t) && !x.t.includes(" ") && x.t.length > 1)).slice(0, 3).map(x => x.t)
                             : shuffle([...new Set(known(code, upto).filter(x => !x.letter).flatMap(x => x.en.replace(/[()?!,.\/]/g, " ").split(" ")).filter(w => w && !want.includes(w)))]).slice(0, 3);
      const pieces = shuffle(want.concat(extra));
      frame(`<p class="ls-q">${toTarget ? `Say it in ${C.name}` : "What does it mean in English?"}</p><div class="ls-card"><div class="ls-big" style="font-size:24px" ${toTarget ? "" : `lang="${code}"`}>${esc(toTarget ? s.en : textOf(s))}</div>${!toTarget ? say(textOf(s)) : ""}</div>
        <div class="slot tiles" id="slot" ${toTarget ? `lang="${code}"` : ""}></div><div class="tiles" id="pool" ${toTarget ? `lang="${code}"` : ""}>${pieces.map(p => `<button data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>`, true);
      const slot = $("#slot"), pool = $("#pool"), go = $("#ls-go");
      body.querySelectorAll("#pool button").forEach(b => b.onclick = () => { (b.parentNode === pool ? slot : pool).appendChild(b); SP.tone(700, 900, .04, "sine", .06); go.disabled = !slot.children.length; });
      go.onclick = () => { const got = [...slot.children].map(b => b.dataset.p); const ok = norm(got.join(" ")) === norm(want.join(" ")); feedback(ok, toTarget ? textOf(s) : s.en, st, toTarget ? s.w.map(t => COURSES[code].items[t]) : []); };
      return;
    }
    if (st.k === "gap") {
      const s = st.s, k = s.w.map((w, j) => j).filter(j => s.w[j].length > 2)[0] ?? 0, it = COURSES[code].items[s.w[k]];
      const list = shuffle([it, ...pickOthers(code, it, 3, upto, "t").filter(x => !x.letter)]).slice(0, 4);
      frame(`<p class="ls-q">Fill the gap</p><div class="ls-card"><div class="ls-gap" lang="${code}">${s.w.map((w, j) => j === k ? "<span>&nbsp;</span>" : esc(w)).join(" ")}</div><div class="ls-en">${esc(s.en)}</div></div>` +
        opts(list, it, st, x => `<span lang="${code}">${esc(x.t)}</span>`).replace('class="ls-opts"', 'class="ls-opts two"'), true);
      wireOpts(st, textOf(s)); return;
    }
    i++; next();
  }
  function finish() {
    const acc = Math.round(firstTry / Math.max(1, asked) * 100), stars = mistakes === 0 ? 3 : acc >= 75 ? 2 : 1, xp = 10 + (L.practice ? 0 : L.n.length) + (stars === 3 ? 5 : 0);
    const acorns = (L.practice ? 3 : 4 + L.n.length) + (stars === 3 ? 3 : 0);
    P.xp += xp; if (!L.practice) P.done[L.key] = Math.max(P.done[L.key] || 0, stars);
    const d = today(); if (P.streak.d !== d) { const y = new Date(Date.now() - 864e5); P.streak.n = P.streak.d === `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}` ? P.streak.n + 1 : 1; P.streak.d = d; }
    SP.S.lang[code].lessons++; SP.gain(Math.round(xp / 2), acorns); SP.save(); if (window.NET) NET.flushSave();
    SP.SND.level();
    body.innerHTML = `<div class="ls"><div class="ls-done"><div class="big">${stars === 3 ? "🏆" : "🎉"}</div><h3 style="margin:0;font-size:26px">${L.practice ? "Practice done!" : "Lesson complete!"}</h3>
      <div style="font-size:28px;color:#e8b830">${"★".repeat(stars)}<span style="opacity:.25">${"★".repeat(3 - stars)}</span></div>
      <div class="ls-stats"><div>XP<b>+${xp}</b></div><div>acorns<b>+${acorns}</b></div><div>first try<b>${acc}%</b></div></div>
      ${!L.practice && L.n.length ? `<p class="ls-q">New: <span lang="${code}">${L.n.map(esc).join(", ")}</span></p>` : ""}</div>
      <button class="ls-go" id="ls-back">Continue</button></div>`;
    $("#ls-back").onclick = () => path(code);
    $("#g-score").textContent = P.xp;
  }
  next();
}
for (const code of ["nl", "bg"]) {
  const C = COURSES[code];
  EXT[code] = {title: `Learn ${C.name}`, noIntro: true, start: () => path(code), reward: () => 0};
}
window.SPENCER_COURSE = {COURSES, prog, buildSteps, known, curIdx};
SP.section({title: "School", note: () => "Learn a little of each other's language, step by step.", items: () => [
  {id: "nl", name: "Learn Dutch", icon: "i-nl", sub: () => { const c = curIdx("nl"), n = COURSES.nl.lessons.length; return c >= n ? "path complete!" : `lesson ${c + 1} of ${n}`; }},
  {id: "bg", name: "Learn Bulgarian", icon: "i-bg", sub: () => { const c = curIdx("bg"), n = COURSES.bg.lessons.length; return c >= n ? "path complete!" : `lesson ${c + 1} of ${n}`; }},
]});
})();
