# Notifications: Cloudflare Worker (free plan, ~10 minutes, once)

The phones register here for notifications; the apps (and optionally the relay) ask it to notify the other one.
No secrets in this file. The keys are made on Frank's laptop and pasted into Cloudflare, never into the repo.

1. Laptop: `pip install cryptography`, then `python hog_admin.py pushkeys` → prints APP_KEY, HOOK_KEY, VAPID_JWK, VAPID_PUBLIC
   and saves them in `admin_secrets.json`.
2. dash.cloudflare.com → sign up (free) → **Workers & Pages → Create → Create Worker** → name `spencer-push` → Deploy.
3. **Edit code** → replace everything with `push-worker.js` → Deploy.
4. **Storage & Databases → KV → Create** namespace `spencer-subs`. Back in the worker: **Settings → Bindings → Add → KV namespace**,
   variable name `SUBS`, namespace `spencer-subs`.
5. Worker **Settings → Variables and Secrets**: add as *Secret*: `APP_KEY`, `HOOK_KEY`, `VAPID_JWK`, `VAPID_PUBLIC`;
   as *Text*: `VAPID_SUB` = `mailto:<your email>`, `ORIGIN` = `https://frank2003git.github.io`,
   `NAMES` = `{"kalina":"…","frank":"…"}` (names shown in notifications from the hedgehogs). Deploy.
6. Copy the worker address (`https://spencer-push.<you>.workers.dev`) → `python hog_admin.py pushkeys --url <address>`.
   From then on `hog_admin.py applink <kalina|frank>` puts the notification part into the setup QR code.
7. Each phone: Settings → **Notifications: on**.

Optional, hedgehog boops as notifications: EMQX → Data Integration → Webhook to `<address>/emqx`, header `x-hook: <HOOK_KEY>`,
rule `SELECT topic, payload FROM "aboop/+/+/event"`. (If the Serverless plan doesn't offer it, everything else still works.)

**Private firmware updates (v0.5.4):** the same worker keeps a firmware for 24 h under a secret link, so updates with voice
clips never go through a public place. Nothing to set up beyond the steps above (it uses `HOOK_KEY` and the `SUBS` store);
after changing `push-worker.js`, paste it again (**Edit code** → Deploy). Then on the laptop:
`python hog_admin.py update hers <firmware.bin>` – it uploads, sends the signed update, waits for the hedgehog, deletes it.

**Relay bridge (v0.6.9):** some Wi-Fi networks block the relay's WebSocket port 8084 (the app then only connects on mobile data,
while the hedgehog, on port 8883, works fine). The worker can pass the app's connection through on the normal port 443:
paste `push-worker.js` again (**Edit code** → Deploy), then **Settings → Variables and Secrets → Add → Text**:
`MQTT_HOST` = the relay host (the address the hedgehog prints at start-up, `xxxx.ala.eu-central-1.emqxsl.com`, without
`:8883`). Deploy. Nothing changes on the phones: after two failed tries the app switches to the bridge by itself and keeps
using whichever route worked last. The login still goes to the relay over TLS; the worker stores nothing.

**Diagnostics (v0.6.11):** add a Text variable `DIAG_KEY` (any word you like). Then `/mqtt-test?key=WORD` checks the worker's
own path to the relay (dummy login) and `/mqtt-last?key=WORD` shows the last bridge session (sizes and timings only).
Without DIAG_KEY both pages answer "not found". The app itself prefers the direct route and only uses the bridge when the
direct one doesn't open within 3 seconds.

**Notifications per phone (v0.7.0):** paste `push-worker.js` once more. `POST /unsubscribe` forgets only the phone that asks, a
phone that changes person moves along, and the old call that removed every phone of a person does nothing any more. The app
also works with the older worker. This version also puts `/mqtt-last` behind DIAG_KEY for real (it answered before the check).
