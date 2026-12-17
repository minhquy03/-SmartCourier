# SmartCourier Project Progress

## Latest Deployment Checkpoint — 2026-12-17

- **Render deployment:** LIVE. Existing Render web service `-SmartCourier` was adopted; no duplicate web service was created. Public URL: `https://smartcourier-blhl.onrender.com`; Admin login: `https://smartcourier-blhl.onrender.com/admin/login`.
- **Database:** A new, blank Render PostgreSQL 18 database `smartcourier-demo-db` was created on the Free plan in Oregon. It is separate from the local/development database, has an empty external IP allowlist, and no local user data was copied. Free database expiration is 2027-01-16; Render's Free database is 1 GB, has no managed backups, and expires after 30 days.
- **Schema setup:** Startup logs verify migrations `001_initial_schema.sql` through `006_contact_and_driver_profiles.sql` were applied. `/api/health` is configured as the Render health check; the service reached `live` after the migrations and database connection succeeded.
- **Initial Admin:** `admin@smartcourier-demo.local` was created and the password was hashed before storage. Render generated `ADMIN_PASSWORD`; retrieve it from the `-SmartCourier` service's Environment page in the Render Dashboard. Do not paste or commit it. No Admin password is recorded here.
- **Deployment configuration:** `render.yaml` links the service to the new database through Render's internal connection, uses `npm ci --omit=dev`, runs the idempotent migrations and initial Admin setup, then starts Express. `server/scripts/create-admin.js` now skips setup safely once an Admin already exists, so service restarts do not attempt duplicate creation. The generated `JWT_SECRET` remains in Render environment variables.
- **Git:** Commit `6d88884` (`Add free Render demo deployment config`) was pushed to `main`; the configuration branch `codex/render-free-demo` also exists. The existing local working tree was clean immediately after pushing.
- **Checks:** `npm.cmd test` — PASS, 79/79. `node --check server/scripts/create-admin.js` — PASS. `git diff --check` — PASS. Render deployment `dep-dchus9avcj2c73damlj0` — LIVE on commit `6d88884`; logs show all six migrations already applied on restart and Admin setup skipped safely.
- **Not verified:** Full browser acceptance, login form behavior, module workflows, responsive layouts, browser console, and network requests were not tested. Outbound HTTP checks from this Codex environment failed with `EACCES`; no browser/security restriction was bypassed. Render's own live status and configured database health check are the deployment evidence, not a substitute for browser acceptance.
- **Demo limitations:** The free web service can sleep after inactivity and take about a minute to wake. The free database can expire and data may be deleted after the grace period; create an export/backup before important demonstrations. Real SMS/email delivery remains unconfigured; app notifications are simulated.
- **Next steps:** Open the Admin login URL above, reveal `ADMIN_PASSWORD` in Render Dashboard → `-SmartCourier` → Environment, and sign in using `admin@smartcourier-demo.local`. Then perform manual browser acceptance and save a database export before relying on demo data.

## A. Project Overview

- **Project:** SmartCourier delivery management prototype
- **Repository:** `https://github.com/minhquy03/-SmartCourier`
- **Active local repository:** `C:\Users\minhq\OneDrive\Desktop\Workspace\Cloud Computing\smartcourier-cloud` (root repository, branch `main`)
- **Technology stack:** HTML, CSS, vanilla JavaScript, Bootstrap 5.3.3 CSS, Bootstrap Icons 1.11.3, Chart.js
- **Architecture:** Admin operations use the HTML/Bootstrap/vanilla-JavaScript SPA in `index.html`, shared tokens/styles in `style.css`, toast utility in `ui.js`, and rendering/API logic in `dashboard.js`; Express/PostgreSQL serves the protected `/admin` portal and REST API. Customer tracking is a separate public token page. The Driver Portal is now being added as a separate role-gated page (`driver.html`, `driver.js`, `driver.css`). Root `data.js`, `dispatcher.js`, and `tracking.js` remain unused placeholders.
- **Status:** Phases B and C remain NOT ACCEPTED because browser acceptance and end-to-end workflows are incomplete. A final-completion audit is in progress. Driver Portal source implementation has started; its full write-flow acceptance is waiting on a separate disposable QA database. See Section X for the latest source-verified status, tests, and next steps; this section supersedes older conflicting phase/status notes below.
- **Design:** Professional SaaS, Light Sidebar, Inter, centralized CSS custom properties.

## B. Completed Phases

The following is based on earlier session reports and current source inspection. Historical test claims have not all been independently repeated in this session.

| Phase | Status | Features and source areas | Test record |
|---|---|---|---|
| 1 â€“ Shared Foundation | Reported complete | Sidebar, layout, tokens, shared UI, responsive navigation and notifications; `index.html`, `style.css`, `ui.js`, `dashboard.js` | Prior session reported foundation checks; not repeated during this handoff. |
| 2 â€“ Dashboard | Reported complete | Parcel-derived KPIs, status chart, success rate and recent parcels; `index.html`, `dashboard.js`, `style.css` | Prior session reported tests; not repeated during this handoff. |
| 3 â€“ Parcel Management | Reported complete | Parcel CRUD, search/filter, validation, status updates, confirmations; parcel key/schema retained | Prior session reported CRUD, persistence and cross-module tests; not repeated during this handoff. |
| 4 â€“ Dispatcher | Reported complete | Assignment board, search/filter, assignment/reassignment/unassignment, history events | Prior session reported assignment and cross-module tests; not repeated during this handoff. |
| 5 â€“ Driver Management | Implemented; verification incomplete | Separate driver profiles, workload, edit/rename and safe-delete workflow; `smartCourierDrivers` | Browser smoke confirmed page, add, duplicate validation, QA parcel assignment and deletion dialog. Final assigned-driver reassignment/deletion and cleanup were not completed because browser automation failed. |
| 6 â€“ Customer Tracking and Ratings | Implemented; browser acceptance not verified | Customer tracking details/history, delivered-only ratings, `smartCourierRatings`, driver summaries and customer review display | Driver review list implemented and covered by unit tests in this change. Live localStorage contents, browser rendering, reload behavior and duplicate interaction remain manually unverified because browser automation is blocked. Do not mark Phase 6 accepted. |
| 7 â€“ Reports & Analytics | Implemented; acceptance not verified | Parcel filters, outcome metrics, status chart, driver workloads/ratings, filtered CSV export; last-event date filters now added in the current Phase B continuation | Browser acceptance remains blocked. Date filtering and timestamp edge cases have unit coverage; records with no dated history are excluded only while date filters are active. |

## C. Current Phase

- **Phase:** Phase B remains NOT ACCEPTED; Phase C interface separation and essential authentication are implemented with browser verification still pending.
- **Task:** Separate the protected Admin Portal and public token-based Customer Tracking Portal, reuse JWT authentication for browser sessions, and preserve Phase 1-8 features and stored records.
- **Status:** Phase C source and additive database migration are implemented. Admin pages use an HttpOnly JWT cookie and server-side role guard; customer tracking uses a secure random URL token and an allowlisted API projection. Optional delivered-parcel ratings use existing customer identity and duplicate-prevention rules. Admin operational screens remain localStorage-backed, so cross-portal parcel data is not yet integrated. Automated tests and live API smoke checks pass; visual browser acceptance is NOT TESTED because the known host browser runtime restriction remains.
- **Files changed in Phases 6â€“7:** `index.html`, `dashboard.js`, `style.css`; `PROJECT_PROGRESS.md` is the persistent checkpoint.
- **Phase 6 implemented:** Customer tracking labels/details, empty/invalid lookup feedback, chronological status-only timeline, delivered-only rating form, one rating per parcel in `smartCourierRatings`, stable driver profile ID plus driver-name snapshot, persistence error handling, and driver average-rating/review summaries. This change adds the selected driver's actual review list; browser validation remains pending.
- **Phase 7 implemented:** Status/driver/search/date filters, metrics from filtered parcels, completed-outcomes success rate, explicit unavailable ETA/trend states, driver workloads/ratings, responsive tables and filtered CSV export. Date filters now accept only valid event times explicitly marked `isInferred: false`; unmarked legacy and inferred history is excluded while a date range is active.
- **Phase 8 files created:** `.env.example`, `.gitignore`, `package.json`, `package-lock.json`, `SERVER_README.md`, `server/index.js`, `server/db/pool.js`, `server/db/migrations/001_initial_schema.sql`, `server/middleware/auth.js`, `server/middleware/errors.js`, `server/routes/api.js`, `server/scripts/create-admin.js`, `server/scripts/migrate.js`, `server/test/migration-validation.test.js`.
- **Phase 8 files modified:** `PROJECT_PROGRESS.md`. A local ignored `.env` was created with generated DB/JWT/Admin credentials. `node_modules/` was installed and is ignored by Git. Phase 8 did not modify the frontend files from earlier phases.
- **Work remaining:** Keep Phase B browser acceptance BLOCKED and unaccepted. Complete manual/browser verification of Phase C routes and responsive UI when available. The Admin localStorage-to-REST integration remains a later phase; until then local demo parcels cannot appear in the PostgreSQL-backed public tracking portal.

## D. Test Results

Statuses reflect tests actually performed, not presumed coverage.

| Check | Status | Result |
|---|---|---|
| `node --check dashboard.js` | PASS | No syntax errors at Phase 6 start. |
| `node --check ui.js`, `data.js`, `dispatcher.js`, `driver.js`, `tracking.js` | PASS | No syntax errors; some files are empty placeholders. |
| Browser: Dashboard and Driver page render | PASS | Inspected on isolated `http://localhost:4173`. |
| Browser: add driver and duplicate name validation | PASS | Added `QA Driver Five`; case-insensitive duplicate was rejected. |
| Browser: delete driver with assigned parcel | NOT TESTED | Confirmation displayed reassignment/unassignment options; final selection/confirmation was interrupted by browser tool error. |
| Browser: Phase 5 responsive sizes and persistence | NOT TESTED | Not completed in handoff audit. |
| Phase 6 JavaScript syntax checks | PASS | `node --check` passed for all six root JavaScript files after tracking/rating edits. |
| Phase 6 static HTML ID check | PASS | No duplicate static IDs found (129 IDs checked). |
| Phase 6 browser interactions and responsive layout | BLOCKED | CUA and alternate headless-browser route fail with `Cannot read package config ... C:\\Users\\minhq\\package.json: operation not permitted`. No Phase 6 runtime test is claimed. |
| Phase 7 report filtering, metrics, chart, and CSV download | NOT TESTED | Source is implemented; browser interactions, metric scenarios, chart rendering, downloaded CSV, and responsive layouts have not run. |
| Phase 7 JavaScript and static reference checks | PASS | All six root JavaScript syntax checks passed; 145 static HTML IDs are unique, all 104 literal `getElementById` references resolve, and the dynamic rating form template is present. |
| Default `git diff --check` output | REVIEW | CRLF line endings are reported as trailing whitespace by the current default whitespace setting. |
| `git diff --check` with `core.whitespace=cr-at-eol` | PASS | No whitespace errors when CRLF endings are recognized. |
| Normal user data changed by QA | PASS (isolated origin) | QA used `localhost:4173`, separate from the normal site origin. |
| Phase 6/7 browser automation availability | BLOCKED | `mcp__cua_repl` and the `node_repl` + `@oai/sky` route both failed before opening a browser with `Cannot read package config \\?\\C:\\Users\\minhq\\package.json: operation not permitted`. No browser tab or page interaction was achieved. |
| Phase 6 customer tracking lookup, result, status timeline and empty/invalid states | BLOCKED | Could not interact with the frontend in a browser. Source review confirms tracking lookup reads the existing localStorage parcel list and renders status/history; runtime behavior remains unverified. |
| Phase 6 delivered-only customer rating, validation, duplicate prevention, persistence and driver rating summaries | BLOCKED | Could not submit or reload a rating through the browser; no QA localStorage records were created. Runtime behavior remains unverified. |
| Phase 7 report filters, metrics, chart, driver workload/ratings, empty states and CSV export | BLOCKED | Could not operate report controls, inspect Chart.js output or capture the exported file in a browser. Source review only; runtime behavior remains unverified. |
| Phase 6/7 desktop 1440px, tablet 1024px, mobile 390px layouts | BLOCKED | Browser viewport could not be controlled; no visual or overflow result is claimed. |
| Phase 6/7 browser console, frontend network/API requests and screenshot capture | BLOCKED | No browser session was available; console, frontend network requests and screenshots were not observed/captured. |
| Existing frontend server startup and static HTTP smoke (2026-12-11) | PASS | `npm.cmd start` served `/` (HTTP 200, 44,659 bytes) and `/dashboard.js` (HTTP 200, 97,552 bytes). `/api/health` returned `status=ok`, `database=connected`; backend source route returned 404. Server was stopped after checks. |
| Phase 8 API integration in Phase 6/7 frontend | NOT IMPLEMENTED (known boundary) | Source inspection shows the frontend remains localStorage-backed and does not call the REST API. Backend health is verified separately; cross-layer browser consistency cannot be claimed before a later approved integration phase. |
| `npm.cmd test` on 2026-12-11 | PASS | All 6 existing migration-validation unit tests passed. |
| `node --check dashboard.js` and `node --check ui.js` on 2026-12-11 | PASS | Both frontend scripts parsed successfully. |
| Customer Reviews implementation tests (`npm.cmd test`, 2026-12-11) | PASS | 7 new unit tests passed for stable driver-ID filtering/order, unchanged rating summary average/count, visible stars/tracking ID/date/escaped feedback, empty feedback without invented comment, “No reviews yet.”, unreadable-storage messaging, case-insensitive duplicate guard, and serialization to the existing `smartCourierRatings` key. Overall suite: 13/13 passed. |
| Customer Reviews syntax checks | PASS | `node --check dashboard.js`, `node --check ui.js`, and `node --check test/driver-reviews.test.js` passed. |
| Actual browser-origin rating record inspection | BLOCKED | The available browser runtime cannot be initialized due the documented host package-config permission error. User-reported UI showed 5.0 / 5 and 1 review. Source validator requires `id`, `parcelId`, `driverId`, `driverName`, integer `value` 1–5, string `feedback`, and parseable `submittedAt`; the actual stored field values and feedback text were not read. The UI now renders the saved feedback only when its stored value is nonempty. |
| Customer Reviews browser display, reload persistence, driver isolation and no-review state | NOT TESTED | Source-level unit tests pass; no live browser-origin data was read or changed. Manually verify on an isolated origin before Phase 7 acceptance. |
| Browser tool root cause (2026-12-11) | CONFIRMED | Both `mcp__cua_repl` and `mcp__node_repl` fail before evaluating browser code with `Cannot read package config \\?\\C:\\Users\\minhq\\package.json: operation not permitted`. The current identity is `CodexSandboxOffline`, a member of `CodexSandboxUsers`; the home directory ACL exposes only `ReadAttributes` to that group, so Node cannot read the package manifest while initializing. This is a host/tool runtime access boundary, not a SmartCourier project error. |
| Browser runtime workspace / working-directory override | NOT SUPPORTED by exposed tools | `mcp__cua_repl` accepts JavaScript only. `mcp__node_repl` accepts code, timeout, and title; its `nodeRepl.cwd` is runtime context, not a startup setting, and `js_add_node_module_dir` only adds a module-resolution path. No supported workspace/cwd override is exposed. Per owner instruction, no ACL/security workaround was attempted. |
| Browser retry after checking for a supported workspace setting | NOT RUN | No supported cwd/workspace setting exists. Per instruction to stop if the runtime would again access `C:\Users\minhq\package.json`, no further initialization attempt was made. |
| Browser tool recovery attempts | BLOCKED | Resetting `node_repl` did not change the error. The built-in Codex browser open request returned `queued` without an inspectable tab. A read-only ACL query on the file returned Access denied. The focused `icacls` read grant to `CodexSandboxUsers` was also denied by Windows; no ACL or security setting was changed. |
| Existing browser automation packages | NOT AVAILABLE | Chrome and Edge executables are installed. The project dependency list contains no Playwright, Puppeteer, Selenium, or WebDriver package; none was installed. No custom browser protocol client was introduced. |
| App startup and PostgreSQL smoke check (2026-12-11) | PASS | `npm.cmd start` served `/` and `/dashboard.js` with HTTP 200; `/api/health` returned `status=ok`, `database=connected`; `postgresql-x64-18` was Running. The app server was stopped afterward. No DB writes were performed. |
| Phase 6/7 interactive browser tests and screenshots after diagnosis | BLOCKED | Browser runtime cannot open a controllable window. Tracking/rating interactions, reports, console/network inspection and screenshots remain untested. |

| Phase 8 npm dependency install (`npm.cmd install --no-audit --no-fund`) | PASS | 100 packages installed; `package-lock.json` generated. `.env` was created separately after the database role was set up and is Git-ignored. |
| Phase 8 migration validation tests (`npm.cmd test`) | PASS | 6 of 6 tests passed after the latest importer fix, covering legacy parcel/driver/history/rating data, duplicate IDs/status validation, delivered-only unique ratings, driver mapping, malformed input, and role guards. |
| Phase 8 Node syntax (`node --check` for all `server/**/*.js`, `dashboard.js`, `ui.js`) | PASS | No syntax errors. |
| Phase 8 PostgreSQL installation | PASS | Official EDB PostgreSQL 18.7 installer signature was valid; installer exit code 0; local `postgresql-x64-18` service is running. No hosted service was created. |
| Phase 8 schema and initial Admin | PASS | `npm.cmd run db:migrate` applied `001_initial_schema.sql`; `npm.cmd run admin:create` created `admin@smartcourier.local` with bcrypt-hashed password. |
| Phase 8 API health and local import | PASS | `/api/health` returned database connected. Admin-only preview/import, tracking history, public phone omission, and cleanup passed for isolated QA records after fixing blank legacy driver-phone import. |
| Phase 8 broader live API suite | PASS | 29 checks passed for PostgreSQL health, Admin/Driver/Customer login, role guards, parcel create/search/filter/duplicate checks, assignment and status changes, tracking privacy/history, unique ratings, reports/workload, safe driver deletion, unassignment, and QA cleanup. |
| Phase A source audit and compliance matrix | PASS (source inspection) | Inspected the actual SPA, loaded scripts, localStorage flows, Express routes, schema/migration, tests, Git state, live API health/auth responses, and read-only PostgreSQL table counts. Detailed matrix is in Section J. This is an implementation audit, not end-to-end scenario acceptance. |
| Phase B report and date-filter unit tests | PASS | `npm.cmd test` on 2026-12-12 after provenance change: 26/26 passed. Coverage includes genuine, missing, inferred, mixed, and unmarked legacy history; idempotent initialization; report date exclusion; actual Delivered timestamp selection; combined filters, success rate, and CSV cell handling. |
| Phase B manual date filters against demo/browser data | BLOCKED | Not run: browser automation is unavailable under the documented host permission boundary. New inferred history is untimed; existing legacy timestamps without provenance remain uncertain and are excluded from date-filter calculations. |
| Phase B invalid-range message, combined controls, filtered KPIs, chart, table empty states, and CSV download | BLOCKED | Browser acceptance not performed. Unit tests cover date/filter calculations, success-rate denominator, and cell escaping, but not rendered controls, chart behavior, downloaded file contents, or toast behavior. |
| Phase B formula protection | PASS (unit); NOT TESTED (browser export) | Unit test verifies CSV quoting and formula-leading values are escaped by `toCsvCell`; no browser-generated file was downloaded or inspected. |
| Phase B responsive layout at 1440×900, 1024×768, 390×844 | BLOCKED | No browser viewport inspection was performed. |
| Parcel history timestamp provenance fix | PASS (unit/source) | Inferred bootstrap events no longer get timestamps; new genuine history writes are marked `isInferred: false`. Existing unmarked records remain unchanged and are treated as unverified. Browser behavior remains untested. |
| Phase B test correction during implementation | RESOLVED | An initial date fixture was outside the intended local day, and two new assertions had cross-VM/wording mismatches. Test fixtures/assertions were corrected; final suite passes 26/26. No production data was changed for these test corrections. |
| Phase B frontend JavaScript syntax | PASS | `node --check dashboard.js`, `ui.js`, `server/index.js`, `server/routes/api.js` completed without syntax errors on 2026-12-12. |
| Phase B changed-file whitespace check | PASS | `git diff --check` with `core.whitespace=cr-at-eol` returned no diagnostics on 2026-12-12. |
| Timestamp provenance syntax checks | PASS | `node --check` passed for `dashboard.js`, `server/routes/api.js`, `server/index.js`, `ui.js`, `test/history-provenance.test.js`, and `test/report-date-filters.test.js`. |
| Timestamp provenance database inspection | PASS (read-only) | PostgreSQL service is Running. Counts remain users=1, parcels=0, drivers=0, ratings=0. No database writes or migration ran. |
| Timestamp provenance browser verification | BLOCKED | Browser automation was not retried due the known host permission boundary. UI rendering and browser storage values remain unverified. |
| Timestamp provenance initial test assertion failures | RESOLVED | Two initial test-only failures were caused by cross-realm array comparison and an assertion wording mismatch; the assertions were corrected and final `npm.cmd test` passed 26/26. |
| API health after continuation | PASS | Direct Node fetch returned HTTP 200 and `{"data":{"status":"ok","database":"connected"}}`; the API process was then stopped. |
| PowerShell API probe | NOT A PRODUCT FAILURE | `Invoke-WebRequest` emitted `Object reference not set to an instance of an object`; direct Node `fetch` to the same endpoint then returned HTTP 200 with the expected health payload. |
| Phase B continuation files touched (previous turn) | RECORDED | Modified existing `index.html`, `dashboard.js`, `style.css`, and `PROJECT_PROGRESS.md`; added `test/report-date-filters.test.js`. All earlier dirty and untracked work remains in place. |
| Current task files | RECORDED | Modified `dashboard.js`, `index.html`, `server/routes/api.js`, `test/report-date-filters.test.js`, and `PROJECT_PROGRESS.md`; added `test/history-provenance.test.js`. No database, migration, or persisted browser-data files were changed. |
| Phase B browser interaction, responsive layout, chart rendering, and CSV export | BLOCKED | Not run because browser automation cannot initialize under the documented host permission boundary. No visual/browser result is claimed. |
| Phase B date-filter visual and live-storage behavior | NOT TESTED | Unit logic passed, but no browser-driven filter interaction against actual localStorage data was run. |
| Current PostgreSQL contents | PASS (read-only inspection) | At the Phase A audit, counts were 1 user, 0 parcels, 0 drivers, and 0 ratings. No database rows were modified during this continuation. |
| Current frontend-to-REST integration | FAIL (not implemented) | Frontend source contains no API client/fetch path for shared parcel/driver/rating/report data; frontend remains localStorage-backed. Do not describe Phases 6/7 as PostgreSQL-connected. |
| Phase 8 earlier integration errors | RESOLVED | An initial health helper failed before a direct request succeeded. The first import test exposed empty legacy driver phone rejection; the importer was corrected, then the focused import flow and full live suite passed. |
| Phase 8 server and static HTTP smoke | PASS | Existing page/dashboard script returned HTTP 200 and backend source paths returned 404. Live `/api/health` returned database connected. No browser visual inspection was performed. API server is stopped. |
| Phase 8 secrets and data safety | PASS | `.env` exists and is Git-ignored; `pg_hba.conf` was restored to its original bytes; a deliberately wrong app password was rejected, confirming password authentication is active. QA rows were deleted. No existing localStorage data was imported or changed. |
| Phase 8 PostgreSQL service restart | BLOCKED, SAFE | Windows denied `Restart-Service` because this account cannot open the service. The service remains running; original `pg_hba.conf` bytes are restored and the invalid-password probe confirms the server rejects bad credentials. |
| Phase 8 DB clean-state check | PASS | Admin API confirms users=1 (Admin only), parcels=0, drivers=0, ratings=0 after QA cleanup. |
| Phase 8 `git diff --check` with CRLF recognized | PASS | No whitespace errors. |

## E. Known Issues and Limitations

- The browser QA origin `http://localhost:4173` contains isolated test records: driver `QA Driver Five` and parcel `QA-PH5-001` assigned to that driver. The browser tool failed before cleanup. Do not confuse these with user data on the normal origin; clean these test records if that origin is reused.
- Driver references in parcel records are mutable driver names rather than stable profile IDs. Driver profiles themselves have IDs; new ratings should store the profile ID when available and retain a name snapshot for historical interpretation.
- All persistence is local to one browser origin/device. It is not a secure customer identity or production rating system.
- The root working tree contains uncommitted work from earlier phases and untracked skill/configuration artifacts. Preserve it. A nested `smartcourier-cloud/` directory is a separate clean Git checkout; continue in the root repository only.
- `index.html` currently loads only `ui.js` and `dashboard.js` after Chart.js. Do not assume the empty module scripts are active.
- Legacy localStorage history entries without `isInferred` provenance cannot be classified as genuine or previously inferred. They are preserved, shown with an unverified date in the customer timeline, excluded from report date filters and trusted-delivery time calculations, and warned/retained as unverified notes by the backend import path. Do not backfill their provenance by guessing.
- Browser automation currently fails during runtime initialization because `CodexSandboxUsers` cannot read the home-level `C:\Users\minhq\package.json` package config. See Section D and G for the confirmed diagnosis and safe recovery steps; this is outside the SmartCourier project code.

## F. Architecture and Technical Decisions

- Preserve the HTML/CSS/vanilla JavaScript architecture and existing parcel model.
- Existing storage keys: `smartCourierParcels`, `smartCourierDrivers`.
- Phase 6 planned ratings key: `smartCourierRatings`, with one rating per parcel, a stable driver profile ID when available, a driver-name snapshot, integer value 1â€“5, optional feedback, unique rating ID, and ISO timestamp.
- Do not migrate to a backend, database, framework, or authentication in Phase 6 or 7.
- Owner approved Node.js + Express + PostgreSQL on 2026-12-10. PostgreSQL 18.7 is installed locally; the service, app database, application role, schema, and initial Admin are configured. The EDB installer also left pgAdmin 4 files in its install directory. No hosted services, paid resources, commits, pushes, or deployments were created.
- The frontend still uses its existing browser localStorage. Phase 8 adds API/backend code but does not connect or rewrite the UI; frontend/API integration belongs to a later phase.

## G. Next Actions

1. **Current phase is Phase B: Reports & Analytics.** Provenance handling is implemented. Legacy unmarked dates remain unverified and are excluded from date-filter calculations; do not rewrite them. Continue manual browser checks using a real status update on an isolated origin.
2. Perform browser checks manually using Section I (or the user’s latest available runbook) on a fresh, unused origin. The browser automation tool has no supported workspace/cwd override and must not be retried unless that changes. Do not change ACLs or global security settings.
3. Follow the Phase B checklist in Section I for date filters, invalid range, combined filters, KPIs, chart, empty states, CSV, and responsive layouts. Record each result. Unit checks are not browser acceptance.
4. Preserve normal localStorage and PostgreSQL data. The current report UI reads localStorage; the API has no report date range integration, and frontend/backend integration is a future phase. No delay schema migration has run.
5. After Phase B is verified, update this checkpoint and continue with Phase C only. Do not skip phases. Phase I is deployment preparation only and does not authorize deployment.
6. Do not commit, push, create paid services, or deploy without explicit approval.

## H. Recovery Instructions

1. Resume in the root repository, not the nested `smartcourier-cloud/` checkout; inspect `git status --short` and preserve all existing changes.
2. Read this checkpoint and `.env` locally (do not print/share its secrets). The initial Admin login is `admin@smartcourier.local`; its generated password is in `.env`.
3. PostgreSQL 18.7 is installed as service `postgresql-x64-18`; database `smartcourier`, schema migration `001_initial_schema.sql`, app role, and Admin are in place. The API server is stopped; the database service is running locally.
4. Phase 8 verification passed: `npm.cmd test` (6/6), JavaScript syntax checks, `npm.cmd run db:migrate` (“Already applied”), and 29 live API checks. Final DB state is one Admin and no QA parcels/drivers/ratings.
5. Do not import browser localStorage or start Phase 9 without explicit approval. Preserve `.env` and never print/share its generated credentials.
6. Checkpoint update: 2026-12-12. Current task remains Phase B Reports & Analytics review and manual acceptance; inspect this checkpoint and Git status before resuming.

## I. Manual Phase 6/7 Browser Acceptance Runbook

Use this runbook if the browser automation host remains unavailable. These are instructions for a human tester; none of the browser checks below are claimed as performed by the agent.

### Start and isolate the app

1. Open PowerShell and run:

   ```powershell
   Set-Location -LiteralPath 'C:\Users\minhq\OneDrive\Desktop\Workspace\Cloud Computing\smartcourier-cloud'
   $env:PORT = '4317'
   npm.cmd start
   ```

   Keep the terminal open. This uses the existing Express app to serve both the static frontend and API; it does not migrate the frontend to the API or write application records to PostgreSQL.

2. In a browser, open `http://127.0.0.1:4317/`. Port 4317 gives browser storage a separate origin from the normal app port. If this origin already shows non-demo/custom records, stop and choose another unused port, then update the URL consistently. Do not clear other origins' site data.

3. Open `http://127.0.0.1:4317/api/health` in a separate tab. Expected: JSON reports `status: "ok"` and `database: "connected"`. This is a read-only health check. Return to the app tab.

4. On a fresh origin with no saved parcel list, the app's existing demo data should show these five parcels and three driver profiles:

   | Tracking ID | Recipient | Destination | Driver | Status |
   |---|---|---|---|---|
   | SC1001 | Rahim Ahmed | Busan | Rahim | Delivered |
   | SC1002 | Karim Hasan | Seoul | Karim | Pending |
   | SC1003 | Sakib Islam | Daegu | Hasan | Out for Delivery |
   | SC1004 | Nusrat Jahan | Incheon | Rahim | Failed |
   | SC1005 | Tanvir Hossain | Daejeon | Karim | Delivered |

   This is the app's existing demo fixture, not new backend data. The rating list starts empty unless this isolated origin was previously used.

### Phase 6 — Customer Tracking and Driver Ratings

1. Select **Customer Tracking** in the sidebar. Search for `SC1001` and submit **Track**. Expected: Delivered status, recipient Rahim Ahmed, Busan destination, assigned driver Rahim, and a rating form. Its bootstrapped status history is marked inferred and untimed, so the timeline should say no verified delivery history is available.
2. Search for `QA-NOT-FOUND-2026`. Expected: clear not-found/invalid feedback and no parcel details. Return to `SC1001` for the rating tests.
3. Submit the rating form without selecting stars. Expected: inline validation asks for a rating and focuses the star choice; no rating is saved.
4. Select five stars, optionally enter `QA browser acceptance only`, and submit. Expected: a success toast and confirmation that the rating is 5 out of 5; the rating form is replaced/hidden.
5. Reload the page, open Customer Tracking, and look up `SC1001` again. Expected: the saved 5-star confirmation remains and no second rating form is offered. The app stores this rating only in `localStorage` under `smartCourierRatings` for origin/port 4317.
6. Look up `SC1003`. Expected: status is presented to customers as **In Transit** (source parcel status is Out for Delivery); assignment shows Hasan. No rating form should appear because it is not delivered.
7. Navigate to Driver Management. The user has manually observed Rahim's average at 5.0 / 5 with one review. Select Rahim and verify the implemented Customer Reviews list shows the matching saved star value, written feedback only if `feedback` is nonempty, a readable date from `submittedAt`, and its `parcelId`. Change selection to other drivers and verify the entry is not shown there; drivers without matching ratings should show “No reviews yet”. Reload and confirm review persistence and duplicate-rating prevention before proceeding to Phase 7 acceptance.

### Phase 7 — Reports and Analytics

1. Select **Delivery Reports**. With the fresh-origin demo fixture and no filters, expected: 5 total parcels, 2 delivered, 1 failed, delayed shown unavailable, and success rate 66.7% (2 delivered ÷ 3 completed outcomes: 2 delivered + 1 failed). The status chart should show Delivered 2, Pending 1, Out for Delivery 1, Failed 1. The page should explain that time trends are unavailable because reliable creation timestamps are absent.
2. Search `SC1001`. Expected: one matching parcel, 100.0% success rate, a single chart/table result, and the 5-star rating in the exported row if the rating test above passed.
3. Clear the search and select status **Pending**. Expected: one parcel, 0 delivered, 0 failed, and success rate shown as unavailable (no completed outcome denominator), not 0%.
4. Clear filters and select driver **Rahim**. Expected: 2 assigned parcels, 1 delivered, 1 failed, and 50.0% success rate. If the rating test passed, driver performance shows Rahim at 5.0 / 5 with one review.
5. Clear filters, search a unique missing value such as `NO-SUCH-PARCEL-4317`. Expected: zero matching parcels, explanatory empty table and chart state, and metrics reflecting zero matches without a fabricated rate.
6. Clear filters. Click **Export CSV**. Inspect the downloaded CSV locally. Expected: a header row for Tracking ID, Recipient, Destination, Assigned Driver, Delivery Status, Last Recorded Event, and Customer Rating (1-5), followed by the matching visible report rows only. The app should show a success toast. Do not upload the CSV.
7. After download, search `SC1001` and export again if verifying filtered export. Expected: exactly that one parcel row plus headers. Clear filters afterward.

### Responsive and browser diagnostics checklist

For both the Tracking result/rating and Reports pages, inspect at each viewport using browser DevTools responsive mode or resize the window:

| Viewport | Checks |
|---|---|
| Desktop 1440 × 900 | Sidebar and topbar do not overlap content; charts, metrics, forms, and tables align; controls remain visible. |
| Tablet 1024 × 768 | Sidebar behavior remains usable; metrics/cards reflow; report tables scroll within their table regions rather than causing page-wide overflow. |
| Mobile 390 × 844 | Sidebar opens/closes using its menu controls; content and actions fit the viewport; rating choices are tappable; filters stack; report tables scroll deliberately; no page-level horizontal scroll. |

- In DevTools **Console**, check for uncaught errors after navigation, lookups, rating submission, filtering, reset, and CSV export.
- In DevTools **Network**, clear the request list, then navigate and exercise the pages. The frontend is still localStorage-backed, so no `/api/...` requests are expected during tracking, ratings, or reports. Static files and the Chart.js CDN may load. Record any failed script/style/chart request. The separate `/api/health` tab is not evidence of frontend/API integration.
- Capture screenshots at minimum: tracking result before rating, rating confirmation, and Reports with chart plus driver/table data. Also capture any failing mobile/tablet state.
- Do not clear browser data globally. Keep testing on the isolated port/origin; do not import localStorage or create backend/database records. The QA rating will persist only on that isolated origin.

### How to report results

For every numbered test, send `PASS`, `FAIL`, or `NOT TESTED` with the actual value/text observed. For failures include: viewport dimensions, exact steps, expected and actual behavior, console error text, failed request URL/status (if any), and a screenshot. Use the browser's screenshot/Snipping Tool function and paste or attach the PNG in this chat. Do not include passwords or other credentials. After reporting, stop the local server with Ctrl+C in its terminal. Phase 6/7 remain unaccepted until the results are reviewed.

### Phase B report acceptance checklist and current results

Browser automation remains blocked by the known attempt to read `C:\Users\minhq\package.json` outside the workspace. Do not retry the runtime or change host permissions. The following browser cases are therefore **BLOCKED**; the unit-test coverage noted below is separate from browser acceptance.

Use the isolated `http://127.0.0.1:4317/` origin and the five existing demo parcels listed above. Do not clear site data or use the normal app origin. Startup may add inferred history entries, but these now have `isInferred: true` and no timestamp. Existing unmarked history is preserved but its date is shown as unverified. Before date-filter checks, use the isolated origin to make a real status transition on `SC1002` (Pending → Out for Delivery) and save. This creates a trusted timestamp for the filter test; return it to Pending and clear date filters before unfiltered metric/chart/CSV checks. This changes only that isolated origin's demo record, not the normal app data.

1. **Date filters — BLOCKED.** After the isolated `SC1002` status transition above, open Delivery Reports and note its Last event date. Set both date bounds to that day; expect `SC1002` to match and rows without verified history dates to be excluded. Set a range excluding it; expect it to disappear. New unit tests verify that inferred and unmarked legacy timestamps cannot match an active date range.
2. **Start after end — BLOCKED (unit range validation PASS).** Set Last event from to a later day than Last event to. Expect the inline message “Start date must be on or before end date.” and no matching results. Reverse the dates and confirm the message clears.
3. **Combined filters — BLOCKED (unit composition PASS).** Search `SC1002`, select status Out for Delivery and driver Karim, and choose a range containing its trusted Last event date. Expect only `SC1002`. Clear filters afterward.
4. **Filtered KPIs — BLOCKED (calculation unit tests PASS).** After returning SC1002 to Pending and clearing filters, expect total 5, delivered 2, failed 1, delayed `—`, success 66.7%. With the combined `SC1002` filters while it is Out for Delivery, expect total 1, delivered 0, failed 0, success unavailable (`—`). Pending-only should also show success unavailable because there are no completed outcomes.
5. **Success formula — PASS (unit); BLOCKED (browser).** Unit test confirms Delivered ÷ (Delivered + Failed), excluding Pending and Out for Delivery. In the browser after restoring SC1002 to Pending, the unfiltered expected ratio is 2 ÷ (2 + 1) = 66.7%; driver Rahim should be 1 ÷ (1 + 1) = 50.0%.
6. **Chart — BLOCKED.** After restoring SC1002 to Pending, with no filters expect Delivered 2, Pending 1, Out for Delivery 1, Failed 1. With `SC1001` only expect one Delivered segment. Check that a no-match filter displays the chart empty state and that missing Chart.js produces the explicit unavailable message.
7. **Table/chart empty states — BLOCKED.** Search `NO-SUCH-PARCEL-4317`. Expect zero matching results, “No parcels match these filters” in the table, an explanatory chart empty state, and no fabricated success rate.
8. **CSV filtered contents — BLOCKED.** Export with no filters and verify one header plus five data rows. Header fields: Tracking ID, Recipient, Destination, Assigned Driver, Delivery Status, Last Recorded Event, Customer Rating (1-5). Then filter to `SC1001`, export, and verify one data row only. Expect a success toast.
9. **CSV quoting/formula protection — PASS (unit); NOT TESTED (browser file).** Unit tests verify embedded delimiters/quotes and neutralization of formula-leading values. No browser download was made. Do not add a formula test parcel to the demo data; a future browser export test needs an isolated, disposable fixture.
10. **Responsive — BLOCKED.** Inspect Reports at 1440×900, 1024×768, and 390×844. Check sidebar/topbar, filter wrapping, KPI/chart/table fit, deliberate table scrolling, and no page-level horizontal overflow. No viewport screenshots have been captured.

For every browser case above, capture screenshots of the unfiltered report, a combined-filter report, the invalid-range error, an empty state, and mobile layout. Record Console and Network results. The frontend is still localStorage-backed, so no report API calls are expected.

## J. Professor Requirements Compliance Audit

This matrix records verified implementation evidence, not a claim that the end-to-end scenarios pass. Statuses are intentionally conservative where a browser flow or required feature is absent.

| Requirement | Current implementation | Implementation type | Test evidence | Gap | Required action | Status |
|---|---|---|---|---|---|---|
| Scenario 1 — customer opens a public tracking link without login | No separate customer page or token route; tracking remains a section in the admin-style SPA. API route accepts a tracking ID, not an unguessable token. | localStorage + REST API | `/track/test-token` returned 404; `GET /api/tracking/SC1001` returned 404 with no parcel in DB. | No public customer portal or token credential. | Phase C: add standalone `/track/:trackingToken` and token-backed public API with rate limiting. | FAIL |
| Scenario 1 — customer sees current parcel status | SPA can look up parcel by Tracking ID from localStorage; API tracking lookup exists but has no current parcel rows. | localStorage + REST API/PostgreSQL | Source reviewed; read-only DB query showed 0 parcels. No customer browser flow run. | Public portal is absent; API behavior with an actual parcel was not validated this audit. | Phase C and H: connect public page to restricted API and test with isolated QA data. | NOT TESTED |
| Scenario 1 — simulated delivery notification | No persistent notification store/event lifecycle. `showToast` is transient frontend feedback only. | UI only | Source inspection. | No status-triggered customer notification or history. | Phase F: persist simulated notification per status event with idempotency key. | FAIL |
| Scenario 1 — Admin sees status changes on Dispatcher board | Dispatcher UI and status history exist; API parcel/status routes exist. UI remains localStorage-backed. | localStorage + REST API/PostgreSQL | Phase 8 earlier live API suite reported status operations; current DB has no parcels. Browser acceptance not run. | No shared API source of truth in UI; no current record to cross-check. | Phase G integration, then Phase H cross-interface status test. | NOT TESTED |
| Scenario 1 — duplicate notifications prevented | No notification entity or idempotency implementation. | missing | Source/schema review. | No notification events exist to deduplicate. | Phase F: unique event/version key and retry test. | FAIL |
| Scenario 2 — customer sees failed status and customer-safe information | Admin SPA tracking view and public REST tracking response exist; no dedicated public route. API projection excludes phone. | localStorage + REST API | Route/source reviewed; no live parcel row available; browser unavailable. | Standalone customer view is missing; no end-to-end privacy test. | Phase C and H: public portal and response allowlist tests. | NOT TESTED |
| Scenario 2 — Admin views failed status | Parcel status enum and report/dispatcher logic include Failed. | localStorage + PostgreSQL | Source/schema review; DB currently contains no parcel rows. | Live UI/database record consistency not tested. | Phase G/H with isolated failed parcel. | NOT TESTED |
| Scenario 2 — failure reason | No dedicated failure-reason field or structured event metadata. | missing | Schema and routes inspected. | Failure detail cannot be recorded/displayed distinctly. | Phase E: add validated failure reason without exposing internal-only notes. | FAIL |
| Scenario 2 — delay note | No delay-note field. No ETA model. | missing | Schema and frontend source inspected. | Delays cannot be measured reliably; Reports shows unavailable instead of inventing counts. | Phase E: define actual delay data; compute delayed metrics only from supported data. | FAIL |
| Scenario 2 — delivery proof view | No proof upload, blob/object storage, metadata record or retrieval endpoint. | missing | Schema and routes inspected. | No retrievable proof. | Phase E: add bounded upload/storage and authenticated admin retrieval; customer-safe projection if appropriate. | FAIL |
| Scenario 2 — daily performance report | Reports UI/API summary exists, but reports have no date range endpoint and daily aggregation is not verified. | localStorage + REST API | Report source inspected; Phase B date-filter unit tests pass, but they operate only on frontend history data. | No date-filtered PostgreSQL reports; browser export/chart not run. | Finish Phase B local report acceptance, then extend backend report API during integration/report phase. | NOT TESTED |
| Scenario 3 — customer tracks newly scheduled parcel from daily batch | Tracking by ID exists; no manifest import or public token route. | localStorage + REST API | Route/source review; DB has no parcels; manifest route absent. | Daily manifest flow absent. | Phase D manifest import; Phase C public tracking link. | FAIL |
| Scenario 3 — Admin imports daily partner manifest | No CSV manifest route or UI. | missing | Route/source inspection; no manifest endpoint found. | Cannot upload/validate/import manifest rows. | Phase D: preview validation, transactional import, summary and status preservation. | FAIL |
| Scenario 3 — valid manifest stops appear in Dispatcher | Dispatcher lists existing localStorage parcels; no manifest records can be imported. | localStorage | Source review; no manifest UI/API. | No batch creation flow. | Phase D, then verify via Dispatcher and shared API after Phase G. | FAIL |
| Scenario 3 — existing statuses are preserved during manifest import | No manifest importer exists to preserve or overwrite status. | missing | No importer or route present. | Behavior not implemented. | Phase D: existing IDs must be reported as duplicates/updates without status overwrite. | FAIL |
| Two separate Admin and Customer interfaces | One root admin-style SPA with a Customer Tracking section; Express serves static app at `/`, no `/admin/*` or `/track/:token` route. | UI only + REST API | Static route review; `/track/test-token` returned 404. | Interfaces are not separated; static admin shell is not authenticated. | Phase C: separate portal routes and customer-safe page. | FAIL |
| Admin authentication protects admin pages and APIs | JWT and role middleware protect management API routes; static SPA itself is publicly served. | REST API | Unauthenticated `/api/parcels` returned HTTP 401; health returned database connected. | Page shell is not protected; login flow/API not integrated in frontend. | Phase C/G: guard admin routes in server and connect login/session handling. | NOT TESTED |
| Customer portal and Admin share one PostgreSQL source of truth | PostgreSQL backend exists, while frontend uses localStorage and makes no API calls. | localStorage + REST API/PostgreSQL (not integrated) | Frontend source search found no fetch/XHR; database counts read-only: 1 user, 0 parcels, 0 drivers, 0 ratings. | Frontend/backend split source of truth. | Phase G: migrate shared operations to API and verify one record across both portals. | FAIL |
| Reports: date filters and calculations | Date filters use only latest valid event timestamp marked `isInferred: false`; success rate is Delivered ÷ (Delivered + Failed); CSV cells quote delimiters and neutralize formula-leading content. | localStorage | Focused unit tests pass; browser behavior not verified. | Legacy unmarked event provenance cannot be recovered; those dates are now untrusted and excluded. | Manually verify UI using a real status update on an isolated origin; preserve legacy values. | NOT TESTED |

## K. Delayed-Delivery Data Model Investigation

**Current update:** The proposal below has since been implemented additively as migration `004_delivery_timing.sql`. It was applied on 2026-12-13 without backfill; see Section Q for verified schema and row-count results. The actual formula now excludes Failed outcomes, consistent with the policy below.

### Current fields

- The localStorage parcel record uses `id`, `customer`, `phone`, `destination`, `driver`, `status`, and optional `history[]` entries containing `status` and `time`. There is no ETA or dedicated actual-delivery timestamp.
- PostgreSQL `parcels` contains `tracking_id`, recipient/contact/destination, current `status`, driver/customer references, `created_at`, and `updated_at`. It has no ETA or delivery timestamp.
- `parcel_events` records status/assignment/created/note events with `occurred_at`. The frontend initializer now creates inferred entries without timestamps. New localStorage events carry explicit provenance. The importer now promotes only valid entries explicitly marked `isInferred: false`; inferred or unmarked legacy events are retained as notes with the source time labeled unverified, timestamped at import time rather than promoted as historical events.
- Current statuses are Pending, Out for Delivery, Delivered, and Failed. Current status alone cannot establish when a parcel was delivered or whether its delivery missed an ETA.

### Proposed minimal additive fields (proposal only)

1. `estimated_delivery_at TIMESTAMPTZ NULL`: scheduled delivery deadline used for due-day and delay comparisons. For new records, require it only if the operational workflow guarantees a reliable estimate; otherwise leave it unknown and exclude that record from delay calculations.
2. `delivered_at TIMESTAMPTZ NULL`: trusted completion time set by the backend only when an actual status transition to Delivered is recorded. Do not backfill it from current status, `updated_at`, synthesized localStorage history, or imported history whose provenance is unknown. A trustworthy Delivered status event could replace this column if all write paths and imports establish reliable provenance; given the current importer, an explicit field is safer for initial implementation.

The exact future additive migration proposal is:

```sql
ALTER TABLE parcels
  ADD COLUMN estimated_delivery_at TIMESTAMPTZ NULL,
  ADD COLUMN delivered_at TIMESTAMPTZ NULL;
```

No `DROP`, type rewrite, table reset, or backfill is proposed. For each API status-update route, read the existing status within the transaction and set `delivered_at` to the same server timestamp as the Delivered status event only when the prior status is not Delivered and the accepted new status is Delivered. Repeated edits while status remains Delivered must not rewrite it. Creation/import of a parcel already marked Delivered does not establish a transition and leaves `delivered_at` NULL. A subsequent genuine transition into Delivered may write a fresh timestamp. Use the same transition instant for `parcel_events.occurred_at` and `delivered_at`.

Status remains necessary to separate completed, failed, and still-active deliveries. `delay_note` and `failure_reason` are not necessary to calculate a numeric delay, but a delay note is useful for the professor's failed-delivery scenario and is not currently modeled as a structured field. If ETAs can be rescheduled, preserve ETA revisions as events/history rather than silently overwriting the original target used for performance comparisons.

### Recommended metric definitions and existing-data impact

- **Delivered late:** `status = 'Delivered'` and trusted `delivered_at > estimated_delivery_at`.
- **Currently overdue:** a nonterminal status (Pending or Out for Delivery) and current time later than `estimated_delivery_at`. Report separately from completed late deliveries; never count one parcel twice.
- **Failed:** remain its own status bucket unless the project owner defines a policy that classifies failed attempts as delayed.
- **Date semantics:** the current Phase B filter is an activity-date filter on each parcel's latest explicitly recorded history event. It is not a scheduled-date report or a completed-delivery report. A scheduled/due-day report must filter/group on `estimated_delivery_at`; a completion-day report must filter/group on trusted `delivered_at`. Keep those concepts explicit rather than overloading one date filter. For the professor's daily performance report, recommend scheduled/due-day as the primary cohort and show actual completion outcomes within that cohort; a separate completion-day view can answer volume completed on a calendar day.
- Exclude records missing the required timestamps from delay totals and disclose the number of unmeasurable records rather than treating them as on-time or not delayed.
- A safe database migration would be additive nullable columns only, with no drops, resets, or guessed backfill. Existing PostgreSQL rows would remain NULL/unmeasurable until reliable dates are entered. Existing localStorage parcel keys/records would remain intact; optional fields could be added later without rewriting old records. The current DB has no parcel rows, so there is no parcel backfill to perform; user browser data may still exist and must not be inferred or overwritten.
- This implementation added no schema or database changes and did not modify persisted browser parcel data. Source changes only add provenance metadata to new history writes, create untimed inferred entries for missing history, require verified timestamps for report/actual-delivery time helpers, and retain unverified imported history as labeled notes. The proposed ETA/delivery columns remain unimplemented. Before implementation, define how ETA rescheduling affects the performance baseline; test late, on-time, overdue, failed, missing ETA, missing delivered time, and status-transition idempotence.

### Audit environment facts (2026-12-12)

- API health returned `status: ok` and `database: connected`; unauthenticated `/api/parcels` returned 401. API tracking for `SC1001` returned 404 because the DB has no parcel with that ID. `/track/test-token` returned 404.
- Read-only PostgreSQL counts: one user, zero parcels, zero drivers, zero ratings. No DB writes were made during this audit or Phase B continuation.
- Browser runtime remains blocked by its attempt to read `C:\Users\minhq\package.json` outside the workspace. No permission, ACL, or security changes were attempted.
- Frontend reports, tracking, ratings, and driver UI still rely on browser localStorage; the existing REST API/PostgreSQL implementation is separate until Phase G.

## L. Phase C Preparation and Approval Gate (2026-12-12)

### Audit completed

- Read Sections I, J, and K in full and reviewed the current code, schema, route table, scripts, and Git status. The workspace already contains extensive pre-existing uncommitted and untracked files; none were reverted. Git required a command-scoped `-c safe.directory=...` due the sandbox account/owner mismatch; no global Git trust setting was changed.
- Read the three required design skill files: `.agents/skills/ui-ux-pro-max/SKILL.md`, `.agents/skills/design-taste-frontend/SKILL.md`, and `.agents/skills/impeccable/SKILL.md`. The established Professional SaaS tokens and Light Sidebar remain the admin visual baseline. No visual or source changes were made.
- Current routing: `server/index.js` serves `/` and selected static files from a whitelist. There are no `/admin/*` routes, no `/track/:trackingToken` route, and unknown paths return JSON 404. The admin SPA navigation switches sections through `data-page` buttons, without path-based deep links.
- Authentication: `/api/auth/login` verifies a bcrypt hash and returns a JWT JSON token. The API `requireAuth` middleware protects management routes; role checks are enforced from the current database user. No session cookie or logout flow exists. Static `/` and its app shell are publicly served. Therefore there is no secure frontend login/page gate, and merely hiding the SPA with JavaScript would not meet the requirement.
- Data flow: `index.html`/`dashboard.js` use localStorage (`smartCourierParcels`, `smartCourierDrivers`, `smartCourierRatings`); source search found no fetch/XHR use in the frontend. The Express API and PostgreSQL are separate; do not imply shared data or API integration.
- Existing public tracking: `GET /api/tracking/:trackingId` accepts a predictable tracking reference and returns a limited DB projection plus status/assignment/created events. The database has no public token column. This does not satisfy unguessable token access. Phase B records current DB counts as users=1, parcels=0, drivers=0, ratings=0; no query or write was run in this Phase C preparation.
- Git status was inspected with a one-command safe-directory override. Existing `dashboard.js`, `index.html`, and `style.css` are modified; numerous project/skill/server/test files are untracked. They are all pre-existing user work for this task and must be preserved.

### Approved bounded implementation plan

1. Add a server-enforced `/admin/*` access boundary using the existing JWT identity and role model. Provide an `/admin/login` form that posts to the existing login API; issue an HttpOnly, SameSite cookie for browser sessions, with Secure enabled under HTTPS. Keep bearer-token support for existing API clients unless compatibility tests demonstrate it should be retired. Add a logout route and same-origin/CSRF checks for cookie-authenticated mutation requests. Only admin/dispatcher roles may receive the admin shell. Redirect unauthenticated requests to the login page; return 403 for authenticated non-operational roles.
2. Preserve the existing admin SPA, styles, and business rules. Add URL-aware navigation for the six current sections under `/admin/...`; deep links and refreshes resolve to the same SPA after server authorization. Its existing parcel/driver/report data still uses localStorage until the separately scoped frontend/API integration phase; show this limitation accurately.
3. Add a separate public customer tracking page at `/track/:trackingToken`, independent of admin layout and localStorage. It loads data only from a new allowlisted public API projection. Include loading, not-found, API-error, status timeline and responsive states; only expose verified event times and customer-safe fields. Do not expose phone, internal IDs/notes, auth data, or driver-private data. Keep rating submission behind the existing customer-authenticated and delivered-only API rules; do not invent anonymous rating authorization.
4. Add an additive migration for a nullable unique `public_tracking_token` on `parcels`, with no drops or record replacement. Generate high-entropy tokens only on the backend for new parcels and provision random tokens for legacy rows without changing their other fields. Return a relative `/track/<token>` link only in authorized admin parcel responses; never include the token in public responses. Replace or restrict the predictable unauthenticated tracking-ID endpoint so it cannot bypass token access. Add lookup rate limiting, token format validation, and allowlist response tests.
5. Add focused tests for auth page/API boundaries and roles; cookie attributes, logout, and CSRF checks; path routing/deep-link refresh behavior; token generation/uniqueness; public response privacy; invalid tokens; rate limiting; and no frontend localStorage access in the customer page. Run migration/API/unit/syntax/diff checks. Do not run migrations or write DB records before approval.

### Phase C status and gate

- **Phase B acceptance:** NOT ACCEPTED. Manual browser cases in Section I remain BLOCKED; the known browser runtime permission restriction is unchanged. No browser tool was retried.
- **Phase C audit:** PASS (source inspection only). No Phase C implementation tests have been run.
- **Approval update (2026-12-12):** The revised Phase C request explicitly authorizes the minimal JWT-backed browser login/logout and protected admin pages, plus a non-destructive public-token migration. It instructs not to expand authentication into a separate large project. This supersedes the earlier approval gate for these in-scope changes.
- **Implementation:** IN PROGRESS. Keep the JWT identity/role model and API guards; add only the browser session transport and server page gate required. Add one additive nullable unique token field; preserve rows and tracking IDs, and assign tokens without replacing other data. No auth-provider rewrite or full localStorage-to-API migration.
- **Source files modified in this audit:** None.
- **Database/schema/data changes:** None.
- **Tests performed:** Read-only source/Git inspection only. No test suite, application server, browser, or database operation was run in this Phase C preparation.
- **Exact next steps:** (1) implement server session/page authorization and login/logout; (2) add the additive public-token migration and backend token assignment; (3) add the isolated customer tracking page and safe API projection; (4) add URL-aware admin deep links without replacing the SPA; (5) add/run tests and API checks without production-data mutation; (6) keep Phase B browser statuses BLOCKED unless the user performs manual acceptance; (7) document browser verification as blocked if automation remains unavailable.

## M. Phase C Implementation and Verification Update (2026-12-12)

This section supersedes the Phase C implementation status and next-step summary in Section L. Phase B remains explicitly NOT ACCEPTED.

### Implemented

- Admin entry points: `/` and `/index.html` redirect to `/admin`; `/admin/login` serves the sign-in page. `/admin`, `/admin/dashboard`, `/admin/parcels`, `/admin/dispatcher`, `/admin/drivers`, `/admin/tracking`, and `/admin/reports` serve the existing SPA only after the server validates the current JWT-backed session user and permits the `admin` or `dispatcher` role. Unknown admin routes remain 404. The existing six-section SPA and its business logic are retained; section selection now pushes/restores the supported URL path. Root asset URLs work beneath nested routes.
- Authentication: the existing bcrypt/JWT login is reused. Browser login sets an HttpOnly, SameSite=Strict cookie; Secure is enabled for HTTPS/production. The Admin topbar signs out, and logout expires the browser cookie. Cookie-authenticated mutation requests require a same-origin Origin header. Bearer JWT support and the login JSON response are kept for existing API clients. Customer accounts can optionally sign in only to use the delivered-parcel rating flow; tracking stays anonymous.
- Customer interface: a standalone `/track/:token` page has its own responsive layout and does not load the admin sidebar or read localStorage. The lookup accepts a secure token or its link, displays loading/error/not-found states, recipient first name, a broad destination area, current status, and verified `created`/`status` events. Failed deliveries get a generic customer-safe message. No ETA or failure reason is invented because those fields are not in the schema.
- Tracking tokens: new `server/lib/public-tracking-token.js` creates 32-byte cryptographic URL-safe tokens. Additive migration `002_public_tracking_token.sql` adds nullable `public_tracking_token` and a partial unique index. The migration runner provisions tokens only for rows whose field is null; new API-created and imported parcels get tokens at creation. Admin/Dispatcher API parcel results can contain a relative `publicTrackingPath`; public API results never include the token. The old predictable-ID tracking API now requires Admin/Dispatcher authentication. The public endpoint is token-validated and rate-limited.
- Customer ratings: delivered parcels can show an optional Customer sign-in and rating flow. A linked customer account may submit one 1-5 rating with optional feedback. Existing server-side delivered-only, customer ownership, and unique-per-parcel checks remain authoritative; a linked customer can see the saved rating after reloading. Existing localStorage ratings and the old admin SPA tracking feature remain untouched.
- Documentation: `SERVER_README.md` now documents portal URLs, cookie use, token migration, privacy projection, optional customer rating, and the remaining localStorage/API separation.

### Files changed for Phase C

- Modified: `PROJECT_PROGRESS.md`, `SERVER_README.md`, `index.html`, `dashboard.js`, `style.css`, `server/index.js`, `server/middleware/auth.js`, `server/routes/api.js`, `server/scripts/migrate.js`.
- Added: `admin-login.html`, `admin-login.css`, `admin-login.js`, `customer-tracking.html`, `customer-tracking.css`, `customer-tracking.js`, `server/lib/public-tracking-token.js`, `server/db/migrations/002_public_tracking_token.sql`, `server/test/phase-c-security.test.js`.
- These are incremental changes on top of pre-existing dirty/untracked project work. No files were reverted. No dependencies were installed.

### Tests and actual results

- `npm.cmd test`: PASS, 34/34 tests. New Phase C unit checks cover token format/uniqueness, cookie settings/parsing, public projection allowlist/privacy, legacy ID route protection, additive migration contract and null-only token backfill, customer page independence from localStorage/admin navigation, and server admin route guard.
- JavaScript syntax: PASS for `admin-login.js`, `customer-tracking.js`, `dashboard.js`, `ui.js`, `server/index.js`, `server/routes/api.js`, `server/middleware/auth.js`, `server/scripts/migrate.js`, `server/lib/public-tracking-token.js`, and `server/test/phase-c-security.test.js`.
- Database migration: PASS. `002_public_tracking_token.sql` applied after the existing initial migration; a second `npm.cmd run db:migrate` reported both migrations already applied. This was an additive schema change only.
- Live HTTP/API smoke test: PASS. Verified login-page/root routing, unauthenticated API denial, unauthenticated admin redirect, all six protected SPA deep links, foreign/missing Origin rejection for cookie mutations, anonymous tracking by token, public response field allowlist, invalid-token not-found behavior, customer role isolation from Admin pages, linked customer rating read, one successful rating, duplicate rejection, saved feedback read, and logout cookie expiry.
- During the first smoke run, logout emitted a clearing cookie with an incorrect one-hour `Max-Age`. This was fixed by omitting `maxAge` from `clearCookie`; the rerun verified the epoch expiry and protected-page redirect. No failing issue remains from that test.
- QA data safety: smoke created one uniquely named customer, parcel, and rating; cleanup removed the parcel (cascading the rating) and customer. Read-only before/after counts were users=1, parcels=0, drivers=0, ratings=0, and were identical. No normal records were changed.
- Migration safety: before applying it, read-only checks confirmed users=1, parcels=0, drivers=0, ratings=0 and the token column was absent. Afterward the token column exists and there are zero parcels missing a token. No browser/localStorage data was accessed.
- `git diff --check` with `core.whitespace=cr-at-eol`: PASS.

### Not tested / limitations

- Browser automation was NOT TESTED. The established host restriction is still the attempt to read `C:\Users\minhq\package.json` outside the workspace. Per prior instruction, browser initialization was not retried and no security settings changed. No screenshots were captured.
- Visual browser interaction, mobile/tablet overflow, keyboard traversal, and browser Console/Network were NOT TESTED. CSS and controls are implemented responsively, but no rendered viewport PASS is claimed.
- The frontend Admin parcel/driver/dispatcher/report pages still use localStorage. Admin-created browser demo parcels do not enter PostgreSQL or receive the backend tracking token; therefore they will not display in the Customer portal. API-created/imported database parcels do receive tokens and can be tracked. Full frontend/API integration remains for the later integration phase, as requested.
- Customer portal origin data and structured failure reasons are not supported by current parcel fields; only a broad destination area and safe generic failure message are shown. ETA is not displayed.
- Logout removes the browser cookie. JWTs retained by external Bearer API clients remain valid until their existing expiry; no revocation table or session store was added.
- Phase B Reports browser acceptance remains BLOCKED and NOT ACCEPTED. Do not infer Phase B acceptance from these Phase C tests.

### Exact next steps

1. Manually open `http://127.0.0.1:3000/admin/login`, sign in, visit each `/admin/...` route, sign out, and confirm unauthenticated redirects.
2. Create a database parcel through the authenticated API/Admin path and open its returned `publicTrackingPath` in a separate private browser session; confirm status/timeline, invalid-token state, and no private fields.
3. For a Delivered parcel linked to a Customer account, confirm optional customer sign-in, rating submit, reload persistence, duplicate prevention, and account isolation.
4. Inspect Admin and Customer pages at 1440x900, 1024x768, and 390x844; capture screenshots and Console/Network findings. If browser automation remains blocked, follow the manual browser steps without changing permissions.
5. Keep Phase C marked incomplete until visual/browser checks and the current frontend/API data boundary are accepted. Complete localStorage-to-REST integration only in its separately approved phase. Keep Phase B NOT ACCEPTED until its runbook checks are completed.

## N. Local Live Server CSS Path Fix (2026-12-13)

### Reported issue and cause

- The Admin page was opened from Live Server at `/smartcourier-cloud/index.html`, but `index.html` referenced the stylesheet and scripts using root-relative URLs (`/style.css`, `/ui.js`, `/dashboard.js`). Live Server therefore looked for those files at its web root instead of inside the project subfolder, leaving the page unstyled and its dashboard scripts unloaded.
- This was diagnosed from the screenshot URL and source references. No browser automation or HTTP request was used to claim a runtime observation.

### Fix

- Changed the Admin document's local stylesheet and script references to document-relative paths (`./style.css`, `./ui.js`, `./dashboard.js`). This supports the nested Live Server project URL.
- Added Express static aliases for `/admin/style.css`, `/admin/ui.js`, and `/admin/dashboard.js` so the same relative references continue working on Admin deep links such as `/admin/reports`.
- No data, business logic, database, dependency, or security configuration was changed.

### Verification

- `node --check server/index.js dashboard.js ui.js`: PASS (all three syntax checks exited successfully).
- URL-resolution check: PASS. Relative `./style.css` resolves to `/smartcourier-cloud/style.css` for the reported Live Server URL and `/admin/style.css` for an Express `/admin/reports` deep link.
- `git diff --check` with `core.whitespace=cr-at-eol`: PASS.
- Browser visual verification: NOT TESTED. The existing host browser-automation permission restriction remains; no browser initialization was attempted for this fix.

### Files changed

- Modified `index.html` for relative asset references.
- Modified `server/index.js` for matching `/admin/` asset aliases.
- Modified this checkpoint.
- The workspace contained other pre-existing modified and untracked files; they were preserved.

### Next steps

1. Reload the existing Live Server page with Ctrl+Shift+R and confirm the styling returns.
2. If styling is still missing, inspect DevTools Network for `style.css` and Bootstrap CDN requests and report any failed request URL/status.
3. Keep Phase B NOT ACCEPTED and Phase C browser/visual checks unverified until manually completed; do not treat this path fix as browser acceptance.

## O. Master Development Prompt — Current-State Audit and Execution Checkpoint (2026-12-13)

### Authoritative current state

- Active repository: `C:\Users\minhq\OneDrive\Desktop\Workspace\Cloud Computing\smartcourier-cloud`, branch `main` tracking `origin/main`.
- Existing worktree changes at inspection: modified tracked files `dashboard.js`, `index.html`, `style.css`; numerous pre-existing untracked files/directories including Phase C server, login/customer pages, tests, skills, package metadata, and this checkpoint. No files were reverted or overwritten.
- Source confirms Phase C auth/session, protected Admin routes, public tracking page, token migration, API creation/import token issuance, public allowlisted tracking API, and optional authenticated rating endpoints exist.
- Source confirms all current Admin business modules still persist operational records in browser localStorage; they do not yet call the REST API. `publicTrackingPath` is returned by authorized parcel API responses but is not presented in the localStorage-backed Admin UI.
- Schema currently contains users, drivers, parcels, parcel events, ratings, and migrations; migrations are additive initial schema plus public token. No failure-reason/proof fields, manifest import API, or persisted notification table are present in the inspected migrations/routes.
- Browser automation remains blocked by the documented host package-config permission boundary. No security bypass or browser retry is authorized.

### Phase status derived from current source and existing verification log

| Workstream | Current status |
|---|---|
| A — audit | Source audit/checkpoint exists; revalidate discrepancies as implementation proceeds. |
| B — Reports | Implemented with provenance-safe filtering; manual browser acceptance remains BLOCKED/NOT ACCEPTED. |
| C — Admin/Customer separation and essential auth | Implemented; prior API/unit checks are recorded PASS, browser visual acceptance remains NOT TESTED/BLOCKED. This run will rerun safe automated/API checks. |
| G — frontend/backend integration | NOT IMPLEMENTED. This is the next implementation workstream after Phase C verification. |
| D — failed delivery/proof | NOT IMPLEMENTED. |
| E — daily manifest | NOT IMPLEMENTED. |
| F — notification persistence/deduplication | NOT IMPLEMENTED. |
| Final E2E | NOT STARTED. |
| H — deployment preparation | NOT COMPLETED; documentation-only and last. |

### Execution order and risks

1. Rerun Phase C automated, static, HTTP/API and database health checks without browser automation. Keep rendered/browser claims explicitly unverified.
2. Phase G: integrate existing Admin data operations incrementally against existing APIs, starting with parcel CRUD, token-link display/copy, then drivers/dispatcher/dashboard/reports/ratings as supported. Keep current localStorage data intact; build on the existing preview/import workflow and do not auto-import or overwrite. No new schema is presumed necessary until source/API gap analysis confirms it.
3. Phase B: verify reports against database-backed records and explicitly preserve verified timestamp semantics; browser tests remain blocked if tooling remains unavailable.
4. Phase D: additive schema/API/UI for structured failure details and customer-safe projection; no guessed timestamps/evidence.
5. Phase E: preview-first CSV validation and transactional import with status/history preservation.
6. Phase F: persistent simulated notifications with database-enforced deduplication; no real delivery claims.
7. Run final regression and all three scenarios using isolated QA records, with cleanup and before/after DB counts; prepare manual browser instructions where needed.
8. Complete Phase H deployment-readiness and cost documentation only; do not deploy or create paid resources.

Risks/dependencies: Phase G data migration must not run without a user-confirmed backup and the current importer’s empty-database guard; APIs currently lack several features in D/E/F; Phase B legacy timestamps remain uncertain and must not be guessed; visual/browser acceptance is constrained by the host runtime. Any destructive migration, production data mutation, paid service, deployment, or irreversible action is a stop-and-approval boundary.

### Current task

Phase C final automated/API verification, followed by Phase G implementation in small tested units. No browser initialization attempted. No database rows or schema changed during this audit/checkpoint write.

## P. Phase G Integration Implementation Update (2026-12-13)

### Implemented in this work unit

- `/admin` now selects PostgreSQL mode. Parcel, driver, and rating localStorage reads are skipped on Admin routes; save helpers do not write to those localStorage keys there. Existing localStorage contents remain preserved for the Live Server demo origin and have not been imported or altered.
- Admin SPA loads the signed-in user, parcels, drivers, and ratings from existing APIs. Parcel history in the parcel list now comes from `created` and `status` events with explicitly trusted backend timestamps; inferred or legacy unverified events are not represented as genuine history.
- Parcel creation, editing, status updates, and Admin deletion now call the Express API. Driver selection sends stable driver IDs. Backend creation returns its generated public tracking path; the form displays the Customer URL and offers copy. Existing parcel rows show a copy-link action where a backend path exists.
- Dispatcher assignments call the existing assignment API. Driver add/edit use PostgreSQL APIs. Driver retirement/reassignment now has one Admin-only transactional endpoint that updates assignments and writes history before deleting the driver, avoiding partial changes on failure. Drivers with a linked sign-in account cannot be deleted until that account is removed.
- Admin/Dispatcher rating summaries load from an authorized `/api/ratings` endpoint. The legacy Admin tracking pane no longer submits ratings into localStorage in backend mode; customer rating submission stays on the separate authenticated Customer flow.
- Dashboard, reports, driver workload and internal tracking now render from the same loaded PostgreSQL parcel/driver/rating data arrays. The report's existing date filter still requires explicitly verified event timestamps.
- Existing API status/assignment business rules and token issuance are reused. No migration or schema change was needed.

### Files modified in this work unit

- `dashboard.js`
- `server/routes/api.js`
- `index.html`
- `style.css`
- Added `server/test/phase-g-integration.test.js`
- Updated `PROJECT_PROGRESS.md`

All pre-existing modified/untracked files remain present. The two previously noted malformed-looking untracked filenames were preserved; neither was edited or removed. The nested Git repository was not changed.

### Verification performed

- `npm.cmd test`: PASS, 37/37 tests after adding 3 Phase G integration contract tests. One initial new assertion had an overly strict whitespace pattern; the test expression was corrected and the final complete run passed.
- `node --check`: PASS for `dashboard.js`, `server/routes/api.js`, `server/test/phase-g-integration.test.js`, and all JavaScript under `server/` and `test/` plus login/customer scripts.
- `git diff --check` with CRLF-aware whitespace setting: PASS.
- PostgreSQL smoke on isolated QA records: PASS for login, driver creation, parcel creation with driver and token, parcel listing/history, Delivered status transition, driver reassignment/retirement, customer token lookup and privacy projection, rating-list API, parcel deletion and driver cleanup. Read-only counts before/after matched (users, parcels, drivers, ratings); no QA row remains.
- Existing server on port 3000 initially caused `EADDRINUSE`; it was not killed. The live API was then reached on its existing port when available; the controlled test server used port 3001 and was stopped afterward. No server remains running from this work unit.
- Phase C HTTP routes and database connectivity were checked without a browser. Browser/visual acceptance remains BLOCKED/NOT TESTED due the documented runtime package-config permission issue. No browser initialization was retried.

### Remaining Phase G verification and limitations

- Browser UI workflows, copy clipboard interaction, responsive dimensions, console/network behavior, Admin login/logout visual flow, and API error presentation have not been verified in a browser. Do not mark Phase G browser acceptance PASS.
- LocalStorage records are still not automatically imported. The existing explicit preview/import API is retained. Database-backed Admin currently shows database records; the localStorage demo origin remains separate and unchanged.
- Ratings are read from PostgreSQL in Admin; writing ratings remains in the Customer portal and is backend-authorized.
- There is no new frontend browser UI for the localStorage preview/import endpoint. Admin must use documented API tooling to perform a separately backed-up/confirmed import.

### Current execution status and next steps

- Phase C automated/API checks are PASS; browser acceptance remains blocked.
- Phase G implementation and automated/API acceptance are PASS for tested operations; browser acceptance remains unverified, so do not claim the full project phase accepted.
- Next: (1) manually verify Admin workflows on Express origin `http://127.0.0.1:3000/admin/login` when browser access is available, including create/edit/status/assignment/copy-link/delete and Customer link status refresh; (2) proceed with Phase B report verification against PostgreSQL-backed data while retaining activity-date provenance; (3) implement Phase D structured failure details, Phase E CSV manifest preview/import, and Phase F database-persisted simulated notifications with additive migrations, tests, and isolated cleanup; (4) run final E2E where runtime allows; (5) finish Phase H deployment preparation only. Do not deploy, commit, or push.

## Q. Phases B/D/E/F and Deployment Readiness Update (2026-12-13)

### Authoritative current state

- Phase G PostgreSQL integration is implemented for the Express `/admin` origin; the separate Live Server/localStorage origin remains independent. Existing localStorage data was not read, imported, or modified during this work unit.
- Phase B report calculations now support ETA-based delay reporting, but its browser acceptance remains **BLOCKED / NOT ACCEPTED**. Phase C customer/admin visual acceptance also remains **NOT TESTED / NOT ACCEPTED**. No browser runtime was initialized and no security permissions were changed.
- Phase D failed-delivery, Phase E manifest-import, and Phase F simulated-notification APIs/UI are implemented and passed local API/unit checks described below. Rendered browser acceptance remains unverified.
- Phase H is a documentation-only readiness review. The project is not production-ready; nothing was deployed and no external or paid service was created.

### Implemented in this continuation

- Failure capture supports a structured reason, customer-safe note, private internal note, server-recorded attempt time, and optional 5 MB JPEG/PNG/WebP/PDF proof. Proof uploads check MIME and file signatures; reads require Admin/Dispatcher and download as attachments. The customer projection exposes only reason, customer-safe text, and attempt time. Legacy Failed records with no reason continue to have no displayed reason; no fallback reason is invented. A Delivered parcel cannot receive a new failed-attempt record.
- Manifest import now has an Admin-only file preview, validation summary/table, explicit confirmation, transaction/lock, per-row rejection reasons, and template download at `/manifest-template.csv`. It detects missing/duplicate headers, malformed/oversized data, unsupported values, case-insensitive duplicate IDs within the file, and existing DB Tracking IDs. Only valid new rows are inserted. Existing data is never replaced. Imported non-Pending status is retained without a fabricated status event/time. The UI renders CSV values with HTML escaping.
- Notification records are persistent in PostgreSQL and are written in the parcel-event transaction. A unique `parcel_event_id` enforces event-level deduplication; repeating an unchanged status does not create another event/notification. UI history identifies every entry as `SIMULATED`; no SMS/email is sent.
- Migration `003_operations.sql` adds failure columns, private proof storage, and the simulated-notification table. Migration `004_delivery_timing.sql` adds nullable `estimated_delivery_at`, nullable `delivered_at`, and an ETA partial index. Migration 004 performs no backfill/update. Optional ETA is available in the Admin form and CSV template/import.
- New API-created parcels must start Pending. `delivered_at` is written only when an existing parcel makes a genuine transition into Delivered. It uses the exact same server timestamp as the corresponding status event and remains stable on repeated status updates. Importing or finding a legacy parcel already Delivered does not establish an actual completion time.
- Shared `delivery-metrics.js` applies one delayed-delivery definition to Dashboard and Reports: Pending/Out for Delivery records with ETA past now are overdue; Delivered records count late only when verified actual completion is later than ETA; Failed remains a separate outcome and is not counted as delayed. Unknown ETA or actual delivery time is not estimated. If no filtered records have sufficient date evidence, the UI shows an em dash. Existing date filter semantics remain explicitly **last verified activity date**; ETA/scheduled and `delivered_at`/actual values are displayed separately in report details and CSV.
- Added responsive UI hooks/styles for the failure dialog, manifest preview, notification history and customer-safe failure details. The previous Light Sidebar/shared components were not redesigned.

### Data model and legacy impact

Exact additive timing schema:

```sql
ALTER TABLE parcels
  ADD COLUMN estimated_delivery_at timestamptz,
  ADD COLUMN delivered_at timestamptz;
CREATE INDEX parcels_estimated_delivery_idx
  ON parcels (estimated_delivery_at)
  WHERE estimated_delivery_at IS NOT NULL;
```

This was applied by the migration runner. The pre-migration database had 1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, and 0 notifications; no parcel lacked a public tracking token. After migrations 003 and 004, counts remain 1 user, 2 parcels, 0 drivers, 0 ratings. Both existing parcels still have NULL ETA and NULL actual-delivery timestamps; no existing parcel fields/history were rewritten. Existing Delivered parcels therefore remain excluded from late-delivery calculations until a trusted transition timestamp exists. No attempt was made to infer dates from `updated_at` or unverified history.

### Tests performed and actual results

- `npm.cmd test`: **PASS, 49/49 tests**. New checks cover CSV quoted/newline parsing, duplicates and date/header validation, existing-ID preview, proof MIME/Base64/signature/size validation, migration additive/no-backfill contracts, ETA validation, delayed metric semantics, customer-safe failure projection, UI wiring, and notification deduplication contract.
- `node --check`: **PASS for 18 relevant JavaScript files**, including Admin/customer scripts, metrics helper, routes, auth, migration runner, and tests.
- `git diff --check` using command-scoped `safe.directory` and CRLF-aware whitespace: **PASS**. No Git global config or permissions were changed.
- `npm.cmd run db:migrate`: **PASS**; migrations 003 and 004 applied, previous migrations were already applied.
- PostgreSQL health and HTTP/API smoke: **PASS**. Admin login, isolated driver/parcel/ETA creation, tracking token, assignment, status update, repeated status idempotence, failed attempt, proof retrieval, public privacy projection, Delivered transition, exact event/delivered timestamp match, stable repeated Delivered timestamp, manifest preview/import/rejection, and CSV template route were verified.
- API static-route checks: **PASS** for health, Admin login/redirect, Admin CSS/JS, delivery metrics, Customer tracking HTML/CSS/JS, and CSV template.
- QA cleanup: **PASS**. All generated QA parcels, driver, proof, and notification rows were removed. Read-only before/after counts matched exactly (1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, 0 notifications). No normal DB record was modified.
- Browser visual, responsive viewport, real clipboard/download UI, keyboard flow, Console/Network from a browser, and screenshots: **BLOCKED / NOT TESTED**. The known host automation runtime restriction is still unresolved; browser initialization was not retried per instruction.

### Phase B manual acceptance status

- Date filters and last-activity semantics: **BLOCKED** (not exercised in a browser).
- Start date after end date validation: **BLOCKED**.
- Combined search/status/driver/date filters: **BLOCKED**.
- Filtered KPI values and success-rate denominator: **BLOCKED** in browser; unit tests for Delivered ÷ (Delivered + Failed) are PASS.
- Chart data, empty chart/report states: **BLOCKED**.
- CSV export of filtered rows: **BLOCKED** in browser; CSV cell quoting and formula-injection protection unit tests are PASS.
- CSV escaping and formula protection in an actual downloaded/opened file: **BLOCKED**.
- Responsive report review at 1440×900, 1024×768, and 390×844: **BLOCKED**.
- Browser console/network checks and screenshots: **BLOCKED**; none were captured.

### Files modified or added in this work unit

- Modified: `dashboard.js`, `index.html`, `style.css`, `customer-tracking.js`, `server/index.js`, `server/routes/api.js`, `server/test/phase-def-operations.test.js`, `test/report-date-filters.test.js`, `SERVER_README.md`, and `PROJECT_PROGRESS.md`.
- Added: `delivery-metrics.js`, `manifest-template.csv`, `server/db/migrations/004_delivery_timing.sql`, and `test/delivery-metrics.test.js`.
- `server/db/migrations/003_operations.sql` and the Phase D/E/F UI/API scaffolding were already present in the worktree at resume and were reviewed and verified in this work unit.
- Other pre-existing modifications/untracked files remain preserved, including both unusually named untracked files and the nested Git directory. No deletion, reset, commit, push, or deployment occurred.

### Remaining issues and exact next steps

1. Perform manual browser acceptance on the Express origin `http://127.0.0.1:3000/admin/login` and `http://127.0.0.1:3000/track/<token>`; create isolated QA data only. Check the full parcel status/customer link flow, failure dialog/proof/customer-safe view, manifest preview/import results, notification table and repeat-status deduplication.
2. Inspect Desktop 1440×900, Tablet 1024×768 and Mobile 390×844; verify no page overflow, table scrolling, form/dialog behavior, focus, live announcements, Console and Network requests. Save screenshots for Admin Parcels, manifest preview, failed tracking, Reports, and mobile navigation.
3. Complete the original Phase B manual checks: report date range, invalid start/end validation, combined filters, filtered KPIs/rate, chart, empty state, CSV content/escaping/formula protection and responsive behavior. Leave every unperformed browser item BLOCKED/NOT TESTED; do not mark Phase B accepted based on unit/API checks.
4. Repeat the Phase C customer/admin authentication and rating browser checks. Phase C remains unaccepted until those checks pass.
5. After browser acceptance is available, run the complete end-to-end acceptance checklist for all three scenarios and update statuses with evidence. Review the Phase H readiness checklist before seeking any deployment approval; do not deploy or provision services without explicit approval.

### Manual acceptance checklist (browser remains unverified)

- Backend is currently running in the project command session at `http://127.0.0.1:3000`. Reuse it for manual checks; if it has stopped, run `npm.cmd start` once. Then open `http://127.0.0.1:3000/admin/login` and sign in with the configured local Admin. Customer tracking opens at the exact `publicTrackingPath` returned from Admin parcel creation, under `http://127.0.0.1:3000/track/<43-character-token>`.
- Failure workflow: create a new Pending parcel, open Parcels, record a failure with reason, both customer-safe and internal notes, and an allowed small proof file. Verify Admin shows both notes and proof; open the Customer link in a private window and verify only reason/customer-safe information is visible.
- Manifest: download `/manifest-template.csv`, edit a unique Tracking ID and optional zoned `estimated_delivery_at`, preview, inspect invalid/existing IDs, confirm import, then verify imported count and a new tracking link. Do not reuse a real Tracking ID for QA.
- Notification: inspect Reports → Notification history. Confirm rows say `SIMULATED`; repeat a status save without a status transition and verify no duplicate entry.
- Reports/timing: create an isolated parcel with an ETA in the past, and another with a future ETA. For completed-late behavior, make a genuine Delivered transition after an earlier ETA. Confirm unknown legacy dates stay `—`/unverified. Date From/To filters are based on last verified activity, not ETA or completion date.
- Viewports: use responsive DevTools/device toolbar at 1440×900, 1024×768, and 390×844. Capture browser Console and Network failures. Provide failures with screenshot, route, viewport, console error text, and reproduction steps. Clean only the uniquely named QA parcel/driver after the checks; never clear storage or delete existing records.

## R. Automated Browser Acceptance Attempt (2026-12-13)

### Scope and safety

- Continued the authorized acceptance-test preparation; did not start Phase 9, modify application source, create QA records, change browser settings, install packages, touch localStorage, or alter database data.
- Before this attempt, the recorded local PostgreSQL baseline was 1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, and 0 simulated notifications. No database writes were made during this attempt; the two existing parcels were left untouched.
- No browser acceptance criteria are accepted based on these checks. The UI workflows and layout remain unverified.

### Runtime and browser diagnosis

- The configured project start command is `node server/index.js`. A port check first reported port 3000 free. An attempted `npm.cmd start` then exited with `EADDRINUSE` for `127.0.0.1:3000`, so no second server was left running.
- Subsequent read-only HTTP checks succeeded against the already-serving app: `GET /api/health` returned HTTP 200 with `{"data":{"status":"ok","database":"connected"}}`; `GET /admin/login` returned HTTP 200 and title `Admin sign in | SmartCourier`. Windows listener enumeration inconsistently reported no listener. The serving process was not identified or terminated.
- Project dependencies contain Express/PostgreSQL/auth libraries but no Playwright, Puppeteer, or Selenium. Module probes found no usable project-local browser automation package. Playwright module import attempts failed with `The requested module './index.js' does not provide an export named 'default'`; other tested automation package names were unavailable.
- A global package listing failed with `EPERM` while reading `C:\Users\minhq\AppData`. This security boundary was not bypassed; no global permission, ACL, or security setting was changed.
- Google Chrome is installed. A headless CLI screenshot attempt against the Admin login route did not create the requested screenshot. No Computer Use, mouse/key automation, or browser-runtime workaround was used. A QA profile directory was created for this attempt under `qa-artifacts/browser-acceptance-20261213/chrome-profile`; it contains no acceptance evidence.
- Git status was inspected using a per-command `safe.directory` option, without changing global Git configuration. Existing modified/untracked project items were preserved. `PROJECT_PROGRESS.md` and the QA artifact directory are the only paths written in this attempt; no source files changed.

### Acceptance results

| Check | Result | Evidence / limitation |
|---|---|---|
| Existing app/API responds | PASS (HTTP smoke check only) | `/api/health` returned 200; database reported connected. |
| Admin login page route responds | PASS (HTTP smoke check only) | `/admin/login` returned 200 and expected document title. No credentials were submitted. |
| Admin authentication and protected routes | BLOCKED | No browser automation runtime; no login or protected-route behavior exercised. |
| Dashboard and KPI behavior | NOT TESTED | Requires authenticated rendered UI and QA data. |
| Parcel creation, editing, status, assignment | NOT TESTED | No browser interaction and no QA records created. |
| Customer tracking and proof/customer-safe view | NOT TESTED | No customer URL was opened in a browser. |
| Reports, date filters, charts, empty states | NOT TESTED | No rendered report interaction tested. |
| CSV download, filtered rows, escaping, formula protection | NOT TESTED | No browser export executed or file inspected. |
| Failed-delivery and proof-upload workflow | NOT TESTED | No file upload or customer-view verification. |
| Manifest preview/import | NOT TESTED | No import or QA records created. |
| Simulated notification history/deduplication | NOT TESTED | No status event generated or UI history inspected. |
| Desktop 1440×900 layout | BLOCKED | Chrome screenshot was not produced. |
| Tablet 1024×768 layout | BLOCKED | Browser viewport unavailable. |
| Mobile 390×844 layout | BLOCKED | Browser viewport unavailable. |
| Browser Console and Network inspection | BLOCKED | No browser DevTools/automation session. |
| Database connectivity | PASS (health endpoint) | Health response reports PostgreSQL connected. Direct read-only count query was not available because the standalone `pg` invocation had no password string in its process environment; it made no writes. |
| QA cleanup and count comparison | NOT APPLICABLE | No QA records were created, so no records were cleaned up. |

### Next steps

1. Run browser acceptance in a supported environment with an already-installed browser automation runner that can launch the installed Chrome, or perform manual Chrome acceptance without changing host security settings.
2. Reuse the existing healthy service at `http://127.0.0.1:3000`; identify its owner before any restart. Do not terminate an unidentified listener.
3. Follow the manual checklist in this document for authentication, Dashboard, Parcels, Dispatcher, Drivers, Customer Tracking, Reports, CSV, failed delivery/proof, manifest import, simulated notifications, and all three viewports.
4. Use uniquely named QA records only after browser access works. Record their IDs, remove only those exact QA records and dependent QA data after verification, and compare counts without resetting or truncating the database.
5. Mark Phase B and Phase C acceptance **NOT ACCEPTED** until the required browser scenarios have actual evidence. Do not begin Phase 9 or deploy.

## S. Playwright Setup Attempt (2026-12-13)

### Inspection

- Node.js: `v22.19.0`; npm: `10.9.3`.
- Existing package manager setup: npm lockfile version 3; Node built-in `node:test` suite under `test/` and `server/test/` (8 test files at inspection).
- Existing project dependencies did not include Playwright, Puppeteer, or Selenium. `package.json` has no `devDependencies`.
- Available disk space on C: was approximately 114.7 GB.
- Installed system browsers: Chrome `158.0.8127.108` and Edge `159.0.4402.55`. No Playwright-managed Chromium version is installed.
- Existing service: `GET http://127.0.0.1:3000/api/health` returned HTTP 200 with status `ok` and database `connected`. Listener enumeration again reported no listener, so no process was restarted or terminated.

### Setup plan and outcome

- Planned non-runtime change: add `@playwright/test` as a development dependency and install its compatible Chromium build into a project-local browser cache; add an isolated Playwright test suite and QA artifacts only after the dependency install succeeded.
- Attempted `npm.cmd install --save-dev @playwright/test`. **BLOCKED** by the environment:

```text
npm error code EACCES
npm error FetchError: request to https://registry.npmjs.org/@playwright%2ftest failed, reason:
npm error   code: 'EACCES'
npm error   errno: 'EACCES'
npm error   type: 'system'
npm error The operation was rejected by your operating system.
npm error Log files were not written due to an error writing to the directory:
C:\Users\minhq\AppData\Local\npm-cache\_logs
```

- No permission escalation, ACL/security changes, alternate registry, or download workaround was attempted.
- Installation did not change `package.json` or `package-lock.json`; timestamps and sizes remained unchanged. `node_modules/@playwright/test` is absent.
- Since the test runner installation failed, Chromium installation and Playwright test creation were not attempted.

### Acceptance status

- Playwright installation: **BLOCKED**.
- Playwright-managed browser installation/version: **NOT INSTALLED**.
- Admin login/logout and protected routes: **NOT TESTED**.
- Dashboard, Parcels, Dispatcher, Drivers, Customer Tracking, Reports and filters: **NOT TESTED**.
- CSV export, failed delivery/proof upload, manifest import, simulated notifications: **NOT TESTED**.
- 1440×900, 1024×768, and 390×844 responsive layouts: **NOT TESTED**.
- Browser console/network failures and screenshots: **NOT TESTED**; no screenshots were produced.
- QA records created: none. Database was not written to; no cleanup was required. Existing checkpoint baseline remains 1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, 0 simulated notifications. No database count query was run in this setup attempt.
- Phase B: **NOT ACCEPTED**. Phase C: **NOT ACCEPTED**.

### Next steps

1. Enable npm registry access and npm-cache write access through the environment administrator’s normal approved process; do not alter machine permissions through this project task.
2. Retry the documented install only after those environment controls allow it: `npm.cmd install --save-dev @playwright/test`.
3. Install the matching Playwright Chromium into a project-local QA cache, then add the isolated browser acceptance suite.
4. Record fresh DB counts, perform only uniquely identified QA scenarios, clean only verified QA rows/dependents, and compare counts after cleanup.
5. Run all browser scenarios and responsive checks, save screenshots, record console/network evidence, then update acceptance status. Do not accept Phases B/C or start Phase 9 before evidence is complete.

## T. Safe Test and Integration Review (2026-12-13)

### Work performed

- Read the current `PROJECT_PROGRESS.md` and `SERVER_README.md`, inspected all 8 existing Node test files, and reviewed the Admin data-loading/parcel/report paths, REST handlers, tracking-token helper, failure projection, manifest import, notification helper, and delivery metrics/migration.
- Ran `npm.cmd test`: **PASS — 49 tests, 0 failures, 0 skips**. These are local unit/contract tests; the run did not perform database writes.
- Read-only service check: `GET /api/health` returned HTTP 200 with `{ "data": { "status": "ok", "database": "connected" } }`.
- No database records were changed, deleted, or counted directly in this review. The last documented baseline remains 1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, and 0 notifications. No new QA data was created.
- No application source or package files were modified. This section is the only change made by this review; all existing worktree modifications remain preserved.

### Existing automated coverage (8 files)

- `server/test/migration-validation.test.js` (6): validates localStorage import shapes, duplicate Tracking IDs/status rejection, rating eligibility/duplicates, missing driver references, role middleware, and malformed input handling. It does not execute the import transaction.
- `server/test/phase-c-security.test.js` (8): token entropy/format, cookie flags/parser, public projection privacy, public-token versus authenticated legacy tracking routes, additive token migration source, customer page separation from localStorage, and protected Admin page source checks.
- `server/test/phase-def-operations.test.js` (10): CSV parser/validation, existing-ID preview with a fake query client, proof file validation, migration source contracts, ETA validation, customer-safe failure projection, UI wiring, and static route/idempotency contracts.
- `server/test/phase-g-integration.test.js` (3): source-level assertions that `/admin` uses API data, parcel CRUD/status/assignment/tracking-link wiring exists, and ratings/events/driver retirement routes are present.
- `test/delivery-metrics.test.js` (2): delayed calculation for overdue active parcels and verified late deliveries; unknown date evidence yields unavailable rather than zero.
- `test/driver-reviews.test.js` (7): local demo rating filtering, average/count, review rendering/escaping, empty feedback/state, unavailable storage handling, duplicate guard, and persistence to the existing localStorage key.
- `test/history-provenance.test.js` (7): inferred-history initialization/idempotence, untrusted legacy timestamps, genuine status events, customer history, report-date timestamp trust, and localStorage-import provenance preview.
- `test/report-date-filters.test.js` (6): verified timestamp trust, inclusive end date, invalid ranges, combined client filters, completed-outcome success-rate denominator, and CSV quoting/formula neutralization.

### Integration consistency findings

- PostgreSQL is the source of truth for the Express Admin origin under `/admin`: its startup client loads `/api/auth/me`, `/api/parcels`, `/api/drivers`, `/api/ratings`, and `/api/notifications`; backend mode starts with empty in-memory lists and skips Admin localStorage reads/writes. The separate Live Server/localStorage demo remains independent and is not synchronized automatically.
- Parcel create API enforces initial `Pending`, generates a 32-byte URL-safe public token, stores it with the parcel, creates an event and simulated notification transactionally, and returns `publicTrackingPath`. Admin edits/status use REST; genuine transition into Delivered sets nullable `delivered_at` and uses the same timestamp for its event. Failed status changes must use the structured failure route.
- Assignment is stored by stable driver profile ID. Assignment/reassignment/unassignment is transactional and records a history event; non-existent drivers are rejected. UI reloads database lists after a successful assignment. Existing tests mostly verify source wiring, not actual requests or database persistence.
- Public tracking looks up the token and projects an allowlist; customer-private phone, driver identity, internal notes, and token are omitted. A real Admin-generated customer URL is available in the create response/UI. Tests cover token generation/projection contracts but do not exercise a live parcel URL end to end.
- Failure API validates the reason, keeps internal notes out of public tracking, stores optional validated proof, and rejects a failed-attempt update for Delivered parcels. Tests cover validators/projection/source contracts, not actual upload/read permissions, transaction rollback, or rendered customer views.
- Manifest import preview checks existing IDs; confirmed import locks parcels and inserts only valid new records, creates registration events, and records imported non-Pending status as a note without inventing a status timestamp. It does not update duplicate/existing parcel rows. Existing history preservation in the separate localStorage migration importer is partly covered by pure validation/provenance tests; actual import persistence/rollback is not covered in this suite.
- Notification insertion is in the parcel-event transaction and uses unique `parcel_event_id`; unchanged status is rejected, preventing a second state event/notification. Current tests assert source/schema contracts, not concurrent or database-backed deduplication.
- Migration 004 has nullable `estimated_delivery_at` and `delivered_at` fields with no backfill. Current dashboard/report client metrics use those fields; records lacking reliable ETA or actual delivery time remain unavailable (`—`) rather than receiving inferred dates. Date filters use verified activity timestamps from the parcel list; actual rendered report/API consistency is not browser-tested.

### Missing test coverage and limitations

- No automated test in the 8-file suite starts an HTTP server and exercises authenticated REST requests against a disposable PostgreSQL test database. The named “integration” test is static source inspection. Transaction commit/rollback, role enforcement over HTTP, uniqueness races, assignment persistence, public tracking against stored tokens, customer rating persistence/duplicate prevention, proof retrieval authorization, manifest imports, notification rows, and SQL report results lack automated DB integration coverage here.
- Report date filtering, KPIs, charts, and CSV helpers are primarily tested by extracting client functions with `vm`; no actual browser download, DOM rendering, network handling, or viewport behavior is covered.
- Delayed-delivery helper tests pass, but current documented legacy data has NULL ETA and NULL `delivered_at`; actual delay counts cannot be calculated for those records. No historical values should be inferred.
- Browser acceptance remains **BLOCKED / NOT TESTED** while approved npm registry and npm-cache access are unavailable. No screenshots or browser Console/Network evidence exist. Phases B and C remain **NOT ACCEPTED**.
- Documentation drift: `SERVER_README.md` still says at line 53 that delayed-delivery calculations await nullable ETA/actual fields, although migration 004 and current code now implement those fields/calculations; a preceding paragraph in the same guide already describes the implemented timing behavior. An earlier checkpoint section labels Phase G unimplemented while later sections record Phase G as implemented. These contradictions were noted, not edited, in this review.

### Exact next steps

1. Obtain approved npm registry access and npm-cache write access; do not bypass security settings. Then install Playwright and its matching browser and create the isolated browser suite.
2. Add a separate backend integration suite using an explicitly disposable test database with a unique test name/guard. Never point it at the current project database; cover actual HTTP authentication, parcel creation/status/assignment, token tracking, failure/proof privacy, manifest non-overwrite/history behavior, notification deduplication, and report SQL.
3. Run browser acceptance across desktop/tablet/mobile with isolated QA records, capture screenshots and Console/Network evidence, and verify before/after counts after deleting only those QA records.
4. Correct the noted README/progress contradictions in a documentation-only change when authorized/appropriate.
5. Keep Phases B/C and browser acceptance unaccepted until actual rendered-browser evidence passes; do not start Phase 9, commit, push, or deploy.

- Additional whitespace check: `git diff --check` returned nonzero while flagging CRLF line endings as trailing whitespace across already-modified `dashboard.js`, `index.html`, and `style.css`. Those files predate this review and were not changed to normalize line endings. Because the checkpoint is untracked in this worktree, Git's tracked diff check does not validate the newly appended checkpoint text.
- Report source detail: the current Admin report page loads `/api/parcels` and calculates its filters/KPIs/chart client-side from that returned list. Backend `/api/reports/summary` currently returns unfiltered overall status totals and completion success rate; it does not accept date/filter parameters or return delayed-delivery metrics. This is a coverage/architecture limitation for larger datasets and server-generated daily reports; no browser or performance behavior was tested.

## U. Playwright Resume Preflight (2026-12-13)

- Re-read the latest checkpoint and `SERVER_README.md`; confirmed project package files are still npm lockfile v3 and `@playwright/test` is absent. No nested `smartcourier-cloud/smartcourier-cloud` repository was used.
- Rechecked Node.js `v22.19.0`, npm `10.9.3`, existing tests, worktree status, port 3000 and app health. `GET /api/health` returned HTTP 200 and reported PostgreSQL connected. Windows listener enumeration still reported no listener, so no server was started, restarted, or terminated.
- The pasted continuation says npm registry ping and cache write now succeed. This was not true in the current tool environment: `npm.cmd ping --verbose` reported inability to create/read `C:\Users\minhq\AppData\Local\npm-cache` (`EPERM`) and the npm registry request failed with `EACCES` on attempts 1 and 2. The non-mutating ping was stopped after it continued retrying. No separate cache-write probe was performed because npm itself reported it could not create the cache directory.
- Per the instruction to stop when registry/cache access is blocked, `npm.cmd install --save-dev @playwright/test` and `npx.cmd playwright install chromium` were **not attempted**. No alternate registry/download route or permission change was used. `package.json`, `package-lock.json`, application sources, browser settings and database are unchanged.
- Playwright browser tests, scenarios 1–3, screenshots, browser Console/Network evidence and viewport checks remain **BLOCKED / NOT TESTED**. No QA records were created. Last verified existing-suite result remains **49/49 PASS** from Section T. Phases B and C remain **NOT ACCEPTED**.

### Resume requirement

1. Make the already-approved npm registry endpoint and npm cache directory accessible to the current project execution environment through its normal approved configuration.
2. Confirm `npm.cmd ping --verbose` returns HTTP 200/PONG and a cache write succeeds in that same environment.
3. Then run the approved `npm.cmd install --save-dev @playwright/test` and `npx.cmd playwright install chromium`; stop and record any new error.
4. Continue with isolated browser QA only after installation succeeds. Preserve the two existing parcels and never target this development database with destructive integration tests.

## V. Playwright Browser Acceptance Resume (2026-12-13)

### Preflight

- Read this checkpoint and `SERVER_README.md`; inspected `package.json`, `package-lock.json`, test tree, server routes/configuration, and Git status. No nested repository was used.
- `@playwright/test` is present at version `1.66.0`; `npx.cmd playwright --version` returned `Version 1.66.0`. Node `v22.19.0`, npm `10.9.3`.
- The installed Playwright package resolves Chromium revision `1259`, but the required browser executable is unavailable to this execution environment. `fs.existsSync` returned false for the resolved path `C:\Users\minhq\AppData\Local\ms-playwright\chromium-1259\chrome-win64\chrome.exe`. Playwright Test itself fails before launch because `C:\Users\minhq\AppData\Local\ms-playwright\chromium_headless_shell-1259\chrome-headless-shell-win64\chrome-headless-shell.exe` does not exist/is not accessible here. No browser installation was attempted.
- Existing Express service was reused; `/api/health` returned HTTP 200 and PostgreSQL connected. Listener enumeration returned no listener, so no existing process was terminated or restarted.
- Read-only database check found current DB `smartcourier`, `CREATEDB=false`; counts were 1 user, 2 parcels, 0 drivers, 0 ratings, 0 proofs, 0 notifications. Thus no isolated database could be provisioned using the configured role, and writes to this database were prohibited.

### Tests added and run

- Added `playwright.acceptance.config.cjs` and `tests/browser/readonly.acceptance.spec.cjs`.
- The suite defines read-only tests for Admin login/logout and route protection, six-module navigation at 1440×900 / 1024×768 / 390×844, responsive overflow and mobile Escape behavior, and public tracking of an existing parcel in a cookie-free browser context.
- Three data-writing scenario cases are explicitly skipped at discovery time until a disposable QA database is available: parcel/status/assignment/notification; failure/proof/privacy/report; manifest preview/import/history/tracking.
- `node --check playwright.acceptance.config.cjs` and `node --check tests/browser/readonly.acceptance.spec.cjs`: **PASS**.
- `npx.cmd playwright test --config=playwright.acceptance.config.cjs`: **5 BLOCKED before browser launch** because the Playwright-managed Chromium/headless-shell executable is missing or inaccessible; **3 SKIPPED** for the database-safety gate. No page was opened, so no application-flow assertion executed.

### Acceptance status and data safety

| Area | Result | Evidence |
|---|---|---|
| Playwright Test package | PASS | Version 1.66.0 resolves locally. |
| Playwright Chromium executable | BLOCKED | Expected revision 1259 executables unavailable to this process. |
| Admin login/logout and protected routes | BLOCKED | Browser launch failed before test body. |
| Dashboard and six-module navigation | BLOCKED | Browser launch failed before test body. |
| Public tracking link | BLOCKED | Browser launch failed before test body. |
| Scenario 1 parcel/status/assignment/notification | SKIPPED | No isolated QA database; current DB writes prohibited. |
| Scenario 2 failure/proof/customer-safe/report | SKIPPED | No isolated QA database; current DB writes prohibited. |
| Scenario 3 manifest/history/tracking links | SKIPPED | No isolated QA database; current DB writes prohibited. |
| Desktop/tablet/mobile layout | BLOCKED | No browser launch or viewport inspection. |
| Browser console, failed requests, HTTP errors | NOT TESTED | No page loaded. |
| Screenshots | NOT CAPTURED | Screenshot output directory was not created. Playwright error contexts are under `qa-artifacts/playwright-acceptance-20261213/test-results/`. |
| Database after attempt | PASS (unchanged) | Read-only after-check returned the same counts and parcel/history fingerprint: `78fa95358d69c3eac87758d465f47833`. No QA records or writes occurred. |
| Existing two parcels | PASS (preserved) | Count remains 2; status/history fingerprint matches preflight. |

### Limitations and next steps

1. The Playwright package is installed, but this executor cannot see/use the expected Chromium revision in the user AppData browser cache. Have the environment administrator make that already-installed browser cache executable/readable to the Playwright execution sandbox through approved configuration; do not change Windows ACLs or install another browser from this task.
2. Provide a separately provisioned, disposable PostgreSQL QA database and connection string. The configured development role has no `CREATEDB` privilege. Do not point write scenarios at `smartcourier`.
3. Rerun the read-only browser tests and capture screenshots/diagnostics once Chromium is available. Then enable and run scenarios 1–3 only against the verified disposable DB; compare counts and clean only positively identified QA records.
4. Browser acceptance remains **BLOCKED / NOT TESTED**. Phases B and C remain **NOT ACCEPTED**.

## W. Project-local Playwright Chromium Read-only Run (2026-12-13)

### Browser configuration and run

- Updated `playwright.acceptance.config.cjs` to set `PLAYWRIGHT_BROWSERS_PATH` to the absolute project-relative `.playwright-browsers` directory before Playwright config initialization. The command also set the same variable for the test process.
- Verified Playwright Test `1.66.0`; project-local revision `chromium-1259` and `chromium_headless_shell-1259` exist. The `chrome-win64` binary is version `160.0.8195.19`; the matching headless shell reports `Google Chrome for Testing 160.0.8195.19`.
- Reused the existing Express server; health returned HTTP 200 with PostgreSQL connected. No process was started or stopped.
- Ran only the five read-only tests with `--grep-invert 'Scenario [123]:'`. The three database-writing logistics scenarios were excluded. The read-only tests exercised protected-route redirect, Admin login/logout, all six module navigation targets, desktop/tablet/mobile viewport checks, mobile Escape/focus behavior, and an existing public tracking link in a cookie-free context.
- The workflow and layout assertions before diagnostics completed successfully, including navigation, public tracking, and page-level overflow checks. The suite reports **5 failed at the final console/network-clean assertion** because external page resources were blocked; therefore the suite is not an overall PASS and the visual/layout acceptance is not accepted.

### Console, network, and screenshot evidence

- Browser uncaught page errors: **0**. HTTP error responses: **0**.
- Resource failures were `net::ERR_NETWORK_ACCESS_DENIED`, repeatedly across the five browser contexts:
  - `https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css`
  - `https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css`
  - `https://cdn.jsdelivr.net/npm/chart.js`
  - `https://fonts.googleapis.com/css2`
- Console resource-error counts by test: Admin route/login/logout 16; desktop 7; tablet 7; mobile 7; public tracking 13. Failed requests were the same four external resource families; there were no failed same-origin API requests or HTTP 4xx/5xx responses.
- Screenshots captured (tables masked on Admin screenshots to avoid exposing parcel/customer details):
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-dashboard-desktop.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-dashboard-tablet.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-dashboard-mobile.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-reports-desktop.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-reports-tablet.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/admin-reports-mobile.png`
  - `qa-artifacts/playwright-acceptance-20261213/screenshots/customer-tracking-public-empty-state.png`
- Redacted per-test diagnostics with origins/paths are in `qa-artifacts/playwright-acceptance-20261213/diagnostics/`. No token or credential values are included. The screenshots show degraded styling: with Bootstrap unavailable, Dashboard metric cards stack vertically at desktop and Bootstrap icons/Inter font/Chart.js are unavailable. They are evidence of the restricted-network render, not an approved visual state.

### Database safety and status

- Read-only before/after checks matched exactly: users 1, parcels 2, drivers 0, ratings 0, proofs 0, notifications 0; parcel/history fingerprint `78fa95358d69c3eac87758d465f47833` both times.
- No QA records were created and no cleanup was required. No database writes, source business-logic changes, package changes, commit, push, or deployment occurred.
- Scenarios 1–3 write workflows remain **NOT TESTED / BLOCKED** until a separate disposable PostgreSQL database is supplied. The configured development role has no `CREATEDB` privilege.
- Browser execution is now available, but acceptance remains **BLOCKED** by external asset network policy. Phases B and C remain **NOT ACCEPTED**.

### Next steps

1. Allow the browser execution environment to fetch the existing approved CDN/font assets (`cdn.jsdelivr.net` and `fonts.googleapis.com`) through the normal network policy, then rerun the same five read-only tests and review fresh screenshots.
2. Provide a separately provisioned disposable QA database/connection for Scenarios 1–3; never write these scenarios to the current `smartcourier` database.
3. After all scenarios pass with screenshots, zero unexpected console/page/API errors, and verified QA cleanup counts, update acceptance status. Do not mark Phases B/C accepted before then.

## X. Master Final Completion Audit and Phase 1 — Driver Portal (2026-12-14)

### Repository state and safety

- Audited the root repository on branch `main`. Before this work the only changed tracked file was `manifest-template.csv`; its three `SC-QA-20261214-*` rows and blank row are pre-existing user edits. They were inspected and left untouched.
- No package manifest/lockfile, environment file, database migration, or database record was modified. No commit, push, or deployment occurred.
- Read-only database snapshot before and after route smoke checks was unchanged: database `smartcourier`, role `smartcourier_app`, users 1, parcels 6, drivers 3, ratings 0, proofs 1, simulated notifications 12. The database was not used for QA writes.
- Port 3000 was free before smoke testing. This task started the existing project with `npm.cmd start`, verified routes, then stopped only that process.

### Source-verified eight-phase status and gaps

| Workstream | Current source finding | Status |
|---|---|---|
| Existing Admin/Customer foundation and required scenarios | Express/PostgreSQL API, protected Admin SPA, token tracking, failure/proof, manifest import, simulated notifications, ETA/delivered-time reporting, and existing business modules are present. Historical implementation does not equal acceptance. | Implemented in source; browser/DB acceptance incomplete. |
| Phase 1 — Driver workflow | No separate Driver UI existed. Added a role-gated login and portal, own assigned parcel list, own submitted-status history, forward status controls, failed-attempt reason/customer note/optional proof, and Admin account provisioning from Driver Management. Driver cannot access internal notes or proof-download API. | Source implemented; isolated end-to-end write tests BLOCKED pending QA DB. |
| Phase 2 — Dispatcher freshness | No polling, SSE, or WebSocket mechanism exists in `dashboard.js`. Existing board refresh occurs through user navigation/actions. | GAP — not implemented. |
| Phase 3 — weak/offline network | No IndexedDB/local durable pending queue, online retry handler, explicit sync states, or request idempotency key exists. Current driver requests are immediate fetches; status is refreshed only after a successful response. | GAP — not implemented. |
| Phase 4 — notification reliability | Status event and simulated notification are written within the same transaction; `simulated_notifications.parcel_event_id` is UNIQUE and insertion uses `ON CONFLICT DO NOTHING`. Same-state status writes are rejected. No durable client request key exists, so this does not prove retry idempotency under arbitrary reconnect/replay or concurrent request tests. | Partially implemented; database-backed concurrency/idempotency tests remain. |
| Phase 5 — public tracking scalability | Public token lookup has a unique partial index; event history has a `(parcel_id, occurred_at, id)` index; endpoint rate limiting is in-memory at 40 requests per 15 minutes per process and lookup uses two sequential queries. No load test or latency distribution is present. | Security/index foundations present; performance NOT TESTED. |
| Phase 6 — browser acceptance | Playwright Test 1.66 and project-local Chromium are available. The latest five read-only tests reached the UI assertions but failed their final diagnostics because Bootstrap, Icons, Chart.js, and Inter CDN requests returned `ERR_NETWORK_ACCESS_DENIED`. No write scenarios can target the current database. | Browser acceptance BLOCKED; Phases B/C remain NOT ACCEPTED. |
| Phase 7 — external assets | `index.html`, `admin-login.html`, and `customer-tracking.html` reference Bootstrap CSS 5.3.3 and Bootstrap Icons 1.11.3 on jsDelivr; `index.html` references unpinned `chart.js`; `style.css` imports Inter weights 400/500/600/700/800 from Google Fonts. No matching `vendor/` or `node_modules/` assets exist. | Confirmed browser-reliability gap. Local asset acquisition needs approval because assets/packages are absent and the current browser network policy blocks the hosts. |
| Phase 8 — regression | The existing suite is mostly pure helper/source-contract tests. No live write test is run against a disposable DB; browser tests include five read-only cases and three skipped write scenarios. | Regression baseline 54/54 Node tests passes; full professor scenarios NOT ACCEPTED. |

### Phase 1 files and behavior implemented

- Added `driver-login.html`, `driver-login.css`, `driver-login.js`; successful login accepts only role `driver` and redirects to `/driver`.
- Added `driver.html`, `driver.css`, `driver.js`; the page renders assigned active parcels and status events submitted by the current driver account, supports Out for Delivery → Delivered progression, allows a failed attempt with structured reason/customer-safe note/optional validated proof, and refreshes only after server response. No route/GPS order or ETA is fabricated.
- Updated `server/index.js` with public driver login asset routes, a login route, and a server-side `/driver` role gate.
- Updated `server/routes/api.js`: added `GET /api/driver/history` scoped to the authenticated user’s own events; permitted the failure route for drivers only after locking and verifying parcel assignment; rejected driver-supplied internal notes; left proof retrieval restricted to Admin/Dispatcher; restricted driver status changes to forward transitions on parcels locked by assigned driver ID. No schema change/migration is required.
- Updated Admin Driver Management in `index.html` and `dashboard.js` to allow Admins to create a driver login bound to an existing profile with the existing `POST /api/users` route and minimum 12-character password rule.
- Updated `SERVER_README.md`; added `server/test/phase-driver-portal.test.js` with source/route contract coverage.

### Tests performed

- Baseline before Phase 1 edits: `npm.cmd test` — 49/49 PASS.
- After implementation: `npm.cmd test` — 54/54 PASS (5 added Driver Portal contract tests).
- `node --check` across all 174 JavaScript files outside `node_modules` and QA artifacts — 174 PASS, 0 errors.
- `git diff --check` with `core.whitespace=cr-at-eol` — PASS. Default Git whitespace check treats the repository’s CRLF lines as trailing whitespace; no line-ending normalization was performed.
- Read-only HTTP smoke after starting local server: `/api/health` 200/database connected; `/driver/login` 200; unauthenticated `/driver` 302 to `/driver/login`; `/driver.js`, `/driver.css`, `/driver-login.js` 200; unauthenticated `/api/driver/history` 401. Existing Admin login returned 200 and Admin session opening `/driver` returned 403. Server stopped after checks.
- Database count snapshot before/after the read-only smoke matched exactly (see above). No QA data was added or cleaned up.
- Browser visual acceptance of new screens, login as a driver, assignment isolation over real HTTP, status writes, failure/proof, and driver history persistence remain NOT TESTED. The current database has no QA isolation and was not written to. A separate disposable QA database is available from the user but its connection has not yet been configured in the test environment.

### Exact next steps and approval gates

1. Configure the separate disposable QA database connection for the test process (prefer the ignored `.env.qa` or a process-scoped `DATABASE_URL`; do not put credentials in chat or commit them). Verify database name/role and empty/known QA counts before any writes. Keep the current `smartcourier` database untouched.
2. Complete Phase 1 browser/API acceptance against QA: provision one QA driver login and assigned QA parcel; test sign-in, only-own-parcel filtering, forward status, failed reason/customer note/proof, Admin-only proof retrieval, other-driver denial, history after reload, and cleanup only of positively identified QA rows with before/after counts. Do not start Phase 2 until this has no unresolved regression.
3. Phase 2 plan: add bounded Dispatcher polling (target interval below 30 seconds, pause hidden tab, avoid overlap, retain last good render on network error), then use two sessions and measure update latency.
4. Phase 3 plan: design a durable IndexedDB pending-update queue plus additive event idempotency constraint; verify payload/key conflicts, retry, reload, offline/online transitions, and duplicate-notification prevention on QA before proceeding.
5. Phase 4 plan: add database-backed concurrency/rollback/retry tests for event and notification atomicity; preserve SIMULATED-only behavior.
6. Phase 5 plan: create a no-new-dependency Node HTTP load harness if it can safely target the QA DB/server; measure concurrency, RPS, average/p95/p99, errors, and status distribution. Do not test against the current development database or invent a target.
7. Before Phase 6 full acceptance, approve local asset acquisition. Exact existing dependencies to preserve: Bootstrap 5.3.3, Bootstrap Icons 1.11.3, Chart.js currently unpinned (pin an exact version only after approval), Inter requested weights 400/500/600/700/800. Recommended vendor paths: `vendor/bootstrap/5.3.3/`, `vendor/bootstrap-icons/1.11.3/`, `vendor/chart.js/<approved-version>/`, and `vendor/inter/`. Required sources: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css`, `https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css`, current `https://cdn.jsdelivr.net/npm/chart.js`, and `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap`. Do not install/download until approved access and license notice handling are confirmed.
8. After assets are local and loaded, rerun Desktop 1440×900, Tablet 1024×768, and Mobile 390×844 Browser acceptance and collect screenshots, Console/Network errors, then complete Phases 6–8 and update every professor criterion with evidence-backed PASS/FAIL/BLOCKED/NOT TESTED.

No later phase is marked complete by this audit. No commit, push, deployment, destructive migration, or write against the current database occurred.

## Y. QA database isolation and local vendor asset continuation (2026-12-14)

### Scope and starting state

- Read the supplied master prompt, this checkpoint, `SERVER_README.md`, `package.json`, `.gitignore`, `.env.example`, database connection/migration code, Express static routes/CSP, relevant HTML/CSS, and existing tests before editing.
- The supplied attachment ends during Phase B8 after “Run the existing test suite”; any later requirements in that pasted document were unavailable.
- Existing project edits were preserved, including the pre-existing user edit to `manifest-template.csv`. No database record, existing environment file, or local asset was overwritten.
- Current user-provided disposable QA connection is not yet present in the workspace. `.env.qa` did not exist at inspection time. `.gitignore` already ignores `.env.*`; `git check-ignore` previously confirmed `.env.qa` would be ignored.

### Task A — QA database audit and guarded commands

- The application reads only `DATABASE_URL` in `server/db/pool.js`. The normal migration and server startup load `.env`; the migration runner also assigns missing public tracking tokens after applying migrations, so it must never run against the development DB for these tests.
- Existing migration SQL is additive, but the migration runner has the token assignment side effect above. QA must be an explicitly separate, empty/known database before migration.
- The local development connection uses database `smartcourier` and role `smartcourier_app`; inspection found the role lacks `CREATEDB` and superuser rights. No QA DB was created and no migration was run.
- Added `server/scripts/qa-env.js`, which requires `.env.qa` itself to define `DATABASE_URL`, validates PostgreSQL protocol and the exact database name `smartcourier_qa`, checks it is not the development database name, and only then sets the QA connection in-process. It never prints connection credentials and never falls back to the parent environment or `.env`.
- Added `server/scripts/qa-migrate.js` and `server/scripts/run-qa-suite.js`, with `db:qa:migrate` and `test:qa` package scripts. Both stop before database activity if `.env.qa` is missing or invalid. No `db:qa:create` command is provided because the current DB role lacks permission and a privileged create command would be unsafe without an approved administrator connection.
- Added four pure validation tests in `server/test/qa-env.test.js` for missing connection, wrong/development database rejection, and credential-safe output.
- Current barrier: provide the dedicated QA connection by creating the ignored local `.env.qa` file (do not send its secret in chat) with `DATABASE_URL=postgresql://.../smartcourier_qa` and optional `DB_SSL=false|true`, or provide a secure workspace-managed secret mechanism. If the database does not exist, the PostgreSQL administrator must provision `smartcourier_qa` and grant a dedicated QA role access; the project will not alter service privileges.
- Database-backed driver acceptance, QA migration, seed creation, and cleanup are BLOCKED. The existing development database was not used for writes.

### Task B — runtime asset inventory and acquisition status

| Asset | Current reference/version | Active root-project usage | License handling |
|---|---|---|---|
| Bootstrap CSS | `https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css` (5.3.3) | `index.html`, `admin-login.html`, `customer-tracking.html`, `driver.html`, `driver-login.html`, `components-preview.html` | Preserve upstream MIT license notice. |
| Bootstrap Icons CSS/font | `https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css` (1.11.3), associated WOFF2/WOFF font files | Same six HTML pages | Preserve upstream MIT license notice and font files referenced by the CSS. |
| Chart.js | `https://cdn.jsdelivr.net/npm/chart.js` (unversioned in current HTML; historical resolved version cannot be established) | `index.html`; `dashboard.js` initializes Dashboard/Reports charts | Proposed compatible local pin: 4.6.3, current upstream package version observed in official repository audit; include MIT notice. This requires installing/replacing an unpinned runtime source and is not asserted to be the previously resolved version. |
| Inter | `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap` | `style.css`, shared by the six pages | SIL Open Font License 1.1; keep OFL and copyright notice with the selected font files. |

- No Bootstrap JavaScript is referenced or needed by current markup; no Bootstrap JS file is included in this migration plan.
- Express currently serves explicit project files and does not expose a general `/assets` static path. Its CSP still permits the CDN/font hosts. Neither was changed because the vendor files could not be obtained and adding references to absent files would break the UI.
- Expected local locations if ordinary approved network access is restored: `assets/vendor/bootstrap/5.3.3/css/bootstrap.min.css`; `assets/vendor/bootstrap-icons/1.11.3/font/bootstrap-icons.min.css` and its referenced font files; `assets/vendor/chart.js/4.6.3/chart.umd.min.js`; `assets/vendor/inter/InterVariable.woff2` plus OFL/copyright. Express should serve `/assets` only after those files are present and verified.
- Normal `Invoke-WebRequest -Method Head` probes to jsDelivr (Bootstrap, Icons, Chart.js) and Google Fonts all failed with “Unable to connect to the remote server.” Per instruction, no alternative download route or network/security bypass was attempted. No asset files or frontend references were changed.
- The separate nested `smartcourier-cloud/` checkout is not served by the active root Express project; it was not modified.

### Verification performed in this continuation

| Check | Status | Evidence/result |
|---|---|---|
| `npm.cmd test` | PASS | 58/58 tests passed, including the four new QA-configuration guards. An initial run exposed that the QA runner filename was auto-discovered as a test; the runner was renamed to `run-qa-suite.js`, then the complete suite passed. |
| `node --check` on QA helper, migration wrapper, test runner, and QA config tests | PASS | All four JavaScript syntax checks passed. |
| `npm.cmd run db:qa:migrate` without `.env.qa` | BLOCKED safely | Exited before connecting: “Missing .env.qa”. No fallback to `.env`, DB connection, migration, or record write occurred. |
| `npm.cmd run test:qa` without `.env.qa` | BLOCKED safely | Exited before running the suite/connecting: “Missing .env.qa”. No fallback or DB write occurred. |
| External asset reachability via normal HEAD requests | BLOCKED | All four origins returned unable-to-connect errors. No assets were downloaded. |
| Express local vendor asset HTTP checks / browser pages / viewports | NOT TESTED | No local vendor files exist, so no local routes were added and browser verification was not meaningful. |
| QA database existence, migration, role permissions, before/after table counts, Driver Portal workflows | BLOCKED | A separate connection/database has not been configured in `.env.qa`; current dev role is not privileged enough to provision one. |
| Development database writes | PASS (none performed) | No command in this continuation connected for writes; QA wrappers refused before connection. |
| `git diff --check` for newly staged source changes | PASS | No diagnostics for `package.json`, QA scripts, or QA tests. Existing user-edited `manifest-template.csv` was not touched. |

### Files changed in this continuation

- Modified `package.json` to add guarded `db:qa:migrate` and `test:qa` scripts.
- Added `server/scripts/qa-env.js`, `server/scripts/qa-migrate.js`, and `server/scripts/run-qa-suite.js`.
- Added `server/test/qa-env.test.js`.
- Appended this checkpoint section to `PROJECT_PROGRESS.md`.
- No asset files were created; no frontend HTML/CSS, Express static configuration, CSP, database schema, database data, `.env`, `.env.qa`, or package lock were changed.

### Exact next steps

1. Provision an isolated `smartcourier_qa` PostgreSQL database and dedicated least-privilege QA user using an approved admin connection; do not reuse the development role. Place the connection in the ignored `.env.qa` locally and verify its database identity/counts before migrations. Do not send secrets in chat.
2. Run `npm.cmd run db:qa:migrate`, confirm migrations/tables/indexes, and record QA database identity and baseline counts. Run `npm.cmd run test:qa`; then implement/run isolated DB-backed Driver Portal workflow tests and clean only uniquely identified QA rows after identity/count checks.
3. Restore ordinary approved outbound access to the official asset sources (or ask the workspace administrator to enable standard access). Retry only the exact official URLs listed above once ordinary access is confirmed. Verify file signatures, exact versions, and license files before editing references.
4. Once assets exist, update the six root HTML references and `style.css`, add Express static asset serving and tighten CSP to same-origin, then run direct HTTP checks, the existing suite, and Playwright browser checks at 1440×900, 1024×768, and 390×844.
5. Keep all browser and DB-backed acceptance marked BLOCKED/NOT TESTED until those checks actually run. Phases B/C are not accepted. Do not commit, push, or deploy.

## Z. PostgreSQL authorization and safe browser preflight (2026-12-14)

### Environment and database authorization inspection

- PostgreSQL 18 is installed under `C:\Program Files\PostgreSQL\18`; `psql.exe`, `pg_isready.exe`, `pg_ctl.exe`, `initdb.exe`, and `createdb.exe` are present. The Windows service `postgresql-x64-18` reports Running/Automatic. `pg_isready` reports `127.0.0.1:5432` accepting connections.
- pgAdmin 4 is installed at `C:\Program Files\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe`; no pgAdmin process was running. Its presence does not provide an authenticated administrator session. No `PG*` credentials were present in the execution environment; `.pgpass` and `.env.qa` were absent. The configured development database URL points to the application connection (password was not read out or logged).
- Sanitized `.env` metadata: database `smartcourier`, host `127.0.0.1`, port `5432`, role `smartcourier_app`; no password/token was displayed. A read-only query verified `rolsuper=false`, `rolcreatedb=false`, and `smartcourier_qa` does not exist. A `Get-CimInstance` attempt to read Windows service command metadata returned Access Denied; no permission changes were attempted.
- Result: there is no already available authorized administrator connection in this execution environment. Do not attempt database creation through `smartcourier_app`. No role, database, schema, or database record was changed.

### Safe read-only browser checks

- The project-local browser exists at `.playwright-browsers/chromium-1259/chrome-win64/chrome.exe`; the project Playwright config already sets `PLAYWRIGHT_BROWSERS_PATH` to `.playwright-browsers`, so no configuration change was needed. Actual launched browser version: Chromium `160.0.8195.19`.
- Port 3000 was free. Started the existing project with `npm.cmd start`; `/api/health` returned `status=ok`, `database=connected`. The server process started for these checks was stopped afterward.
- A Playwright script ran in-memory without writing screenshots/artifacts or modifying parcel data. Protected Admin route redirect, Admin sign-in, navigation through Dashboard, Parcels, Dispatcher, Drivers, Customer Tracking, and Reports, and an existing public tracking link all passed. Navigation DOM visibility and measured page overflow checks passed at 1440×900, 1024×768, and 390×844. These are degraded-render checks only, not styled visual acceptance.
- Browser Console/Network: Bootstrap 5.3.3 CSS, Bootstrap Icons 1.11.3 CSS, Chart.js, and Google Fonts Inter requests returned `net::ERR_NETWORK_ACCESS_DENIED`. Console also reported `/favicon.ico` 404. No uncaught page errors occurred; no same-origin HTTP errors were captured by the page response listener. No screenshots were produced so existing screenshots were preserved.
- A first harness attempt in Windows Temp hit `EPERM` while Node resolved the script under `C:\Users\minhq\AppData`; its one uniquely named temporary script was removed after a narrowly scoped cleanup request. The successful browser harness ran from the project workspace and removed its temporary project file. No permissions or security settings were changed.
- The Admin login endpoint was source-inspected and performs a user `SELECT` and password verification only; no parcel, driver, rating, proof, or notification write workflow was invoked. The current development database was not modified.

### Manual action needed and next steps

1. Open pgAdmin 4 from Windows Start. Use an already known PostgreSQL administrator account (usually the `postgres` account created during installation). If you do not know its password, ask the person who installed PostgreSQL or your administrator to provision the QA database; do not change/reset the existing database or paste passwords into chat.
2. In pgAdmin, connect to the local PostgreSQL 18 server as an administrator. Create a login role named `smartcourier_qa_app` with LOGIN and a new password. Do not grant it SUPERUSER or CREATEDB. Then create database `smartcourier_qa` with owner `smartcourier_qa_app`. These actions add only the isolated QA database and role; do not edit `smartcourier`.
3. In the project root, create the already Git-ignored `.env.qa` containing `DATABASE_URL=postgresql://smartcourier_qa_app:<URL-encoded-password>@127.0.0.1:5432/smartcourier_qa` and `DB_SSL=false`. Keep the password local. Do not commit the file.
4. Tell Codex that provisioning is complete (do not send the password). Codex can then verify QA identity/empty baseline, run guarded `npm.cmd run db:qa:migrate`, and perform uniquely identified write tests only against `smartcourier_qa`.
5. Browser route/navigation tests can be repeated after local vendor assets are available. External asset downloads remain blocked by network access; no alternate route was used. Phases B/C and visual/browser acceptance remain NOT ACCEPTED.

### Changes and verification in this continuation

- Only `PROJECT_PROGRESS.md` was modified in this continuation. Existing uncommitted project files and `manifest-template.csv` were preserved. No dependency, permission, database, deployment, commit, or push change occurred.
- Read-only DB authorization query: PASS; confirms app role is not an administrator and QA database is absent.
- Local app health and browser route/navigation checks: PASS as specified above; visual styling: BLOCKED by external assets.
- No screenshots or test data were written. QA database-backed scenarios remain BLOCKED pending manual provisioning.

## AA. Read-only PostgreSQL administrator recovery investigation (2026-12-14)

### Installation and configuration

- Windows service: `postgresql-x64-18`, display name `postgresql-x64-18 - PostgreSQL Server 18`, Automatic start, currently Running.
- Service account: `NT AUTHORITY\NetworkService`.
- Executable/service command: `C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe runservice -N postgresql-x64-18 -D C:\ProgramData\PostgreSQL\18\data -w`.
- Data directory: `C:\ProgramData\PostgreSQL\18\data`.
- Configuration files: `postgresql.conf`, `pg_hba.conf`, and `pg_ident.conf` in that data directory. Read-only inspection confirmed all three exist. `postgresql.conf` sets port 5432 and `listen_addresses='*'`.
- Authentication rules in `pg_hba.conf`: local socket, IPv4 loopback `127.0.0.1/32`, IPv6 loopback `::1/128`, and local/loopback replication rules all use `scram-sha-256`. No `trust`, `password`, or `md5` rule was found in active rules. The host rules inspected are loopback-only despite the listener binding to all interfaces. The file was not changed.

### Roles, existing admin access, and installation logs

- A read-only role query found one administrative role: `postgres` (`SUPERUSER`, `CREATEDB`, and `CREATEROLE`). `smartcourier_app` is not a member of it and remains `NOSUPERUSER`, `NOCREATEDB`, and `NOCREATEROLE`.
- No usable administrator connection was found in this execution environment. The project `.env` configures only the app role for the development DB; no `PG*` credential environment variables or `.pgpass` file are available. pgAdmin 4 is installed, but no pgAdmin process/session was running. The Codex sandbox could not inspect the Windows user's separate pgAdmin profile. No attempt was made to guess or reset a password.
- `C:\Program Files\PostgreSQL\18\installation_summary.log` confirms the installation directory, data directory, service name, and bootstrap superuser name `postgres`. It did not provide a usable administrator credential. Passwords/secrets were not output.
- A Windows service metadata query through CIM was denied by the sandbox; `sc.exe qc` provided the service path/account without changing service settings.

### Backup capability assessment (no backup performed)

- PostgreSQL `pg_dump` 18.7 is installed.
- Read-only grants show the application role can connect to `smartcourier`, has `USAGE` on `public`, has SELECT on all 8 application tables and both sequences, and there are no row-level-security tables. This indicates a database-level logical dump should be possible using the current connection without granting privileges.
- No `pg_dump` was run and no backup file was created. A per-database dump would not include cluster-global role credentials/definitions. Backup destination and retention still need an approved secure location.

### Recovery recommendation and constraints

- First ask the person who installed PostgreSQL or a Windows/PostgreSQL administrator to use the existing `postgres` administrator account and provision the isolated `smartcourier_qa` database plus a least-privilege QA login. No development DB change is required for this.
- If that administrator cannot recover the existing credential, the supported fallback is a planned, local-only password recovery performed by a Windows administrator. It may require a temporary local authentication-rule change and PostgreSQL service restart, followed immediately by restoring SCRAM authentication and verifying it. This is only a recommendation for a later, separately approved operation; no recovery step was performed here.
- No password, HBA setting, service state, role, database, or project file other than this appended checkpoint section was changed. No database backup was performed.

## AB. Delivery workflow and Driver Management fixes (2026-12-14)

### Implemented

- Added a shared delivery workflow definition: `Pending → In Transit → Out for Delivery → Delivered`; a failed attempt may be recorded only from `Out for Delivery`. A Failed parcel cannot be reopened through an ordinary status edit. An explicit redelivery endpoint starts a new attempt at `In Transit` and retains the prior event history and failure fields.
- Backend parcel edits and Driver status updates now reject skipped/backward transitions; repeated status values do not create another status event. New parcels and manifest imports continue to begin at Pending.
- Driver Portal actions now match the workflow: start delivery only from In Transit, mark delivered or record failure only from Out for Delivery, and explicitly start redelivery from Failed. Admin parcel and driver-task controls use the same next-stage rules. In Transit has its own consistent status label/style and is included in the report status chart.
- Customer tracking now displays the separate In Transit and Out for Delivery milestones. Failed is shown in place of Delivered when current. The public allowlist can show the latest customer-safe failure reason/note/date after a redelivery has begun; private internal failure notes remain excluded.
- Missing local demo history now infers the In Transit milestone before Out for Delivery/terminal states without inventing timestamps. Existing saved history and database sequences were not rewritten. Driver creation/edit API validation requires a name and phone; phone format is validated.
- Added the additive `005_delivery_workflow.sql` migration for the In Transit enum value. It has **not** been applied to the development database. Apply it through the approved migration process before testing or writing the new enum value.

### Files changed for this task

- Modified: `dashboard.js`, `driver.js`, `customer-tracking.js`, `customer-tracking.css`, `style.css`, `index.html`, `server/routes/api.js`, `SERVER_README.md`, and `test/history-provenance.test.js`.
- Added: `server/lib/delivery-workflow.js`, `server/db/migrations/005_delivery_workflow.sql`, and `server/test/delivery-workflow.test.js`.
- Updated stale assertions in `server/test/phase-driver-portal.test.js` to assert the new required workflow. Other uncommitted files from prior work were preserved.

### Verification

| Check | Status | Result |
|---|---|---|
| `npm.cmd test` | PASS | 64/64 automated tests passed, including workflow transitions, explicit redelivery, failure gating, customer-safe failure projection, inferred history, and driver role behavior. |
| JavaScript syntax checks | PASS | `dashboard.js`, `driver.js`, `customer-tracking.js`, `server/routes/api.js`, `server/lib/delivery-workflow.js`, and modified/new workflow tests passed `node --check`. |
| `git diff --check` | PASS | No whitespace errors; Git emitted only existing LF/CRLF normalization notices. |
| Existing DB migration/data checks | NOT TESTED | No migration was run and no database records were changed. The isolated QA database is still unavailable. |
| Browser UI and end-to-end status workflows | NOT TESTED | Requires browser acceptance and a dedicated QA database; local visual assets are also still blocked as noted above. |

### Existing-data limitation and next steps

- Read-only inspection found legacy histories with repeated or out-of-order statuses. They were left unchanged because the correct event sequence/timestamps cannot be reliably inferred. New API writes are constrained; historical audit/correction remains a separate review.
- The development database still has the old enum until migration 005 is applied. Do not exercise writes that use `In Transit` before the migration succeeds.
- Next: provision/authorize isolated `smartcourier_qa`; apply migrations there; test the full admin/driver/customer journey with uniquely tagged QA records and cleanup checks; then perform browser acceptance at the required viewport sizes. Keep prior phases unaccepted until those checks pass.

## AC. Admin load error and migration 005 (2026-12-15)

- Cause verified: Admin bootstrap uses `Promise.all()` to load parcels/drivers/ratings/notifications. The driver query filtered the PostgreSQL `parcel_status` enum against `In Transit`; the enum did not contain that label. PostgreSQL SQLSTATE `22P02` was translated by the API error handler to HTTP 400 `INVALID_DATA` / “One or more values are invalid.” The failed request caused the frontend toast “Could not load server data”.
- Read-only authorization check confirmed the existing configured role `smartcourier_app` owns `parcel_status` and can act as its owner. No administrator password was needed; no credential was printed.
- Applied only `server/db/migrations/005_delivery_workflow.sql` in a transaction and recorded `005_delivery_workflow.sql` in `schema_migrations`. Did not run the general migration script. No parcel, driver, history, rating, or other application records were updated/deleted.
- Verification: PostgreSQL enum now returns `Pending`, `In Transit`, `Out for Delivery`, `Delivered`, `Failed`; the exact `status='In Transit'` aggregate query succeeds; `/api/health` returned HTTP 200 with database connected.
- Browser Admin login/reload was not performed in this check, so visual/user-session confirmation remains unverified. Next: refresh `/admin`, sign in, confirm the server-data toast is gone and sections load. If the same error remains, capture the failing `/api/*` response in DevTools Network; do not rerun migrations blindly.

## AD. PostgreSQL schema-drift guard (2026-12-15)

- Added a read-only readiness preflight to `/api/health`: it compares project migration filenames with `schema_migrations`, then checks required parcel enum statuses. A pending migration or missing status returns HTTP 503 with code `SCHEMA_MIGRATION_REQUIRED` and the missing migration/status names. It never applies SQL or modifies records.
- Admin `loadBackendData()` now checks `/api/health` before requesting its five data endpoints. If a database is behind, the UI receives a direct migration-readiness explanation instead of a misleading data-validation message.
- The API error handler also maps PostgreSQL `22P02` specifically for `parcel_status` mismatches to a safe, actionable 503; other `22P02` input errors remain ordinary 400 validation errors.
- Added schema-readiness tests for missing enum labels, pending-migration checks, and error classification.
- Verification: `npm.cmd test` PASS (68/68); JavaScript syntax checks PASS; `git diff --check` PASS. Started a temporary local server on free port 3001, verified `/api/health` returned HTTP 200 with database connected, migrations current, and all five statuses, then stopped only that test process. The pre-existing server on port 3000 was not stopped or changed. No browser login was performed and no application rows were changed.
- The fix is now guarded in both code and database workflow: migrations remain explicit and must be applied before deploying code that depends on them; stale databases are diagnosed before Admin data loading. Database providers do not eliminate this requirement.

## AE. Admin parcel workflow and driver profile refinement (2026-12-16)

### Implemented

- Removed the non-functional topbar date/demo/avatar items, redundant Dashboard “View All Parcels” and quick-action buttons, and the internal Admin Customer Tracking module. Public tracking remains available through `/track/<token>` links.
- Parcel Tracking IDs are generated by the API for manual creation and by the manifest preview/import flow when omitted. Parcel creation requires recipient name, phone, and delivery address; email is optional. New records start Pending. ETA stays optional because reports use it as a scheduled estimate, distinct from the verified actual delivery timestamp.
- Parcel Management treats status and assignment as read-only; assignment changes belong in Dispatcher, and delivery status is advanced by the Driver Portal. The edit form disables driver selection and no longer submits `driverId`. The parcel list keeps only direct new-tab tracking, edit, and delete actions; unassigned parcels are labeled with an icon and text.
- Dispatcher displays assignment controls under Assigned Driver. Delivery Status is read-only; Failed rows provide a dialog with structured reason, attempt time, and any proof files, without exposing the private internal note.
- Driver profiles support name, phone, optional email, required address, and optional JPEG/PNG/WebP portrait. Driver detail shows personal information, actual workload/status counts, ratings and reviews, plus a read-only assigned-parcels list. Status updates remain in the Driver Portal.
- Applied only additive migration `006_contact_and_driver_profiles.sql` to the verified development database `smartcourier` as `smartcourier_app`. It adds nullable fields and constraints for recipient email and driver email/address/portrait. Existing rows were not updated or deleted; legacy driver addresses remain NULL until edited. The migration and added columns were verified afterward.

### Files changed for this task

- Modified: `index.html`, `dashboard.js`, `style.css`, `server/routes/api.js`, `server/test/delivery-workflow.test.js`, `server/test/phase-def-operations.test.js`, `server/test/phase-g-integration.test.js`, `test/history-provenance.test.js`, `SERVER_README.md`, and this progress file.
- Added: `server/db/migrations/006_contact_and_driver_profiles.sql` and `server/test/admin-profile-enhancements.test.js`.
- Other previously modified or untracked project files were preserved and not reverted.

### Verification

| Check | Status | Result |
|---|---|---|
| `npm.cmd test` | PASS | 75/75 tests passed after updating the public tracking projection assertion. |
| JavaScript syntax | PASS | `node --check` passed for 15 application/test JavaScript files. |
| `git diff --check` | PASS | No whitespace errors; Git only reported line-ending normalization notices. |
| Migration 006 | PASS | Applied transactionally after verifying database `smartcourier`, role `smartcourier_app`, migration 005 present, migration 006 absent, and target columns absent. Post-check confirmed all five new columns and recorded migration. No parcel, driver, rating, or proof rows were changed. |
| Browser visual/responsive review | NOT TESTED | No browser was launched during this implementation. |
| Parcel and driver write-flow acceptance | NOT TESTED | Automated tests cover logic/source contracts; no write workflow was executed against the development DB. Use an isolated QA database for write acceptance. |

### Remaining checks

- Open `/admin` and verify the updated screens visually at desktop, tablet, and mobile sizes; verify local browser/vendor assets before asserting visual acceptance.
- Verify create/edit/delete, Dispatcher assignment, Driver profile/photo upload, failure proof preview, and Dashboard/report consistency in a disposable QA database. Do not use the two existing development parcels as test records.
- Existing drivers have no backfilled addresses or portraits; update each profile only when those real details are available.

## AF. Critical delivery workflow corrections (2026-12-16)

### Confirmed before changes

- WF-01 was present: the Driver Portal exposed no action for Pending parcels, and the driver transition helper allowed only In Transit → Out for Delivery and Out for Delivery → Delivered. The API's existing ownership check already restricted status updates to the signed-in driver's parcel.
- WF-02 was partially guarded: `POST /api/parcels` rejected a supplied non-Pending status, but it did not ignore that client field as requested. The new parcel's `created` event also had no explicit Pending status event.

### Implemented

- Added Pending → In Transit to the driver-only forward transition map. The API keeps its authenticated driver role check, row lock, parcel-and-driver ownership filter, duplicate-status conflict, and one-transaction status/event/notification behavior.
- Driver Portal now shows **Start delivery** for an assigned Pending parcel. In Transit uses **Mark Out for Delivery**, followed by the existing Delivered or Failed actions. Unassigned and other drivers cannot start the parcel through this route.
- `POST /api/parcels` now overwrites any submitted `status` with Pending before validation and insertion. It records a separate initial status event with status Pending, while retaining the created event, notification, optional driver assignment, and tracking token behavior.
- Added an HTTP route test harness with an isolated in-memory database adapter. It checks creation payloads with omitted, valid non-Pending, and unexpected statuses; optional assignment; auth/role/ownership; event history; duplicate status prevention; and skipped/backward transitions. No test writes to PostgreSQL.

### Files changed

- Modified: `driver.js`, `server/lib/delivery-workflow.js`, `server/routes/api.js`, `server/test/delivery-workflow.test.js`, `server/test/phase-driver-portal.test.js`, and this progress file.
- Added: `server/test/delivery-workflow-api.test.js`.
- No database migration, existing parcel/history modification, production change, deployment, or unrelated file change was made.

### Verification

| Check | Status | Result |
|---|---|---|
| `npm.cmd test` | PASS | 79/79 tests passed, including 4 isolated HTTP/API regression tests. |
| JavaScript syntax checks | PASS | 41 JavaScript files passed `node --check`. |
| `git diff --check` | PASS | No whitespace errors; Git reported only LF/CRLF normalization warnings. |
| API creation status cases | PASS | Omitted, Delivered, Failed, In Transit, Out for Delivery, and unexpected status strings all returned Pending; the captured status event was Pending. |
| Driver start authorization/transitions | PASS | Assigned driver: Pending → In Transit succeeds. Unauthenticated request: 401; non-driver role: 403; unassigned/wrong-driver parcel: 404. Duplicate and invalid transitions are rejected without additional status events. |
| PostgreSQL-backed write tests | NOT RUN | No write tests were run against the development database. The API-level harness uses an in-memory adapter; real database integration remains for the isolated QA database. |
| Browser interaction | NOT TESTED | The Driver Portal source and syntax were checked; no browser session was run for this change. |

### Remaining limitation

- The API and Driver Portal path are covered by isolated HTTP tests, but the same workflow still needs a browser test and a real PostgreSQL write test against the disposable QA database before full end-to-end acceptance.
