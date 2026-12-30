# Work prompt: make NEXUSENA DevOps Intelligence sellable

You own the repository senanurcetin/nexusena-devops-intelligence. Your job is to keep working, milestone by
milestone, until the three paid services below can be sold and delivered for real. "Sellable" is defined by the
checklist in section 3, not by feel. Read AGENTS.md, CONTRIBUTING.md, docs/PRODUCT_DEFINITION.md,
docs/COMMERCIAL_DECISIONS_2026-12-18.md, docs/LAUNCH_CHECKLIST.md and
docs/CUSTOMER_REVIEW_DELIVERABLE_TEMPLATE_DRAFT.md before you change anything. Start from the current main
(v0.5.0, 441d89b on 18 Dec 2026) and record the exact SHA you start from.

## 1. Approved prices (owner decision, 18 Dec 2026, in Sena's own words: "Devops fiyatları okey")

Sena approved these three fixed prices. They are the only prices. Use them exactly, in USD:

| Service | Price | Scope (from the v0.4.0 proposal she approved) |
| --- | --- | --- |
| Snapshot review | USD 150 fixed | One public repository, CI/PR evidence report, human-checked findings table (up to 5 items) |
| Review Pack | USD 450 fixed | Up to 3 public repositories, a report for each, one re-run within 7 days |
| Assisted self-hosted install | USD 300 fixed | Docker install on the customer's own Ubuntu host, deploy-gate workflow wired to one repository, handover notes |

PR #217 (18 Dec 2026) replaced these with Starter USD 120 / Standard USD 300 / Advanced USD 450 and marked
channel, refund rule and tax setup as "decided". Sena did not approve those. Correct it (milestone M1).
Everything else commercial (sales channel, delivery days, refund rule, terms, tax entity) stays a PROPOSAL until
Sena approves it in writing; label it that way everywhere.

## 2. Context you need (researched 18 Dec 2026; re-check before relying on it)

- Merchants of record do not fit these services. Paddle's acceptable use policy bars "human services that are not
  related to a software offering", including "pure consulting or advisory services" and "IT services"
  (https://paddle.com/support/aup/). Polar's policy excludes "human services" and "technical support and repair
  services" (https://polar.sh/legal/acceptable-use-policy). Do not build a Paddle or Polar checkout for these
  services.
- Recommended channel (proposal, Sena decides): Upwork Project Catalog. Sena has a public Upwork freelancer
  profile that can take work, with 0 completed jobs and 0 reviews. Upwork reviews every catalog project before it
  is published, counts delivery in calendar days, lets the buyer request a refund when a deadline is missed, and
  cancels the order if mandatory requirements are not given within 48 hours
  (https://www.upwork.com/resources/how-to-create-project-catalog-service). Upwork's freelancer fee is reported as
  variable, 0-15% per contract, shown before each contract (third-party summary:
  https://www.elevatepay.co/blog/upwork-freelancer-service-fee); never promise a net amount.
- Comparable offers set the buyer's expectations: a CI/CD pipeline audit on Contra from USD 400, about one week,
  a written report with findings ranked by risk and effort, quick wins and a target pipeline, read-only access or
  sanitized config, NDA on request, "an audit, not implementation"
  (https://contra.com/s/WkMNWLO6-cicd-pipeline-audit-git-hub-actions-docker-and-aws); a Fiverr pipeline hardening
  tier at USD 245, 7 days, 1 revision, sample report extract in the gallery, changes delivered as pull requests the
  buyer approves (https://fiverr.com/marloncos/do-devsecops-pipeline-security-assessment). Our reports must look at
  least this concrete, while never claiming to be a security audit.
- Hosting: the Vercel demo is a Hobby (non-commercial) deployment and must stay non-commercial. GitHub Pages is
  "not intended for or allowed to be used as a free web-hosting service to run your online business"
  (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). So the sales page is
  the marketplace listing; the repository only documents the services and links to the listing once Sena adds it.

## 3. Definition of done ("sellable" checklist)

Keep this checklist in docs/SELLABLE_STATUS.md, with evidence (PR, run ID, file) per line. Done means every
engineering line is checked with evidence and every owner line is listed for Sena with exact steps.

Engineering (yours):
- [ ] E1 All docs, README and tests show exactly the three approved prices; nothing else claims to be decided.
- [ ] E2 Each service has a written scope: inputs, deliverable, delivery target (calendar days, marked proposal),
      exclusions, re-run rule, acceptance.
- [ ] E3 One command produces a customer report from a public repository, deterministic and tested offline.
- [ ] E4 The report includes read-only workflow-file observations (section M4), clearly labelled not an audit.
- [ ] E5 A sample report built from Sena's own public repository exists, plus gallery images and a PDF.
- [ ] E6 Intake questions, a step-by-step delivery runbook with measured time per service, and handover message
      drafts exist.
- [ ] E7 Service terms, privacy/data-handling note and refund proposal exist as clearly marked DRAFTS.
- [ ] E8 A ready-to-paste marketplace listing kit exists (titles, descriptions, tiers, FAQ, requirements, gallery).
- [ ] E9 Client data can never land in the repository (gitignore + CI guard, tested).
- [ ] E10 The Windows-only local test failure is fixed or explained; CI green on main; a tagged release ships it.

Owner (Sena's, never yours): publish the listing, approve delivery days, refund rule, channel and terms, sign off
each customer report, tax entity, any account or spend. See section 6.

## 4. Milestones (in order; each is one or more small PRs)

M0 Baseline. Pull main, record the SHA, run `npm ci`, `npm test`, `npm run typecheck`, `npm run build` on this
Windows machine. Find the test that fails locally on Windows (it also fails on main) and record its name and
error. Create docs/SELLABLE_STATUS.md with the checklist above.
Acceptance: status file merged; exact command output summarised with PASS / FAIL / NOT RUN per command.

M1 Correct the commercial record. Add docs/pricing.json as the single source (three services, USD, prices above,
status "owner-approved 2026-12-18"). Update PRODUCT_DEFINITION.md, COMMERCIAL_DECISIONS_2026-12-18.md,
LAUNCH_CHECKLIST.md (O3), README "At a glance" and CUSTOMER_REVIEW_DELIVERABLE_TEMPLATE_DRAFT.md section 8.
Relabel channel, delivery days, refund rule and tax setup as "proposal, waiting for Sena". Add a test that fails if
any Markdown file states a service price that is not in pricing.json (it must catch "USD 120" and "Standard USD 300").
Acceptance: test green; `grep -rn "USD 120"` finds nothing outside history files you mark as superseded.

M2 Service definitions. docs/services/SERVICES.md, one section per service: what the buyer gives, what they get,
delivery target in calendar days (keep the earlier proposal, 2 and 4 business days, converted and marked
"proposal"), what is out of scope (private repos, security or dependency audits, remediation, monitoring, on-call,
uptime), how a re-run works, and when the order counts as delivered.
Assisted install must need no write access, no SSH, no passwords and no tokens from the customer: the customer runs
the commands on their own host from a runbook, optionally during a screen-share session the buyer schedules; the
deploy-gate workflow is offered as a pull request from a fork, which a public repository accepts without
collaborator access. Remove the "collaborator invite" requirement from every draft.
Acceptance: a reviewer can answer "what exactly do I get for USD 150 / 450 / 300" from this file alone.

M3 Report generator. Add `npm run review:report -- owner/repo [--out <dir>] [--rerun-of <report.json>]`. It reuses
the existing digest and commit-check code (no new GitHub endpoints beyond M4), writes report.md and report.json
(versioned schema, e.g. `nexus.review-report/v1`) that fill sections 1-7 of the template: engagement record, tool
SHA, UTC receipt time, sample limits, "what this does not prove", data handling, findings table (max 5, each with a
source link and an empty "reviewer verification" cell), and an unsigned human sign-off block. Rate-limited or
missing sources are reported as such, never filled in. `--rerun-of` adds a "changed since first run" section for the
Review Pack. Output goes to an ignored folder by default (`engagements/`). Add print-ready HTML (free, local) so a
PDF can be made with the browser's print dialog.
Tests: offline, synthetic fixtures only, golden-file tests for md and json, a test that a rate-limited fixture
yields an explicit "rate_limited" section, and a test that no report contains a token-like string.
Acceptance: `npm test`, typecheck and build green; the command runs end to end against one of Sena's own public
repositories within the anonymous rate limit, and you record the request count.

M4 More value, still read-only. Add workflow-file observations: read the repository's `.github/workflows/*.yml`
through public read-only GET requests and report, per workflow, facts such as: no top-level `permissions` block;
third-party actions not pinned to a full commit SHA; jobs without `timeout-minutes`; PR workflows without
`concurrency`; use of `pull_request_target` (flag for human review only); no dependency caching where a package
manager is detected. Label the section "Workflow hygiene observations (not a security audit)". Keep a strict request
budget, add it to the README's request-count table, prefer no new runtime dependency (if a YAML parser is needed,
justify one well-known package in the PR and pin it). Treat all YAML content as untrusted input.
Tests: synthetic workflow fixtures for each observation, including malformed YAML and oversized files.
Acceptance: observations appear in report.md/json with file links; budget test green.

M5 Sample report and gallery. Run the generator on senanurcetin/nexusena-devops-intelligence (Sena's own public
repository; never another project's). Commit docs/samples/sample-snapshot-report.md, its PDF, and 3-4 gallery PNGs
(report first page, findings table, workflow observations, deploy-gate job summary) sized for a marketplace gallery.
Leave the human sign-off block visibly unsigned and say "sample".
Acceptance: files merged; every link in the sample opens a public GitHub page.

M6 Intake and delivery. docs/services/INTAKE.md: the buyer requirement questions to paste into the listing
(repository `owner/name`, confirm it is public, which workflows matter most, deploy target for the install, buyer
time zone) and a list of things never to ask for (tokens, passwords, SSH keys, private logs, customer data).
docs/services/DELIVERY_RUNBOOK.md: step-by-step for Sena per service, with the time each step took you on the
sample (measured, not guessed), the checks she does before signing section 7, and how to hand over.
docs/services/MESSAGES_DRAFT.md: short buyer message drafts (order received, delivered, re-run done, install
session), written plainly, no exclamation marks, for Sena to send herself.
Acceptance: a dry run of the runbook on the sample produces the same report.

M7 Terms drafts. docs/services/SERVICE_TERMS_DRAFT.md (scope, exclusions, delivery target, refund proposal:
"a missed target is answered by a revised date or a refund of the unfinished part"; liability limited to the fee;
when sold through a marketplace, the marketplace terms apply first), docs/services/DATA_HANDLING_DRAFT.md (what is
collected for an order, that work happens on Sena's own machine, that reports are kept locally and deleted a set
number of days after delivery, proposed 30, and are never committed), and an NDA stance (Sena may sign a buyer's NDA;
the tool needs none). Every file starts with: "DRAFT. Not in force until Sena approves it. Not legal advice."
Acceptance: files merged; no draft claims to be accepted or in force.

M8 Listing kit. docs/services/LISTING_KIT_DRAFT.md with paste-ready text. Recommended structure (proposal): listing A
"CI and pull request evidence review" with Snapshot USD 150 and Review Pack USD 450; listing B "Self-hosted install
and deploy gate" at USD 300. For each: title, description (first lines say what the buyer gets and that it is not a
security audit), tiers, delivery days (proposal), requirements from M6, FAQ (access, data handling, NDA, what is out
of scope, re-run), tags/skills, gallery list from M5. Add a README "Paid services" section with the three prices, a
link to docs/services/SERVICES.md and the sentence "Order link: added when the listing is live."
Acceptance: Sena can publish by copy and paste without editing facts.

M9 Guard and release. Ignore `engagements/` and `*.client.*`; add a CI step and a test that fail if a report file
with an engagement marker is committed. Fix the Windows-only test from M0 (or document why it cannot pass on
Windows and skip it there with a reason). Update CHANGELOG, tag the next minor release on the exact green SHA, and
let the existing release workflow publish the image.
Acceptance: release notes link the evidence; SELLABLE_STATUS.md has every engineering line checked.

## 5. Limits (hard rules)

1. Work only in senanurcetin/nexusena-devops-intelligence. Do not touch other repositories, Vercel, Upwork, Paddle,
   Upstash or any other service account.
2. One branch and PR per change. Keep CI green; merge only when CI is green on the PR. Never force-push to main and
   never push directly to main.
3. No paid services, no new accounts, no new paid CI minutes beyond the existing workflows, no hosted deploys.
   Anything that needs an account, a payment, accepting terms, publishing a listing or a legal decision goes on the
   "Needs Sena" list instead.
4. No secrets in the repository: no tokens, keys, `.env` values, personal data or client data. Sena's contact line
   already in README stays as it is; add no new personal data.
5. Never contact customers, never post publicly (no listings, social posts, discussions, issues on other repos,
   marketplace messages). Merging docs and releases in this repository is allowed.
6. No real client data. Tests use synthetic fixtures only; live runs only against Sena's own public repositories.
7. Keep every existing principle: read-only GitHub access, GET only, bounded request budgets, fail closed on missing
   evidence, every claim linked to its source, never describe the output as a security audit, a merge/release
   approval or an AI root cause.
8. Report truthfully: for every check write PASS, FAIL or NOT RUN with the exact command, SHA and environment. Never
   call something done, tested or accepted without the evidence; say what you did not test.
9. Do not change the approved prices. Do not mark any other commercial item as decided.

## 6. Reporting

After each milestone, write a short milestone report in this chat: what merged (PR links), checks with
PASS/FAIL/NOT RUN, what was not tested, and a "Needs Sena" list. Then continue with the next milestone. Stop and
wait only when the next milestone is blocked by something only Sena can do, when a limit above would be broken, or
when CI on main turns red and you cannot fix it in one PR. When everything in section 3 is done, write a final report
in Turkish for Sena: what she can sell now, what she must do next, step by step.

"Needs Sena" (keep this list current):
- Choose the channel (recommended: Upwork Project Catalog) and publish the listing(s) from the kit.
- Approve delivery days, the refund rule, the service terms and the data-handling note.
- Update her Upwork profile for this offer (skills such as GitHub Actions and CI/CD, a portfolio item with the
  sample report).
- Sign off section 7 of every customer report and deliver it herself.
- Before the first payout: decide the tax setup with an accountant (mali müşavir).
- Optional, not needed for selling: the device and screen-reader review in #49; Upstash in #7 is not needed.
