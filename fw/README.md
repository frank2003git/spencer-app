# Firmware files (no secrets inside)
Built without `secrets.h`; install only with `tools/hog_admin.py update` (signed with the key on the owner's laptop).

| File | What |
|---|---|
| `aboop-his-0.2.1.bin` | his hedgehog, 0.2.1 (first remote update, version bump only) |
| `aboop-his-0.2.1-nevercfm.bin` | **test only**: never confirms itself, so the board must go back to the previous version after 3 min |
