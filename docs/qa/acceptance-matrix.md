# SRS V4 acceptance matrix

> Note: this file is a dated log of earlier verification runs and uses the earlier SRS V4 requirement numbering. For the final FR-01 to FR-09 and NFR results, see [test-documentation.md](test-documentation.md) and [defect-log.md](defect-log.md).

## November 24, 2026 real ScoreNow BIB publication

The registration catalog now includes every validated ScoreNow result imported for competition `19723`, race `308`, under application event edition `1`. Publication run `754bba4a-e970-4fd3-9be7-877fe302eb7e` committed digest `c089c29e02c737946fd1b7a37611bf3f7be5fdd0ec7d4e26de0b48ddac25784a` at 12:21 WIB.

Verification on 2026-11-24:

- Catalog: 9,982 real results published — 5,987 5K and 3,995 10K — backed by 9,982 `source_kind='scorenow'` runners. Status totals are 7,799 finished, 108 DNF/CUT, and 2,075 DNS, with 18,738 normalized checkpoints.
- Integrity: no duplicate case-folded BIBs or source UIDs were found. Event 1 now uses ScoreNow competition/race `19723/308`.
- Preservation: both claimed `HERO-*` demo results and their two access mappings remain. Global `runner_access` stayed at 3 and Auth users stayed at 9, confirming publication created neither ownership nor accounts.
- Registration: the actual local `POST /api/auth/bib/lookup` path returned HTTP 200 for event 1 and one published 10K BIB, returning the matching runner (identity not recorded here). The temporary ticket was revoked through `DELETE /api/auth/bib/accept`; the database reports zero active tickets for that BIB.
- Operations: the existing atomic publication function required a function-scoped 10-minute statement timeout for the full 9,982-row identity-preserving transaction. Its execute grant remains restricted to `service_role`. Dry-run identity comparison reports the two intentional `HERO-*` omissions and no changed/conflicting identities; any future omission or identity change requires the explicit `--review-identity-changes` publication flag. Run acquisition is atomic for concurrent identical invocations.
- Automated: 49 Vitest files passed (796 tests), with 21 environment-gated tests skipped; 35 native tests passed, with 3 database-gated tests skipped. ESLint, TypeScript, and the Next.js production build passed. A second live `--publish` invocation returned `already-published` for the same run and digest without duplicating data.

## November 24, 2026 flexible UI breakpoints

The Figma-aligned runner and organizer experience now contracts from 1920 px to 320 px without changing routes or workflow behavior. Intrinsic media and form containment, flexible card/configuration grids, compact auth spacing, wrapping organizer actions, stacked claim rows, wide-screen alignment, and touch-friendly interactive targets cover the shared shell, authentication, dashboard, profile, Strava setup, Wrapped, and organizer views.

Verification on 2026-11-24:

- Browser matrix: `/login`, `/register`, `/`, `/profile`, runner Strava setup, Wrapped, and `/organizer` were measured at 320, 390, 768, 1024, 1440, and 1920 px (42 combinations). Every document reported no horizontal overflow and no clipped interactive control.
- Touch and focus: primary interactive controls and the seven Wrapped progress targets are at least 44 px high; compact progress segments remain deliberately narrow enough to keep all seven visible. The horizontally scrollable compact navigation includes clearance for its 3 px outline plus 4 px offset, and the existing reduced-motion override remains active.
- Automated: 48 Vitest files passed (788 tests), with 21 environment-gated tests skipped. ESLint, TypeScript, and the Next.js production build passed.
- Visual evidence: the authenticated 390 × 844 runner dashboard and 1440 × 900 organizer console were inspected after the final CSS changes; Wrapped progress and controls were also measured in a short 667 × 375 landscape viewport.

The browser matrix is Chromium acceptance, not separate Safari/Firefox/mobile-device certification. Real Google/Strava provider round trips and database-gated suites remain external gates.

## November 23, 2026 runner journey and Figma alignment

The runner-first journey now treats an official chip result as sufficient for a seven-scene Wrapped and PNG export; Strava is optional enrichment. Login, BIB registration, race passes, every Strava workflow state, Wrapped, profile, and organizer tools share the red/cream/lime Figma language.

Verification on 2026-11-23:

- Automated: 48 Vitest files passed (788 tests), with 21 environment-gated integration tests skipped; 35 native tests passed, with 3 database-gated tests skipped.
- Quality gates: ESLint, TypeScript, and the Next.js production build passed.
- Browser: authenticated login, runner menu, organizer results/claims/race-matching console, and an official DNF seven-scene Wrapped were exercised locally.
- Responsive: login, registration, and Wrapped were inspected at 390, 768, and 1440 px with no horizontal overflow; the registration label issue found at 768 px was corrected and rechecked.
- Official fallback: the wrapped endpoint now adapts the existing chip-result store when the additive official-publication tables are not installed, so deployed demo results still unlock Wrapped without Strava.

Remaining external gates are real Google/Strava provider round trips, email delivery, and the database-gated integration suites.

## November 11, 2026 Strava-first contract

The November 11 decision supersedes the chip-first runner flow. Every row below requires verification against the approved Strava-first workflow. The [implementation plan](../superpowers/plans/2026-11-11-strava-first-runner-claims.md) defines the staged checks.

Status updated 2026-11-13 after Tasks 0–14. "Automated" means the behavior is covered by a
test that ran and passed in this repository; it is not user-level acceptance. External gates
are named per row. Run evidence: [Strava-first runner claims](strava-first-runner-claims.md).

| Requirements | Acceptance check | Status |
| --- | --- | --- |
| FR-01–FR-03 | Complete signup and confirmation, reject an unconfirmed sign-in, claim two registrations, and test expiry, revocation, replay, concurrent redemption, and cross-event denial. Verify the server-owned mapping and one direct owner, and that the only other route to a mapping is FR-20. | Automated: unconfirmed sign-in message, claim issue/redeem/revoke/replay routes, hashed one-time tokens, single-owner SQL. Written and database-gated: HTTP claim race, catalog visibility, organizer isolation. Pending: confirmation email delivery, user-level run |
| FR-20 | Link an unclaimed BIB and repeat it, attempt a held and an absent BIB as another account, exhaust the refusal limit, then release a held BIB and confirm the registration is free and its Strava rows are gone. | Automated: HTTP route tests for the confirmed-account gate, cross-origin refusal, the single non-enumerating message on both link and release, and the release under the verified account id. Database-verified against the dedicated project: case-folded BIB uniqueness, attempt-log pruning, throttle window, release ownership and cascade, server-only grants. Pending: user-level run in a browser |
| FR-04, FR-08 | Check a Strava action on every claimed runner card. Exercise explicit consent, denial, insufficient scope, athlete mismatch, reconnect, and reuse of one athlete connection for a second registration. | Automated: one primary action per runner across all ten workflow states, `attachable` vs `setup_required`, consent copy for private activities, insufficient-scope and reauthorize states, second-registration attach. Pending: real consent/denial round trip |
| FR-05, FR-19 | Configure a category within the organizer's event. Test sole, ambiguous, missing-location, and no-match cases, plus a conflict when one activity is chosen twice in a connection generation. | Automated: event-scoped config route, window/tolerance/location validation, Run-only sport type, cross-event category denial. Written and database-gated: duplicate-activity conflict in one generation. Pending: real activity import |
| FR-06–FR-07 | Verify building, ready, and failed projection states. Compare stored output with the selected activity while legacy chip values disagree. Inspect dashboard and Wrapped reads for provider traffic. | Automated: `building`/`ready`/`failed` route and showcase states, ready-only rendering, snapshot contract rejection, no provider call on any read. Pending: measured read traffic against the hosted project |
| FR-09–FR-11 | Detach one of two registrations. Disconnect the athlete account and verify both live showcases disappear. Exercise revocation retry, obsolete generations, provider rate limits, and lost refresh credentials. | Automated: per-race detach distinct from account disconnect, fenced lifecycle, revocation retry, obsolete-generation suppression. Written and database-gated: detach preserving the sibling registration. Pending: real revocation and rate-limit behavior |
| FR-12–FR-15 | Verify exact BIB photos, a usable ready showcase without photos, 1080 × 1350 PNG export, and a recoverable export failure. | Automated: exact-BIB photos, no-photo showcase, 1080 × 1350 export with "Powered by Strava", export failure paths. Pending: browser download inspection |
| FR-16–FR-19, NFR-06–NFR-07 | Verify event-scoped organizer tools, direct runner ownership, and private field omission in API, UI, logs, and export. | Automated: organizer claim status without account email or user id, event-scoped guards, and private-field omission across catalog, runner route, showcase and export. Pending: log inspection on a real deployment |
| NFR-01–NFR-05, NFR-08–NFR-09 | Check mobile/desktop workflow, keyboard focus, navigation, load budget, labeled test data, and service allowances. | Automated: labels, status/alert roles, busy state and keyboard-operable controls on the new claim, setup and organizer forms. Pending: desktop/mobile browser pass, focus order, measured load budget |
| Deployment | Verify ordered migrations in the dedicated project, SMTP confirmation delivery, webhook challenge and refresh, authenticated scheduled worker calls, and private real-provider consent/import/revocation before reviewing athlete capacity for broader access. | Pending — Task 15. Note: `20261113113000_strava_organizer_race_config.sql` must be applied before organizer distance tolerance is settable, and the drained rollout with bounded lock/statement timeouts is required |

## Historical evidence through November 3, 2026

The table below and the runner-facing behavior recorded in [core foundation](core-foundation.md), [connected UI](connected-ui.md), [Strava integration](strava-integration.md), and the [November 10 PRD comparison](prd-comparison-2026-11-10.md) describe the superseded chip-first workflow. Those records also preserve tests of legacy organizer timing and results.

Updated November 3, 2026. This distinguishes implementation from executed acceptance and preserves the V3 clause links used by the existing evidence. The October 20 disconnected-only decision was superseded by the approved full opt-in Strava direction. After the final review fixes, 328 local automated checks, 11 activated PGlite/PostgreSQL checks, 240 focused controlled-provider checks, 111 export/privacy checks, and the lint/type/build gates passed. The fixes cover durable runner/generation opt-in, unrelated activity-data removal, safe Connect failure returns, and organizer control suppression. The branch-wide whitespace gate is clean. Real-provider, dedicated remote database, webhook/scheduler, and manual browser acceptance remain pending because no corresponding credentials or usable authenticated browser fixture was supplied.

| Clauses | Implementation / evidence | Remaining measure |
| --- | --- | --- |
| SR-F1–F7, F6a/b | Retrieval, validation, stats/insights, derived database ranks; unit/native/SQL/live suites | Core contracts verified; see core-foundation.md |
| FR-08; SR-F8, F9; NF12 | Explicit runner-bound `POST` connect, stored callback context, state/session/scope/athlete checks, encrypted credentials, safe denial/replay handling; automated route tests | Real Strava consent, callback, and reconnect acceptance pending |
| FR-09; SR-F10, NF11b | Configured `Run` matching, ±500 m boundary, auto/confirmation rules, atomic selection, five nullable metrics, safe candidate response, runner-owner privacy; unit/API and PGlite evidence | Dedicated remote concurrency run and real activity import pending |
| FR-10; SR-F11 | Local ingestion disabled before remote cleanup, live selection/metrics removed transactionally, durable revocation retry, explicit disconnecting/reauthorize states; automated API/SQL evidence | Real provider revocation and refresh-persistence acceptance pending |
| FR-11; SR-F12, NF3, NF6–NF7 | Denial/error/partial/no-match/ambiguity states, independent chip/photo fallback, callback feedback cleanup, demo/live provenance separation, export excludes health metrics; automated service/UI/export evidence | Manual provider-denial, responsive/focus, and end-to-end browser acceptance pending |
| SR-F13–F14 | Exact-BIB filter, all returned photos rendered; three sample mappings in owned Storage | Two-photo browser fixture rendered both loaded images; cleaned up afterward |
| SR-F15a/b, NF4 | No-photo card and empty array; no-photo fixture/live test | API and browser empty-photo card verified |
| SR-F16–F17 | Guarded runner payload, explicit identity/event maps; alternating runner API/browser checks | Core isolation verified; sample enrichment labeled |
| SR-F18 | Shared canvas preview/export; actual Aina/Budi/DNF downloads inspected | All three exports have explicit distance/category-distance labels |
| SR-F19a/b | Read-only export; null context/blob tests reject with retry text before download | Unit failure paths verified; browser failure injection pending |
| SR-F20 | Guarded event API and results table | Live API and browser table verified; eight-runner dataset restored |
| SR-F21, F24 | Guarded draft, atomic RPC including optional metrics/photos, preserved failed draft | SQL/live/browser create, update, rejection and correction verified |
| SR-F22, NF19 | Three complete sample heroes; DNF, missing Strava/photos, DNS/no-result fixtures | Seed audit verified; Strava values are seeded samples |
| SR-F23 | Unknown/unauthorized 404 with return/retry; missing-result unavailable payload | Unit/live verified; browser state pending |
| SR-NF1 | Twenty consecutive production-local usable-page reloads | 20/20 within 3 seconds, range 1.785–2.324 seconds; local warm-cache environment |
| SR-NF2 | One abortable recap fetch on mount; no remote provider call during read | Trace verified exactly 20 requests for 20 reloads |
| SR-NF5a/b | DNF payload/browser/PNG null finish and pace | Verified, including explicit category-distance export label |
| SR-NF8–NF11a | Unique immutable BIB, domain FKs, one chip result; SQL tests | Verified; atomic rollback covered |
| SR-NF13 | Encrypted token lifecycle, private/no-store API responses, allowlisted candidate payload, owner-only live metrics, exports omit health metrics | Automated privacy evidence; inspect a real browser/network/log/export run before acceptance |
| SR-NF14 | Organizer entry hidden from runner; API guard before private access | Runner catalog/denied API verified |
| SR-NF15 | Desktop/mobile story captures with 1280×900 / 390×844 viewport overrides | Native captures inspected; independent material fixes confirmed, ship disposition |
| SR-NF16 | Selection → recap one transition; direct photos/save and explicit Strava controls on the recap | Automated render/navigation evidence; manual action-count check pending |
| SR-NF17 | Codex in-app Chromium, desktop/mobile viewports | Viewport testing is not separate mobile-browser certification |
| SR-NF18 | Approved $0/month, measured 12.1MB database and 256KB stock asset; expected demo usage budget | Project footprint fits documented free allowances; account-wide usage review pending |
| UR-D1 | DNF expanded, pace /km, split comparison text, cadence spm labels | Full everyday-language glossary pending |
| UR-D2, SR-D1 | Accessible card models disconnected, authorizing, importing, confirmation, no-match, connected/partial, unavailable, disconnecting, and reauthorization states with safe feedback | Static/render tests passed; provider-denied and responsive/focus browser acceptance pending |
| UR-D3 | Pinned red/cream/lime world, local Bricolage, Impeccable detector/design docs | Full review and bounded fix confirmation: ship |

User-level acceptance follows SRS section 7.4. No full FR-08–FR-11 or UR acceptance is claimed while the external and manual gates remain. Evidence: [core](core-foundation.md), [connected UI](connected-ui.md), and the [Strava integration runbook](strava-integration.md). Database checks are executed separately from the unit suite.
