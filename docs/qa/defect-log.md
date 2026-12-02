# Defect log

Marathon Wrapped, Soekarno Run 2027 prototype. Last updated 2 December 2026.
This log matches section 7.5 of the final report.

| ID | Description | Status | Evidence / next step |
| --- | --- | --- | --- |
| D-01 | A DNF or DNS runner's recap could show a mock (estimated) finish time when mock timing fields were present. Affects NFR-E01 (rated Partial in testing). | Open | The guard is merged on `main` (PR #80, 2 Dec 2026): `lib/officialWrappedService.ts` blanks demo time and splits for non-finishers, and `tests/officialWrappedService.test.ts` covers it. Retest on the deployed build, then close. |
| D-02 | The exported recap image can be hard to read on a 390 px mobile viewport (NFR-P05, Partial). | Open | The export uses a fixed 1080 x 1350 canvas. The mobile test notes reduced readability. |
| D-03 | Repository quality checks fail when the `ui` reference folder is included. | Open | `npm run lint` reports missing React keys and `any` types in that folder. The application code itself passes lint, type check and build (system tests ST-03 to ST-05). |
| D-04 | The organizer results page previously showed DNF runners as finishers. | Closed | Organizer dashboard and tests now show DNF and DNS with no finish time or rank (`tests/organizerDashboard.test.ts`). FR-06 passed. |
| D-05 | The organizer dashboard is too slow to load (NFR-P07). Five loads took 6.38, 6.98, 7.84, 6.69 and 7.26 s (average 7.03 s); the target is at least 4 of 5 within 5 s. | Open | Not yet investigated. Candidate areas: the dashboard summary and results queries in `controllers/organizerDashboardController.ts`. |

Other known limitations are listed in section 6.6 of the final report.
