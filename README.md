# Parallel Days

When a student's day changes, Parallel Days shows what still fits and what each choice asks them to postpone. This is the Design-focused v2 for MPCS 51238.

**Live app** https://project-darius-e0cc.vercel.app

Choose **Plan the rest of today** to enter your times and tasks, or **See a sample plan** to explore a fictional afternoon. Compare what you can keep and move to later, then confirm one option. Use **Something changed** to select a new start time or mark a task finished and compare again. Personal plans stay in the current browser. The sample stays in the current session.

**Look ahead** estimates pages and sessions for the selected reading block. Save one reading goal to carry it across days in this browser. After reading, open **Log pages read** on the confirmed plan to enter actual progress. **Add saved reading task** brings that goal into a new day. The sample keeps its own progress for the current page session.

**Compare with AI** asks an OpenAI model to describe how each option on screen would feel, using the scheduler's times and minutes. Nothing is sent until you click it. The serverless route caps tokens and rate-limits requests. See the [security pass](docs/SECURITY_REVIEW.md#ai-comparison-route--december-1-2026).

## What changed since v1

| Feedback | v2 response |
| --- | --- |
| The two homepage actions looked similar. | Each action names the data it uses. The fictional sample opens directly on comparable plans. |
| People learned time and task rules after submitting. The wide remove control was unclear. | Task limits appear beside the fields. A single task, a 20-minute estimate, and a 10-minute protected block all work. Each row has a labeled Remove action. |
| Total open minutes didn't say when the time was available. | Each option shows both total and longest uninterrupted open time. A shared timeline shows the exact intervals and keeps fixed commitments anchored. |
| Relative delay shortcuts made it hard to know what was changing. | Each quick action names the resulting start time. Drafts preserve the saved plan. The next confirmation shows the latest change. |
| In v2 trials, participants had to inspect the timeline to verify that a fixed commitment survived and when the revised plan actually started. | The comparison shows shared commitments above the cards and labels the previous and current start times. |
| Proposal review: a busy student needs a tool that adds little friction when the day changes. | **Something changed** offers one-tap start times that open the new comparison directly. No account is needed, and plans stay in the browser. |
| Proposal review: show the trade-offs and the time lost at a glance with a visualization. | Every option card has its own time strip on a shared scale, beside **Keep** and **Move to later**. A replan states the change in available time, for example 210 → 165 min. |
| Proposal review: how does use change over time, and what shows the tool helps in the long run? | **Look ahead** projects reading progress from the chosen block. A saved reading goal carries across days, and **Log pages read** records actual pages against the projection. |
| Proposal review: make the lost and gained time of choosing X over Y simple to assess. | **Compare with AI** turns the computed options into a short comparison of how each rest-of-day would feel. The scheduler still supplies every number, and the report says the timeline is the source of truth. |

## Run locally

```sh
npm test
python3 -m http.server 8000
```

Open http://localhost:8000 from this directory. The static server doesn't run `/api/compare`; use `npx vercel dev` with `OPENAI_API_KEY` set to try the AI comparison locally. The app stores plans in browser storage. Its only dependency is the OpenAI SDK for the comparison route. The scheduler places each task in one contiguous block and preserves fixed and protected commitments. The existing production deployment uses the Vercel CLI.

## Project fair and submission

- [Verification and screenshots](docs/VERIFICATION.md)
- [Security pass](docs/SECURITY_REVIEW.md)
- [Demo and submission handoff](docs/V2_HANDOFF.md)
- [v2 execution plan](docs/V2_PLAN.md) and [real-user trial notes](docs/USER_TRIALS.md)
- [GitHub issues](https://github.com/DarryDarius/design-build-ship_project/issues)
