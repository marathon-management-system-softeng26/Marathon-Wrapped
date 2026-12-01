# Marathon Wrapped: system testing log (runner and organizer)

- Source: "TEST LOG" in the team's final report document, copied 1 December 2026
- Audience: project team and evaluators
- Purpose: record system testing of the runner and organizer functions
- Results and notes are copied as recorded. A blank cell means no result is recorded.
- Text only: any screenshots stay in the report document.

## 1. System testing

The system testing results indicate that Marathon Wrapped successfully passed seven out of eight test scenarios, achieving an overall scenario pass rate of 87.5%. The application successfully completed native testing, code quality checks, production building, targeted functional testing, user interface testing, and deployment. However, one automated test failed due to a Windows-specific file path expectation.

| ID | Test Scenario | Expected Result | Result | Evidence and Remarks |
|---|---|---|---|---|
| ST-01 | Automated testing using Vitest | All executed test cases pass successfully. | Fail | 930 tests passed, 1 failed, and 23 were skipped. The failed test was related to a Windows-specific file path. |
| ST-02 | Native system testing | All native test cases pass successfully. | Pass | All 35 native tests passed. |
| ST-03 | Code linting | The codebase passes all configured linting checks. | Pass | Linting was completed successfully before merging. |
| ST-04 | Type checking | The codebase passes all configured type checks. | Pass | Type checking was completed successfully before merging. |
| ST-05 | Production build | The application builds successfully without errors. | Pass | The production build was completed successfully before merging. |
| ST-06 | Functional testing of race statistics, data formatting, recap export, sharing, and organizer functionalities | All targeted functional test cases pass successfully. | Pass | All 51 targeted tests passed on the main branch (commit cb355a2), including a temporary validation of pace calculation for a 10 km race completed in 3,000 seconds (5:00 min/km). |
| ST-07 | User interface testing following the removal of Strava integration | Affected application screens display correctly without visual issues. | Pass | Affected screens were tested in Chromium using a temporary preview page and simulated data. No visual issues were recorded. |
| ST-08 | Production deployment | The updated application is successfully deployed to the production environment. | Pass | Vercel confirmed successful deployment of the updated main branch. However, the live application was not independently verified. |

## 2. Organizer testing

### Dashboard retest

After user testing found that the organizer results showed runners who did not finish as finished (FR-06), the team added an event dashboard to the organizer page. It shows totals for each race category, the number of claimed registrations, and a searchable list of all published ScoreNow results. The organizer functions were then retested with automated tests and manual interface testing.

| Test ID | Test Scenario | Expected Result | Result | Evidence / notes |
|---|---|---|---|---|
| OT-01 | Automated testing of organizer functions using Vitest | All organizer test cases pass. | Pass | 52 organizer tests passed, including 14 new dashboard tests. |
| OT-02 | Users without organizer access open the organizer page or request event results | Access is refused and no runner data is shown. | Pass | Signed-out users were sent to the sign-in page. An organizer of another event was refused with no runner data returned. |
| OT-03 | View runners who did not finish or did not start | No finish time or rank is shown for these runners. | Pass | Rows with DNF and DNS statuses showed "—" for time and rank. |
| OT-04 | Search, filter and page through results, and create a claim code | Results can be searched by name or BIB, filtered by distance and status, and viewed 25 at a time. A claim code can be created for an unclaimed runner. | Pass | Tested in Chromium at 1280 px and 390 px with simulated data. No layout or console errors. |
| OT-05 | Authorized organizer uses the dashboard on the live site | Totals of about 5,988 (5K) and 3,996 (10K) appear, and all functions work with real results. | Pending | Requires an account with organizer access. |
