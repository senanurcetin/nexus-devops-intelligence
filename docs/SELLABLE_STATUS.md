# Sellable status

Tracks [`docs/agent/SELLABLE_WORK_PROMPT.md`](agent/SELLABLE_WORK_PROMPT.md). Done means every engineering line is
checked with evidence and every owner line is listed for Sena with exact steps.

Approved prices (Sena, 18 Dec 2026): Snapshot review USD 150, Review Pack USD 450, Assisted self-hosted install
USD 300. Sales channel, delivery days, refund rule, terms and tax setup are **proposals, waiting for Sena**.

## Engineering checklist

| # | Item | Status | Evidence |
| --- | --- | --- | --- |
| E1 | All docs, README and tests show exactly the three approved prices; nothing else claims to be decided | Done | PR #226: `docs/pricing.json`, `tests/pricing-guard.test.mjs` |
| E2 | Each service has a written scope: inputs, deliverable, delivery target (calendar days, proposal), exclusions, re-run rule, acceptance | Done | `docs/services/SERVICES.md` (M2 PR) |
| E3 | One command produces a customer report from a public repository, deterministic and tested offline | Done | `npm run review:report`, `tests/review-report.test.mjs` (golden md/json, rate-limit, token checks). Live run on `senanurcetin/nexusena-devops-intelligence`, 18 Dec 2026: 5 GitHub requests (budget 9), all 4 sources verified, exit 0 |
| E4 | The report includes read-only workflow-file observations, labelled not an audit | Done | `src/lib/nexusena-workflow-hygiene.mjs`, `tests/workflow-hygiene.test.mjs`. Live run on `senanurcetin/nexusena-devops-intelligence`, 18 Dec 2026 14:38 UTC: 13 GitHub requests (budget 18, anonymous quota 55 to 42), 8 workflow files read, 3 observations, each checked against the file |
| E5 | Sample report from Sena's own public repository, gallery images and a PDF | Done | [`docs/samples/`](samples/README.md): Markdown, JSON, 3-page PDF and 4 gallery PNGs (2400 x 1800), labelled SAMPLE and unsigned. First made 18 Dec 2026, made again 31 Dec 2026 with 0.6.0 and 14 + 2 anonymous GETs; all 6 report links returned HTTP 200 |
| E6 | Intake questions, delivery runbook with measured time per service, handover message drafts | Open | M6 |
| E7 | Service terms, data-handling note and refund proposal as marked DRAFTS | Open | M7 |
| E8 | Ready-to-paste marketplace listing kit | Open | M8 |
| E9 | Client data can never land in the repository (gitignore and CI guard, tested) | Open | M9 |
| E10 | Windows local test result fixed or explained; CI green on main; tagged release ships it | Open | M0 finding below, M9 |

## Needs Sena

- Choose the channel (recommended: Upwork Project Catalog) and publish the listing(s) from the kit.
- Approve delivery days, the refund rule, the service terms and the data-handling note.
- Update her Upwork profile for this offer (skills such as GitHub Actions and CI/CD, a portfolio item with the sample report).
- Sign off section 7 of every customer report and deliver it herself.
- Before the first payout: decide the tax setup with an accountant (mali müşavir).
- Optional, not needed for selling: the device and screen-reader review in #49. Upstash in #7 is not needed.

## M0 baseline (18 Dec 2026)

Start SHA: `180f3cc75ea2d5af3b034dd3a14753f0c777bc7e` (main, after PR #224). Environment: Windows 11 Home 10.0.26300,
Node v24.13.0, npm 11.6.2, Git Bash.

| Command | Result | Notes |
| --- | --- | --- |
| `npm ci` | PASS | 73 packages added. A first attempt failed with `EPERM` on `lightningcss.win32-x64-msvc.node` because a leftover local `next dev` process held the file; after stopping it, PASS. |
| `npm test` | PASS | 597 tests: 591 pass, 0 fail, 6 skipped. |
| `npm run typecheck` | PASS | `tsc --noEmit`, no errors. |
| `npm run build` | PASS | Next.js 16.5.1 production build. Side effect: the build rewrites the tracked `AGENTS.md`, `next-env.d.ts` and `tsconfig.json`; they were restored with `git checkout`. To fix in M9. |
| `npm audit --omit=dev` / `npm audit` | PASS | 0 vulnerabilities each. |

**Windows test result.** The failure reported on 17 Dec 2026 in `tests/nexusena-local-check.test.mjs` does not reproduce
at this SHA: that file passes 13/13. Its name and error were not recorded at the time, so the earlier cause is
unknown. No test fails on this machine now. The 6 skips are all symlink tests that skip themselves because this
Windows host refuses symlink creation (`EPERM`, no Developer Mode); Linux CI runs them:

- `Digest-matched JSON file works; tamper/symlink/oversize rejected`
- `local checker never follows .git HEAD or config file symlinks`
- `File reader rejects malformed JSON, symlink and oversize inventory`
- `real on-disk symlinks outside the project are blocked where supported`
- `Receipt path traversal and symlink are forbidden`
- `Manifest must be a bounded regular file without symlink`
