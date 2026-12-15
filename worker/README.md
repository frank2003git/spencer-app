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
