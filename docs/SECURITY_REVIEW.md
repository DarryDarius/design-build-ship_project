# Parallel Days v2 security pass

Reviewed November 26, 2026. The app is static and stores personal plans in the current browser. The review covered the HTML, JavaScript, scheduler tests, and repository and deployment exclusions. There are no accounts or Supabase tables. The optional AI comparison added on December 1 has its own section below.

A fresh, read-only Codex CLI session reviewed the code in an isolated snapshot. The implementation session checked the findings and verified the fixes in Chromium.

| Finding | Fix and verification |
| --- | --- |
| **Medium · Stored schedule and task input could disagree.** A previously written record could render mismatched task blocks. | On restore, rebuild valid choices and check the selected task IDs, task details, block bounds, overlaps, and fixed commitments. Accept the original placement when valid and derive summary metrics from that placement. A browser check restored a v1 record, then verified that a mismatched record produced a visible recovery message. The stored record stays in place until the user explicitly confirms a replacement. |
| **Medium · Two tabs could race to replace the same plan.** | Serialize personal writes using Web Locks, then check the stored revision inside the lock. In the two-tab browser check, one confirmation succeeded and the other showed a reload message. Browsers without Web Locks use the revision check alone, which retains a narrow simultaneous-write race. [Web Locks specification](https://w3c.github.io/web-locks/) |
| **Low · A malformed sample flag could select the wrong mode.** | Validate the flag on restore and keep sample confirmations in memory. The browser walkthrough verified that confirming and revising the sample left personal storage byte-for-byte unchanged. |
| **Low · Review output could be exposed if stored in the deployment root.** | The isolated review output stayed in a temporary directory outside the repository. The handoff lives under excluded `docs/`. Added `project_v2/` and dotenv patterns to deployment exclusions. |

## Additional checks

- User-entered titles and messages use DOM text nodes or input values. The app renders the timeline from validated minute ranges and recognized block types.
- A rejected storage write kept the original personal record and the current draft. Retrying after storage returned succeeded.
- Git ignores dotenv files, and the project includes a Claude Code deny rule for reading them. The only credential is the OpenAI API key, which lives in a Vercel environment variable and never reaches the browser or the repository. HTTP checks on production returned 404 for the course materials, this report, agent settings, the dotenv path, and Git configuration.
- Personal information remains in local storage for this browser and origin, unless the person asks for an AI comparison. Anyone sharing the same browser profile can see its saved plan. Clearing the site's storage removes it.
- The saved personal reading goal uses a separate local storage key. Its writes use the same lock-and-revision pattern as plan confirmation. Page writes also verify the confirmed goal identity and scheduled reading task. Tests verified that a stale tab, a failed storage write, and an archived plan for a different goal preserved the latest page count. Sample reading progress lives in memory.

## AI comparison route · December 1, 2026

**Compare with AI** sends the options on screen to `POST /api/compare`, a Vercel function that calls OpenAI's `gpt-6-luna` through the Responses API and returns a short text comparison. The route reads and changes no stored data, and the app has no accounts, so there is no sign-in to check. It does spend money, so the checks focus on limiting cost and keeping the key secret.

| Check | What the route does | How it was verified |
| --- | --- | --- |
| Key stays server-side | The function reads `OPENAI_API_KEY` from the Vercel environment. The browser only calls `/api/compare`. Without a key, or once the balance runs out, the route returns 503 and the page explains that the comparison is unavailable. | `git grep` finds no key. A preview HTTP check returned 404 for `/api/_lib/compare.js`. Unit tests cover the missing-key, invalid-key, and insufficient-balance responses. Real production calls succeeded in 3–8 seconds. |
| Token cap | `max_output_tokens` is 2,000 with low reasoning effort. The prompt asks for under 120 words. Incomplete replies and refusals are discarded. | Unit tests assert the cap and the 502 for incomplete, refused, and empty replies. |
| Rate limit | Fifty comparisons per IP address every 10 minutes and 200 per server instance per hour. The per-IP limit is high because visitors at the project fair may share one campus IP address. The counter lives in memory, so a new instance starts fresh. The account spending limit is the hard cap. | A unit test covers the per-IP and per-instance limits and the reset. |
| Spending limit | Billing uses prepaid OpenAI credit, so spending stops when the balance runs out. On December 1 the project owner lowered the monthly budget from $100 and confirmed that auto-recharge is off. | Confirmed by the project owner in the OpenAI dashboard. A typical comparison costs about $0.0003, so a full hourly instance limit costs about $0.06, or about $0.25 if every reply used the whole token cap. |
| Input validation | POST only, same-origin `Origin` header, a JSON body of up to 8,000 characters, two or three options, and bounded lists, minutes, and text. Control characters are removed. The server builds the prompt from validated fields. | Unit tests cover the method, cross-site and missing origins, malformed JSON, oversized bodies, unknown block types, and newline removal. |
| Prompt injection | Task names are labeled as data inside `<plan_options>`. A crafted task name can only change the comparison its own author sees. The page renders the reply with text nodes, never HTML. | Browser check of the rendered report. Code review of `src/ai-compare.js`. |
| Privacy | Nothing is sent until someone clicks **Compare with AI**. The note beside the button and the homepage both say what is sent. The route stores nothing and sends `store: false`, so OpenAI doesn't keep the response for later retrieval. The organization doesn't opt into sharing API data for training. | Browser check that no request is sent before the click. |

The origin check stops other websites from using a visitor's browser to spend the budget. It does not stop scripts that forge headers, which is why the rate limit and spending limit exist.
