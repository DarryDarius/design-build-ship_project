# Parallel Days v2 security pass

First reviewed November 26, 2026, and reviewed again on December 1 after the AI comparison was added. The app stores personal plans in the current browser. The review covered the HTML, JavaScript, scheduler tests, and repository and deployment exclusions. There are no accounts or Supabase tables. The optional AI comparison added on December 1 has its own section below.

On November 26, a fresh, read-only Codex CLI session reviewed the code in an isolated snapshot. The implementation session checked the findings and verified the fixes in Chromium.

| Finding | Fix and verification |
| --- | --- |
| **Medium · Stored schedule and task input could disagree.** A previously written record could render mismatched task blocks. | On restore, rebuild valid choices and check the selected task IDs, task details, block bounds, overlaps, and fixed commitments. Accept the original placement when valid and derive summary metrics from that placement. A browser check restored a v1 record, then verified that a mismatched record produced a visible recovery message. The stored record stays in place until the user explicitly confirms a replacement. |
| **Medium · Two tabs could race to replace the same plan.** | Serialize personal writes using Web Locks, then check the stored revision inside the lock. In the two-tab browser check, one confirmation succeeded and the other showed a reload message. Browsers without Web Locks use the revision check alone, which retains a narrow simultaneous-write race. [Web Locks specification](https://w3c.github.io/web-locks/) |
| **Low · A malformed sample flag could select the wrong mode.** | Validate the flag on restore and keep sample confirmations in memory. The browser walkthrough verified that confirming and revising the sample left personal storage byte-for-byte unchanged. |
| **Low · Review output could be exposed if stored in the deployment root.** | The isolated review output stayed in a temporary directory outside the repository. The handoff lives under excluded `docs/`. Added `project_v2/` and dotenv patterns to deployment exclusions. |

## Additional checks

- User-entered titles and messages use DOM text nodes or input values. The app renders the timeline from validated minute ranges and recognized block types.
- A rejected storage write kept the original personal record and the current draft. Retrying after storage returned succeeded.
- Git ignores dotenv files, and the project includes a Claude Code deny rule for reading them. The rule covers the Read tool, not shell commands such as `cat`. The only credential is the OpenAI API key, which lives in a Vercel environment variable and never reaches the browser or the repository. HTTP checks on production returned 404 for the course materials, this report, agent settings, the dotenv path, and Git configuration.
- Personal information remains in local storage for this browser and origin, unless the person asks for an AI comparison. Anyone sharing the same browser profile can see its saved plan. Clearing the site's storage removes it.
- The saved personal reading goal uses a separate local storage key. Its writes use the same lock-and-revision pattern as plan confirmation. Page writes also verify the confirmed goal identity and scheduled reading task. Tests verified that a stale tab, a failed storage write, and an archived plan for a different goal preserved the latest page count. Sample reading progress lives in memory.

## AI comparison route · December 1, 2026

**Compare with AI** sends the options on screen to `POST /api/compare`, a Vercel function that calls OpenAI's `gpt-6-luna` through the Responses API and returns a short text comparison. The route reads and changes no stored data, and the app has no accounts, so there is no sign-in to check. It does spend money, so the checks focus on limiting cost and keeping the key secret.

| Check | What the route does | How it was verified |
| --- | --- | --- |
| Key stays server-side | The function reads `OPENAI_API_KEY` from the Vercel environment. The browser only calls `/api/compare`. Without a key, or once the balance runs out, the route returns 503 and the page explains that the comparison is unavailable. | A scan of every commit and blob in the Git history, including unreachable objects, found no key. A production HTTP check returned 404 for `/api/_lib/compare.js`. Unit tests cover the missing-key, invalid-key, and insufficient-balance responses. Real production calls succeeded in 3–8 seconds. |
| Token cap | `max_output_tokens` is 2,000 with low reasoning effort. The prompt asks for under 110 words. Incomplete replies and refusals are discarded. | Unit tests assert the cap and the 502 for incomplete, refused, and empty replies. |
| Rate limit | Fifty comparisons per IP address every 10 minutes and 200 per server instance per hour. The per-IP limit is high because visitors at the project fair may share one campus IP address. The counter lives in memory, so it resets on a cold start and each instance keeps its own count. The prepaid balance is the hard cap. | A unit test covers the per-IP and per-instance limits and the reset. |
| Spending limit | Billing uses prepaid OpenAI credit ($19.95 on December 1), so spending stops when the balance runs out. The in-code limits slow abuse but don't bound total spend. On December 1 the project owner lowered the monthly budget from $100 and confirmed that auto-recharge is off. | Confirmed by the project owner in the OpenAI dashboard. A typical comparison costs about $0.0003, so a full hourly instance limit costs about $0.06, or about $0.25 if every reply used the whole token cap. Failed calls are not retried, so one request bills at most one call. |
| Input validation | POST only, same-origin `Origin` header, a JSON body of up to 8,000 characters, two or three options, and bounded lists, minutes, and text. Control characters and angle brackets are removed. The server builds the prompt from validated fields. | Unit tests cover the method, cross-site and missing origins, malformed JSON, oversized bodies, unknown block types, newline removal, and a task name that tries to close the data tag. |
| Prompt injection | Task names are labeled as data inside `<plan_options>`, and angle brackets are stripped so a name can't close that tag. A crafted request can still steer the model off task, but the reply goes only to that caller, within the token cap and rate limit. The page renders the reply with text nodes, never HTML. | Browser check of the rendered report. Code review of `src/ai-compare.js`. |
| Privacy | Nothing is sent until someone clicks **Compare with AI**. The note beside the button and the homepage both say what is sent. The route stores nothing and sends `store: false`, so OpenAI doesn't keep the response for later retrieval. The organization doesn't opt into sharing API data for training. | Browser check that no request is sent before the click. |

The origin check stops other websites from using a visitor's browser to spend the budget. It does not stop scripts that forge headers, which is why the rate limit and spending limit exist.

## Fresh-session review · December 1, 2026

A new Claude Code subagent with no access to this conversation reviewed the whole project read-only. It read the code and the full Git history, probed the production site with GET requests and requests rejected before the model is called, and made no model calls. The implementation session reproduced the findings, applied the fixes below, and corrected this report where the review found it inaccurate.

| Finding | Response |
| --- | --- |
| **Medium · One script can lock other visitors out of the AI comparison.** The rate limit lives in each instance's memory. A loop that fills the 200-per-hour instance cap blocks everyone that instance serves for up to an hour, and visitors behind one campus IP share a single per-IP allowance. | **Accepted for the fair.** Only the optional comparison is affected; the cards and timeline still show every trade-off. A durable fix moves the counters to a shared store or a Vercel Firewall rate-limit rule. |
| **Low–Medium · The code limits don't bound total spend.** Counts reset on cold starts and multiply across instances, a retry could bill twice for one request, and older deployments kept older code and the key. | **Fixed.** Retries are off (`maxRetries: 0`, unit test). Deployments with the AI route other than the current production deployment were removed. The prepaid balance, with auto-recharge off, remains the hard bound. |
| **Low · A task name could close the `<plan_options>` tag** and steer the model at the owner's expense. | **Fixed.** Angle brackets are stripped from every text field, and a unit test checks that the prompt keeps a single closing tag. Steering within the token cap remains possible and is limited to the caller's own reply. |
| **Low · The origin check compares against the request's own host headers** rather than a fixed allowlist, and ignores the scheme. | **Accepted.** Vercel sets the forwarded host, and a cross-site browser request can't change it. The check only stops other websites from spending the budget through a visitor's browser. |
| **Low · The client IP comes from `x-real-ip`, then `x-forwarded-for`.** | **Accepted on Vercel**, which overwrites both headers. Another host would need a different source. |
| **Low · No security headers** such as a Content Security Policy, `frame-ancestors`, or `X-Content-Type-Options`. | **Accepted for now.** The app has no HTML sinks. Headers in a `vercel.json` would also stop another site from framing the page to trick a click on **Confirm plan**. |
| **Informational · The deny rule covers the Read tool only.** | Noted above. No dotenv file exists; the key lives only in Vercel. |
| **Informational · Error codes reveal when the balance has run out.** | **Accepted** so that the page can explain why the comparison is unavailable. |
| **Informational · Vercel's Security Checkpoint challenged this machine's IP** after the automated tests and probes. | It cleared on its own within about half an hour. An ordinary browser passes the challenge. |

The review also found three statements in this report inaccurate: the word limit, the claim that `git grep` proves the history is clean, and the description of the spending limit as the hard cap. Each was corrected above.
