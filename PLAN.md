# Spencer app – plan and status (Nov 2026)

Public, personal-free web app for the two aboop hedgehogs. Built with Claude (AI) for Frank's birthday gift to his girlfriend.
Deadline for her phone: 18 Dec 2026.

## Files
| File | What |
|---|---|
| `src/core.html` | the pet (Spencer), sheets, mini games, letters UI. Personal content comes from the **pack** |
| `src/net.js` | ONE relay connection (MQTT over WSS): identity, topics, presence, cloud save sync, pack, hedgehog events |
| `src/arcade.js` | 3D Spencer + motion games (Ride to Sofia, Hoglet roll, Mirror me, Mini golf, …); uses `NET`. v0.6 makeover: Hoglet roll has six painted gardens, Mirror me is a Simon-says game of poses (cards, hearts, Spencer shows, you copy with the hedgehog or by tapping), Mini golf has a painted course, a slingshot power ring and a scorecard |
| `src/fishbook.js` | Fishing waters + fish book (v0.6.1): five waters (Lily pond, Amsterdam canal, the Danube, the Black Sea, open ocean), each with its own painted scene and nine fish drawn in code (Dutch names on the canal, Bulgarian on the Danube and the Black Sea); a 3x3 bingo page per water (rows = common / uncommon / rare), heaviest weight per kind, acorns per line and for a full card; six kinds open the next water. The game itself stays in arcade.js |
| `src/bath.js` | Bath time (v0.6.2): the cleanliness bar, the Bath sheet in the dock and five activities in the game screen, each with its own real-hedgehog trick and a touch version: Bubble scrub (tilt steers the sponge, quick little circles scrub), Rinse (he is the watering can: nose down pours, turning aims), Dry off (shake gesture, a pat on his shell = towel, nose held = hair dryer), Spine spa (tweezers + nose hold + tug, gently for Shelly the snail, then comb nose-to-tail), Brush teeth (tilt picks the teeth, tiny fast wiggles brush, tip forward to spit). Mud, leaves, bubbles, drips, smell lines, flies or sparkles show on Spencer at home (`#dirt`). The heart is now his health: 30% love given + 20% tummy + 15% energy + 20% fun + 15% clean |
| `src/classics.js` | Hoglet snake and Mushroom memory (v0.6, moved out of core.html): snake with a painted garden, smooth hoglet train, three foods and its own pad; memory with decks (forest, garden, words NL/BG), four levels, a peek, 3D flips, combos, a golden acorn and stars by moves |
| `src/school.js` | Dutch / Bulgarian lessons |
| `src/empire.js` | Acorn Empire tycoon (own currency: nuts) |
| `src/together.js` | partner menu: compare, presence, heartbeat buzz |
| `src/live.js` | Ride to Sofia live: broadcast, watch, gusts (3 per ride, +3 apples per gust survived) |
| `src/mail.js` | hand-written letters between the two (retained app/<me>/mail) |
| `src/words.js` | Wordhog, the daily word game (replaced the Pirate blade, v0.5.6): daily word, stats, hard mode, practice, words for each other, Spencer's sniff |
| `src/hogio.js` | the real hedgehog as a hand (v0.5.6): key twist (turn around his nose axis, from the quaternion), drawer pull (nose + tilt), safe dial (twist + buzz at the right number), gyro cursor (turn = move, nose = click); every widget also works by touch. Streams his motion only while he could be in a hand (not docked, not idle 2 min, app visible) |
| `src/homes.js`, `src/homeslogic.js`, `src/homeslevels.js`, `src/make_homes.js` | Hoglet Homes (replaced Apple catch, v0.5.6): 50 levels + 120 daily gardens, each with one answer and solvable without guessing (human-style grader); don't regenerate (it changes the levels) |
| `src/myst.js`, `src/mystcases.js`, `src/mystsolve.js` | Quill & Dagger, history's mysteries (v0.5.6): 14 real cases as logic-grid puzzles, the cases, and the solver (`node src/mystsolve.js` proves each has exactly one answer) |
| `src/wordlist.js`, `src/make_words.py` | its word lists (1444 answers in daily order, 11k more valid guesses) and the script that made them (don't rerun: it would reorder the days) |
| `src/world.js` | day/night by local time; Spencer sleeps while the real hedgehog charges or sleeps |
| `src/nature.js` | touchable scene: spring branch, falling/regrowing leaves, companions that react to taps |
| `src/pwa.js` | install, service worker registration, setup link (#s=…), notifications client |
| `sw.js`, `manifest.webmanifest`, `icons/` | installable app, offline cache, push handler |
| `worker/push-worker.js` | Cloudflare Worker: Web Push (VAPID + aes128gcm), subscriptions in KV |
| `fw/` | hedgehog firmware files, built without secrets |

## Relay topics (aboop/PAIR/…)
- `app/pack` (retained, written by `hog_admin.py pack`): letters, names, birthday. Never in this repo.
- `app/<me>/save` (retained): `{v, t, S}` cloud save. `<me>` = kalina | frank (from the login web-kalina / web-frank).
- `app/<me>/presence` (retained, LWT): `{on, t, g}`.
- `app/<me>/word` (retained): my daily Wordhog progress/result, colours only `{d, p, done, n, r: "02100,…", h, hi, s, t}`; `app/<me>/wsend` (retained): a word for the other one `{id, w (xor+base64), note, t}`; `app/<me>/wres` (retained): how I did on their word `{id, n, r, t}`.
- `app/<me>/live` (not retained, ~5/s while riding), `app/<me>/playing` (retained `{g, t}`), `app/<me>/gust` (watcher → rider).
- `<hog>/cmd` public commands: `game`, `vib <tap|shiver|buzz|heart>`, `alert <what>`. `<hog>/event|status` read only.

## Status
- [x] skeleton, personal content moved to the pack (HedgeHub/09_App/private/pack.json), public build guard
- [x] net.js + cloud save (fresh phone always takes the cloud save; then newest wins; max 1 save/min + on background)
- [x] empire · [x] together (compare, presence, heartbeat) · [x] live ride (broadcast, watch, gusts, hedgehog alert/shiver)
- [x] PWA (manifest, sw, icons) · [x] push worker (crypto tested in Node: decrypts, VAPID verifies)
- [x] local end-to-end test with two browsers + a local MQTT broker (amqtt): sync, partner, heartbeat, ride, gust, restore
- [ ] GitHub Pages live · [ ] hog_admin: pack / applink (QR) / pushkeys · [ ] Cloudflare worker deployed (owner) · [ ] her phone
- [x] (owner, 27 Nov) hand-written letters (mail.js, app/<me>/mail) · app Spencer sleeps while the real one charges or
  sleeps, no waking then (world.js) · day/night by local time (world.js) · Ride to Sofia: collisions at the hooves' depth,
  higher/longer jump, objects passed drawn in front, splinters, jointed legs + rotary gallop · icon = the in-app Spencer
- [x] (owner, 27 Nov) tapping Spencer works again on phones (tap = time + distance, no browser panning), branch you can
  push/pull with leaves that fall and grow back, tappable ladybird / snail / acorn / baby mushroom / big mushroom
- later: widgets (needs a native wrapper), more notifications (daily Spencer, letters), Empire achievements
