# Store readiness — PeerEd (checked on master 3c7fefe, 2027-01-02)

One audit pass in the same shape as MelodyMath's and ReservistGapGuide's.
Nothing repairable was broken: no code is changed by this PR. One stale
local budget is recorded in row 4 as a decision, not silently adjusted.

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| 1 | Version + versionCode in a TWA manifest | MISSING IN REPO | No `android/twa-manifest.json` and no Bubblewrap project in this repo, so no version/versionCode is tracked here. The package name is established — `com.swissystem.peered` — from the live assetlinks record (row 5). The TWA project lives outside the repo. |
| 2 | `manifest.webmanifest` valid, icons in all sizes | OK | PNG icons declared and present with dimensions matching the declarations exactly: 192x192 (any), 512x512 (any), 512x512 (maskable). The live copy at swissystem7.github.io/PeerEd/manifest.webmanifest is identical to the repo file. |
| 3 | Service worker does not miss files | OK | `sw.js` (cache `peered-v1`) precaches `./`, `./app.html`, `./manifest.webmanifest` and the three icons — every entry exists on disk. The app is a single-file shell, so the shell + manifest + icons are the whole offline surface. |
| 4 | Tests and checks on clean master | OK, except one stale local budget | `npm test` 1,317 tests, 0 failures. `build:check` passes — the committed `app.html` is in sync with the sources, no stale build. `check:html`, `check:a11y-static`, `check:i18n`, `check:deadcode` all pass; `test:e2e` exits 0. **`check:size` FAILS on unmodified master**: size-limit budgets are exceeded by growth — `src/app-shell.html` 74.16 kB brotli vs a 51 kB limit, `src/lib/*.js` 132.28 kB vs an 89 kB limit. It is a `doctor` step, not a CI gate (`.github/workflows/ci.yml` and `test.yml` do not run it), so master CI is unaffected. Not fixed here: raising the budgets or cutting ~45% of the app are both product decisions, not repairs. `doctor` is green except this step. |
| 5 | `assetlinks.json` on the TWA host | PRESENT | `https://swissystem7.github.io/.well-known/assetlinks.json` carries a record for `com.swissystem.peered` with the shared upload-key SHA-256 (`95:A9:71:14:…:E3:CB`), the same fingerprint as the other five apps listed there. Note: if Play App Signing re-signs the app with a different key, this record must be updated with that key's SHA-256 from Play Console → App integrity. Nothing was invented or changed here. |

## Decisions left to the owner

1. The `check:size` budgets (row 4): raise them to the app's real size,
   or set a size-reduction task. Until then `doctor` stays red locally.
2. A tracked TWA project (manifest with version/versionCode), as in row 1.
