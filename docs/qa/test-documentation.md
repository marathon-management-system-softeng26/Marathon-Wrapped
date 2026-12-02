# Test documentation

Marathon Wrapped, Soekarno Run 2027 prototype. Summary of chapter 7 of the final report (updated 2 December 2026). Requirement text is in [`docs/SRS.md`](../SRS.md) and the report; defects are in [`defect-log.md`](defect-log.md). The older [`acceptance-matrix.md`](acceptance-matrix.md) is a dated log of earlier verification runs.

## Approach

- Automated tests (Vitest and Node native tests) check calculations, validation and supporting functions.
- Manual system testing follows the runner and organizer workflows in the interface, comparing actual and expected behaviour.
- Test data is the Soekarno Run 2027 demonstration event (5K and 10K). It includes normal and exception cases: unregistered BIB, missing photos, invalid uploads, duplicate BIBs, export failure, DNF records and unauthorized organizer actions.
- Each scenario is recorded as Pass, Partial or Fail.

## How to run the tests

```bash
npm test               # Vitest
npm run test:native    # native tests
npm run lint
npx tsc --noEmit
npm run build
```

`npm run test:db` runs the database integration tests. It needs a dedicated test project and extra settings (see the README).

## Functional requirements

| ID | Requirement (short) | Result | Notes |
| --- | --- | --- | --- |
| FR-01 | Runner finish time and rankings from BIB-linked records | Pass | Runner data stayed isolated; an invalid BIB returned no result. |
| FR-02 | Average pace (seconds / km) | Pass | 10K in 3,000 s shows 5:00 min/km. |
| FR-03 | Navigate timing cards when optional data is missing | Pass | Recap usable without photos. |
| FR-04 | BIB-matched photo gallery and empty-state message | Pass | Only photos for the selected BIB appear. |
| FR-05 | 1080 x 1350 PNG export without photos; retry on failure | Pass | Success, failure and no-data-change cases covered. |
| FR-06 | Organizer results, search, filter, pagination, statuses | Pass | DNF and DNS rows show no finish time or rank; 25 runners per page. |
| FR-07 | Organizer create and update of demo records | Pass | Duplicate BIBs, invalid entries and unauthorized writes rejected. |
| FR-08 | Up to 3 personal photos (JPEG, PNG, WebP, 5 MB) | Pass | Upload, limits, ownership, deletion and failed-upload recovery covered. |
| FR-09 | Organizer claim codes (generate, revoke, one-time use) | Not recorded | Covered by automated claim-code tests; no manual result recorded in the report. |

## Non-functional requirements

| ID | Requirement (short) | Result | Evidence |
| --- | --- | --- | --- |
| NFR-P01 | Runner recap loads within 5 s in at least 4 of 5 attempts | Pass | 3.45, 3.50, 3.48, 3.87, 3.53 s |
| NFR-P02 | Recap usable without photos | Pass | Photo removal leaves timing cards usable. |
| NFR-P03 | Unique, non-transferable BIBs | Pass | Three duplicate insertions rejected. |
| NFR-P04 | Recap, gallery and export within 5 navigation steps | Pass | |
| NFR-P05 | Usable at 390 px; exported text readable | Partial | Navigation works; exported text is somewhat hard to read (D-02). |
| NFR-P06 | Authentication and role-based access | Pass | Signed-out and wrong-event access rejected. |
| NFR-P07 | Organizer dashboard loads within 5 s in at least 4 of 5 attempts | Fail | 6.38, 6.98, 7.84, 6.69, 7.26 s (average 7.03 s). See D-05. |
| NFR-P08 | Organizer functions usable at 390 px | Pass | No overlap or clipping. |
| NFR-P09 | Personal data and private photos restricted | Pass | Access denied without the correct BIB. |
| NFR-O01 | Feature pull requests reviewed before merge | Pass | Reviewed merged pull requests. |
| NFR-O02 | Documentation, prototype and demo build on time | Pending | Final demo validation targeted for 3 December 2026. |
| NFR-E01 | Statistics consistent with published ScoreNow records | Partial | DNF and DNS recap could show a mock finish time (D-01). |
| NFR-E02 | Documented source and permission for demo photos | Pass | Recorded in `public/photos/PROVENANCE.md`. |

## System testing (30 November 2026)

| ID | Scenario | Result | Evidence |
| --- | --- | --- | --- |
| ST-01 | Automated tests (Vitest) | Fail | 930 passed, 1 failed, 23 skipped. The failure is a Windows-specific file path expectation. |
| ST-02 | Native tests | Pass | All 35 passed. |
| ST-03 | Linting | Pass | |
| ST-04 | Type checking | Pass | |
| ST-05 | Production build | Pass | |
| ST-06 | Targeted functional tests | Pass | 51 tests on commit cb355a2. |
| ST-07 | UI testing after Strava removal | Pass | Chromium, simulated data, no visual issues. |
| ST-08 | Production deployment | Pass | Vercel reported success; no independent live check. |

Scenario-level pass rate: 7 of 8 (87.5%).
