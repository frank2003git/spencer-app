"""Make src/wordlist.js for Wordhog (the daily word game, words.js).

  pip install wordfreq ; npm i word-list@4 dictionary-en naughty-words   (in a scratch folder, WORDS_NODE=that/node_modules)
  python src/make_words.py

Answers: common English 5-letter words (wordfreq order) that are a lowercase base word in the en_US Hunspell
dictionary (so no names, few plurals), minus regular plurals / -ed forms, slang, names, sad or rude words.
Then shuffled once with a fixed seed (the first 40 days from the 400 most common): puzzle n is answers[(n - 1) % len]. Puzzle 1 is "hello".
Valid guesses: every 5-letter word in word-list (about 12.6k, like the original game's list) plus the answers.
Not rebuilt per release: rerunning with other package versions would reorder the daily words, so keep wordlist.js.
"""
import json, os, pathlib, random, re
import wordfreq

NODE = pathlib.Path(os.environ.get("WORDS_NODE", "node_modules"))
OUT = pathlib.Path(__file__).parent / "wordlist.js"
N_ANSWERS = 1500

five = lambda w: re.fullmatch("[a-z]{5}", w) is not None
words = set(w.strip() for w in (NODE / "word-list/words.txt").read_text().split())
dic = [l.split("/")[0].strip() for l in (NODE / "dictionary-en/index.dic").read_text(encoding="utf-8").splitlines()[1:]]
base = set(d for d in dic if re.fullmatch("[a-z]+", d))
rude = set(json.loads(os.popen(f"node -e \"console.log(JSON.stringify(require('{(NODE / 'naughty-words').resolve()}').en))\"").read()))

BLOCK = set("""
harry peter smith jimmy roger maria billy terry bobby randy homer jenny molly sally hogan romeo sonny piper belle
trump japan china dutch roman welsh bible yahoo intel waldo fritz twain mecca wally patty dolly savoy swede marge
gonna wanna gotta kinda dunno gimme sorta kiddo yikes yummy comfy cutie hubby telly footy doggy piggy potty girly
sissy celeb promo intro admin rehab legit indie inbox login carbs specs vibes recap detox chemo howdy aloha bloke
fella dodgy nerdy kudos booze drunk
slave lynch naked sperm urine queer moron idiot obese tumor death dying widow abuse rifle fatal grave mafia jihad
fetus fetal opium bigot pubic groin bowel vomit booty thong harem spank bosom booby butch gypsy caste pagan psalm
papal rabbi abbot vicar friar padre sahib swami hijab halal junta arson felon taser noose polio lupus palsy lymph
edema renal ulcer sinus screw erect latex
inter corps circa quasi kappa sigma theta modem codex synod firth seine natal basal axial lumen supra diode ester
hertz assay ether xerox laird trans wight serge stoke stein crore goody payed upped pence
""".split())

OBSCURE = set("""
abode adobe arbor barre berth beset butte carat croft emery envoy epoxy filly folio franc gable heath helix ionic leach
libel locus modal pasha patsy payer piety privy remit rowan rower scant shale shalt shire sully thine triad truss tonal
undue psych recon creme nitro droid hydro macro lefty tramp swine deity dogma mucus penal dowry
""".split())   # taken out after the cut: too rare for a non-native speaker, or not nice (the list stays a little under 1500)

def regular_form(w):
    if w.endswith("s") and not w.endswith(("ss", "us", "is")) and w[:-1] in base: return True     # works, kinds, paths
    if w.endswith("es") and w[:-2] in base: return True
    if w.endswith("ed") and (w[:-1] in base or w[:-2] in base): return True                     # saved, named, mixed
    return False

order = [w for w in wordfreq.top_n_list("en", 300000) if five(w)]
answers = [w for w in order if w in words and w in base and w not in BLOCK and w not in rude and not regular_form(w)][:N_ANSWERS]
answers = [w for w in answers if w not in OBSCURE]
rng = random.Random(2212)
easy = [w for w in answers[:400] if w != "hello"]; rng.shuffle(easy); easy = easy[:40]   # a gentle first month: 40 everyday words
rest = [w for w in answers if w not in easy and w != "hello"]; rng.shuffle(rest)
answers = ["hello"] + easy + rest                             # puzzle 1, the day the hedgehog is handed over
guesses = sorted((set(w for w in words if five(w)) | set(answers)) - set(answers))
assert len(set(answers)) == len(answers) > 1400
OUT.write_text("/* Wordhog word lists, made by make_words.py: a = answers in daily order (5 letters each), g = other valid guesses. */\n"
               f'window.SPENCER_WORDS = {{a: "{"".join(answers)}",\ng: "{"".join(guesses)}"}};\n', encoding="utf-8")
print(len(answers), "answers,", len(guesses), "more guesses ->", OUT, OUT.stat().st_size, "bytes")
