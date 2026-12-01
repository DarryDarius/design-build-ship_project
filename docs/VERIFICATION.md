# Parallel Days verification

## One-option hint · December 1, 2026

- A plan with only must-do tasks showed one option and no way forward from the comparison. The page now says why there is nothing to trade off and offers **+ Add a task**, which opens the editor with a new optional row focused. With five tasks it points to **Edit details** instead. The hint stays hidden when an optional task doesn't fit, because the warning already names it, and for the sample.
- Checks at 390px and 1440px covered the hint, adding a task to reach two options and the AI comparison, five must-do tasks, an optional task too long to fit, and the sample. All 27 unit tests passed.

## AI comparison · December 1, 2026

- Unit tests mock the model to cover request validation, origin and method checks, the rate limit, the token cap, `store: false`, and the incomplete, refused, empty, invalid-key, and insufficient-balance replies. All 27 unit tests passed.
- Simulated replies at 390px and 1440px covered idle, loading, error with retry, and finished states. Switching options kept the report without a second request. A new draft cleared it. No request was sent before the click. At 390px, **Choose this plan** stayed on the first screen.
- Five real `gpt-6.2-sol` calls on production returned in 6–8 seconds. The first reply numbered each option and restated the task lists. The prompt now labels titles separately and asks for a nickname plus one sentence on how each day would feel. A Chinese plan then produced a Chinese comparison. Lines that wrap without a title join the paragraph above.
- The default model is now `gpt-6-luna`, the lowest-cost current model. Real calls for the sample and for the Chinese plan returned in 3–5 seconds, with the same format and only the facts given. Setting `OPENAI_MODEL` in Vercel overrides the default.

## New-user walkthrough · December 1, 2026

- A fresh Chromium profile planned a 1:33–6:00 PM afternoon with one must-do task, three optional tasks, a fixed commitment, and protected time. Two options were both titled **Keep Read seminar paper**, and **Review alternatives** matched the confirmed plan by that title. Options that share a title are now named for the task only they keep, and the confirmed plan is matched by its kept tasks. The case is a unit test.
- The confirmed view now lists the tasks that plan moves to later. Timeline rows use the page's 12-hour clock.
- Checks at 390px and 1440px covered confirm, reload, and review alternatives. The sample demo kept its titles and its 210 → 165 minute change. All 20 unit tests passed.

## Reading-goal recheck · November 29, 2026

- Reproduced and fixed an archived plan recording pages against a replacement book with the same task title. Plans confirmed for the replacement goal can log normally. If two tasks share a title, the linked task must be scheduled before it can receive reading progress.
- Rechecked goal persistence, projected versus actual pages, same-session corrections, next-day reuse, stale tabs, failed writes, and sample isolation on the full flow. All 18 unit tests passed.

## Saved reading goals · November 29, 2026

- The browser walkthrough saved a 200-page goal, recorded 20 actual pages, and showed 180 pages and about nine further sessions. Confirming a plan by itself left the page count at 200. Reopening or replanning the same time block kept its existing entry, and saving the same pages twice left the count at 180.
- Checks at 390px and 1440px covered goal reuse on the next day, per-session corrections, two-tab revision conflicts, storage failure, sample isolation, and finishing the book. The confirmed screenshots below show the resulting progress card. All 16 unit tests passed.

## Look ahead · November 29, 2026

- Reading estimates use the selected plan’s reading duration, pages remaining, reading speed, and weekly frequency. The example’s 60-minute block at 20 pages per hour could cover 20 of 200 pages, with 10 sessions needed and completion by week 4 at three sessions per week.
- Chromium checks at 320px, 390px, and 1440px verified the estimate, deferred reading, same-session completion, invalid input, separate book goals, and the mobile link to the outlook. The 14 unit tests passed, including fractional page progress and rounding at the end of a book.

## Comparison time strips · November 29, 2026

- Each option shows its schedule on the same scale. The 45-minute sample delay aligned the fixed class across all three options and showed one 30-minute gap, two 30-minute gaps, and a 30- plus 90-minute gap.
- Chromium checks passed at 320px, 390px, and 1440px, including keyboard selection, short planning windows, and matching intervals in the selected plan's detailed timeline. At 390px, the first two options fit above the fold. The comparison screenshots below show the time strips.

## Previous-plan navigation · November 29, 2026

- Chromium checks at 390px and 1440px covered returning across days and reopening a plan whose window ended earlier that day. Both open the homepage with **View previous plan**. The previous view preserves the saved timeline and offers **Plan the rest of today** directly.
- Opening the editor, returning through the logo, and trying a sample left the previous personal plan stored until the user confirmed a replacement. For an active personal plan or a sample, replan and review actions remained available.

## v2 usability follow-up · November 26, 2026

- Two desktop Chrome participant reports informed the follow-up. Both reported completing independently. A physical-phone trial remains open. [Trial notes](USER_TRIALS.md)
- On production at 390px and 1440px, fresh Chromium sessions exercised both reported scenarios with synthetic schedules. The fixed 7:00–7:30 PM commitment appeared above the cards in both options. The 4:20 → 5:05 PM scenario showed the previous start, the current start, and the portion outside the revised plan. Its 5- and 10-minute gaps and confirmed 5:05 PM axis were verified.
- The sample still fit its first two options on the first screen at 390px. [Follow-up production deployment](https://vercel.com/darius-e0cc/project/B49QXy8qRYop7SnrTuy2qafECYkt)

## v2 · November 26, 2026

- `npm test` passed 11 scheduler tests. Coverage includes a single 20-minute task, a 10-minute protected block, exact open intervals, window clipping, completed tasks, infeasible must-do work, and zero open time.
- A fresh Chromium context at both widths completed the live personal and sample flows. The checks covered a past-start repair, a saved personal plan surviving refresh, sample isolation, keyboard option selection, a fixed class retaining its position, and last-change details.
- The sample's 45-minute delay changed available time from 210 to 165 minutes. The three options showed total and longest open time of 30/30, 60/30, and 120/90 minutes. The reading option listed 15:30–16:00 and 17:30–18:00.
- Browser checks covered legacy v1 restore, a mismatched saved record, simultaneous confirmations from two tabs, storage failure and retry, and a draft confirmed after midnight. See the [security pass](SECURITY_REVIEW.md).
- The initial v2 deployment matched application commit `a568518` byte-for-byte across all five runtime files. Course materials, the security report, agent settings, dotenv and Git metadata returned 404. [Initial production deployment](https://vercel.com/darius-e0cc/project/CvgFdS4WeAdM43c2e8EqNVXXEASM)

| View | 390px | 1440px |
| --- | --- | --- |
| Home | [Phone](screenshots/v2/home-390.png) | [Desktop](screenshots/v2/home-1440.png) |
| Task entry | [Phone](screenshots/v2/entry-390.png) | [Desktop](screenshots/v2/entry-1440.png) |
| Compare after a 45-minute delay | [Phone](screenshots/v2/compare-390.png) | [Desktop](screenshots/v2/compare-1440.png) |
| Confirmed with last change | [Phone](screenshots/v2/confirmed-390.png) | [Desktop](screenshots/v2/confirmed-1440.png) |

## v1 · November 17, 2026

- `npm test`: nine scheduler tests passed, including a 45-minute delay, distinct alternatives, must-do infeasibility and priority, protected-time conflict, completed-task exclusion, past-block removal, continuous-block shortage, 15-minute input validation, and title length validation.
- `node --check src/main.js` and `node --check src/scheduler.js`: passed.
- Local HTTP server: root HTML and `src/main.js` returned 200.
- GitHub push: commit `58ff486` went to `DarryDarius/design-build-ship_project` on `main`. A follow-up fix may have a later commit.
- Vercel CLI production deployment: ready; `https://project-darius-e0cc.vercel.app/` returned public HTTP 200 and the Parallel Days app title after SSO protection was disabled for this public prototype.
- Native Edge browser walkthrough on the public site verified the fictional sample, three distinct choice cards, choosing a different option, confirmation, reload persistence, and replanning after moving the start time and marking a task actually finished. A 390×844 responsive preview was visually checked for the confirmed view, editable task form, and comparison cards; no horizontal overflow was observed. An own-data path with two tasks reached feasible options. A later public-deployment check verified that a new-day draft says the previous plan remains saved without falsely comparing unrelated tasks, and that must-do work is named as common to every option.
- Vercel's GitHub auto-deploy connection failed despite a successful Git push. The current site was deployed with the CLI; future changes require `npx vercel deploy --prod` until the connection is resolved.
- One user-supplied real desktop trial report is recorded in `docs/USER_TRIALS.md`. The v2 plan is evidence-based but provisional until more target users and a real phone are tested. The sample day and automated tests are not user evidence.
- Vercel account `darius-e0cc` reports the Hobby plan. The app has no paid API or model calls.

## Post-trial follow-up — 2026-11-17

- `node --check src/main.js`, `npm test`, and `git diff --check` passed. All nine scheduler tests remain green.
- Headless Chrome walkthrough of the local site verified three sample options, required tasks named on every card, confirmation, **Something changed → 45 min** going directly to new choices, the old confirmed plan surviving refresh before reconfirmation, finished-task shortcut, and **+ Add a task** creating and focusing a new row.
- The 45-minute sample delay left 75 total open minutes after the must-do task and class. A 390-pixel browser viewport had no horizontal overflow. Desktop comparison and mobile quick-panel screenshots were visually inspected.
- Remaining product work: show exact open intervals, persist completion status independently on the confirmed view, and support splittable tasks. A responsive browser preview does not replace a participant's phone trial.
