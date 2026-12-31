# Changelog

## Unreleased

- Review report: the first gallery image shows the whole summary instead of cutting it off, links in tables wrap between words, and a sample report says that it is published in the repository.

## 0.6.0 — 31 December 2026 — NEXUSENA names

**Scope:** NEXUS is now NEXUSENA in the GitHub Action, the CLI, the self-hosted setup and the container image. The release also has the review report command and one fix to the advice for pending checks. Output fields are unchanged.

### New and fixed

- `npm run review:report -- owner/name` writes a review report for a public repository as JSON, Markdown and print-ready HTML (PR #228). It reads anonymously, with at most 18 requests, and includes facts about workflow files such as missing permissions or timeouts (PR #229). It is not a security audit.
- A pending check or status no longer gets the advice for a failed one (PR #230).
- Dependencies: Next.js 16.5.3 and lucide-react 1.94.0 (PR #234).

### New names

- Schema ids start with `nexusena.` (`nexusena.devops.commit-checks/v1`, `nexusena.devops.jarvis-digest/v1`, `nexusena.devops.watchlist/v1`, `nexusena.devops.local-check/v1`, `nexusena.devops.pricing/v1`, `nexusena.review-report/v1`). **Consumers that compare the id must accept the new one.**
- The CLI is `nexusena-commit-checks`. Settings are `NEXUSENA_*`; the settings that installed services use are still read under their `NEXUS_*` name when the new one is not set.
- Response headers are `X-Nexusena-Rate-Limit-Source` and `X-Nexusena-Rate-Limit-Mode`.
- Compose service `nexusena`, image `nexusena-devops-community`. Before updating a running Compose installation, run `docker compose down` with the old checkout, because the old container holds port 3000.
- The repository is `senanurcetin/nexusena-devops-intelligence`. GitHub redirects old web and git addresses, but **not** the `uses:` line of a workflow: change it to `senanurcetin/nexusena-devops-intelligence@v0.6.0`.
- The Action's name is "NEXUSENA commit checks" (it was "NEXUS commit checks").
- Images from 0.6.0 on are published to `ghcr.io/senanurcetin/nexusena-devops-intelligence`. The `0.4.0` and `0.5.0` images stay at `ghcr.io/senanurcetin/nexus-devops-intelligence`.
- Windows task `NEXUSENA-DevOps-Local` and systemd unit `nexusena-devops.service`. The installers replace the old ones; tasks and units that are not reinstalled still start through the old script names.

## 0.5.0 — 18 December 2026 — 3D signal scene, published images

**Scope:** the dashboard UI and release images. The Action and CLI behave as in 0.4.0; the hosted Vercel demo is unchanged until #49.

- Dashboard: 3D signal scene in the hero (three.js 0.187.0, @react-three/fiber 9.8.2) showing the loaded workflow outcomes and PR merge-state buckets as bars. Client-only, decorative with a screen-reader text twin, reduced-motion aware, static fallback without WebGL, no extra requests (PR #218). The bundle loads on browser idle and never in Save-Data mode (PR #222).
- Release images are published to `ghcr.io/senanurcetin/nexus-devops-intelligence` (linux/amd64, linux/arm64) with an SBOM, max-mode provenance and a GitHub attestation; each is scanned before push and accepted on native Ubuntu after an anonymous pull (PR #215). `0.4.0` is published from tag `v0.4.0`, digest `sha256:994b90959dd751b1a94252e12c55529ff86728117e1bc63c338436a0f6170735` (run 50303797996). The first publish (run 50151637562) also added a `latest` tag; that version was republished without it and the old `latest`-only version was removed on 18 Dec 2026 (PR #219). No `latest` tag is added any more.
- GHCR cleanup workflow for a stale `latest` tag or an orphaned attestation tag, guarded to never remove a release tag (PRs #219, #221).

## 0.4.0 — 17 December 2026 — deploy gate, Docker acceptance on Ubuntu

**Scope:** the `action.yml` GitHub Action, the `nexus-commit-checks` CLI and, for the first time, the self-hosted Community Docker setup. The hosted Vercel demo is unchanged.

- Action: new input `fail-on-pending` (default `"false"`) fails the step while a check or status is still pending (#174, PR #210).
- `examples/deploy-gate.yml`: deploy only after CI finished with no failing and no pending record (#173, PR #210).
- `docs/COMMIT_CHECKS_JSON.md` documents every field of the CLI `--json` output; a test keeps it in sync with the code (#175, PR #211).
- Docker: Compose acceptance and failure modes (busy port, no network, stopped daemon) run on a native Ubuntu 24.04 VM in CI on every PR, on `main` and weekly (#181, #182, PR #209).
- Docker: base images refreshed; the image has no CRITICAL, HIGH or fixable finding; the Trivy scan fails on any fixable HIGH or CRITICAL finding; remaining records are documented (#183, PR #212).
- Product definition, pricing proposal and launch checklist in `docs/` (PR #208). Dependency updates #205, #206.
- The commit-checks MCP server reports the package version `0.4.0`.

## 0.3.0 — 10 December 2026 — truncation warning and CLI help

**Scope:** the `action.yml` GitHub Action and the `nexus-commit-checks` CLI, as in 0.2.0. The self-hosted dashboard and Docker setup are still not part of this release track.

- The Action's job summary now says when GitHub returned a truncated sample of check runs or commit statuses, so the counts are not read as complete (#171, PR #184).
- The CLI accepts `--help` / `-h` and `--version`. Both exit `0` without contacting GitHub; `--help` lists the exit codes (#170, PR #185).
- The commit-checks MCP server reports the package version `0.3.0`.

## 0.2.0 — 4 November 2026 — commit-checks Action and CLI

**Scope:** this release covers the `action.yml` GitHub Action ([Marketplace](https://github.com/marketplace/actions/nexusena-commit-checks)) and the `nexus-commit-checks` CLI. The self-hosted dashboard and Docker setup are not part of this release; their acceptance is tracked in issue #81.

- Added a composite GitHub Action (`action.yml`) that summarizes the GitHub Checks and commit statuses for one exact SHA, writes a job-summary table and exposes `coverage`, `failure-count`, `pending-count` and `success-count` outputs. It needs no `npm install` and only sends GET requests to `api.github.com`.
- Added an `nexus-commit-checks` `bin` entry and `npm run commit-checks` for the existing CLI.
- Added Dependabot (npm and GitHub Actions), a CodeQL workflow and an action self-test workflow.
- Moved the dated release/QA history from README.md verbatim to `docs/STATUS_HISTORY.md`; README now starts with the three quick starts.

## Unreleased — 18 October 2026 — Community Docker candidate (PR #80, merged 28 October 2026)

**Release state: NO-GO / not tagged.** The repository's `0.1.0` package metadata is not a public Community release; hosted Vercel Preview/Production continue to have separate authorization and older deployment sources. The current candidate must not be advertised as a verified Windows/Ubuntu installer.

- Added an opt-in Next.js standalone multi-stage Node 22 Docker candidate, Docker Compose host loopback mapping (`127.0.0.1:3000`), non-root runtime and a default-deny Docker context. This is **source packaging**, not independently accepted image/runtime security.
- Added a local-only six-request smoke script for the homepage and five malformed public-repository API endpoints; it does not perform real upstream GitHub requests.
- Added [Docker-only Windows and Linux setup and troubleshooting instructions](docs/COMMUNITY_SELF_HOSTED.md). Host Node/npm is optional; `curl.exe` and `curl` checks are available.
- Added [source/version/image identity and manual release requirements](docs/COMMUNITY_VERSIONING_AND_INSTALLATION.md), and version-parity plus installation-source test coverage. Integrated the branch with the current main commercial strategy (zero mandatory free pilot users).
- **NOT RUN on this latest head:** fresh npm dependency install, full test suite, typecheck/build, Docker image and Compose, image digest scan, host binding, Windows/Ubuntu acceptance. See [issue #81](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/81). No new GitHub Actions/CI, Preview, Production, tag or paid service was triggered by this work.

## Unreleased — 13 October 2026

- [PR #21](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/21) corrects the PRs needing inspection metric to include unknown merge states without inventing conflicts or counting drafts/clean PRs. Two additional unit tests plus Next.js route assertion; manual **78/78** tests, TypeScript/build, audit (0 findings) and real GitHub HTTP smoke passed. Controlled Chromium 375/1440px displayed the correct card value; axe A/AA 0 automated violations, 26 passes/viewport. [QA record](docs/pr-inspection-count-browser-qa-2026-10-13.md).

- Established a standalone public Next.js repository independent from Ops-Copilot.
- Implemented bounded anonymous read-only GitHub Actions and PR APIs, and evidence-linked investigation recommendations.
- Committed `package-lock.json`; verified a clean cloud installation using `npm ci`.
- Passed 24 unit tests, the full TypeScript check and Next.js 15.5.9 production build in a temporary Vercel sandbox.
- Added `npm run smoke:http`; the homepage, malformed repository errors and live public GitHub samples passed.
- GitHub HTTP 403 with `x-ratelimit-remaining: 0` is correctly categorized as rate-limited.
- Added Next.js route-handler integration tests and process-local request deduplication/limiting; manually verified 33 tests and production build.
- Upgraded Next.js to 15.5.27, overrode PostCSS 8.5.30 and Sharp 0.35.5, and committed the exact npm-generated lockfile.
- Clean `npm ci` and `npm audit --omit=dev --json` passed; **zero production audit findings** on 13 October 2026.
- Resolved security tracking issue #2 in PR #3.
- Migrated dashboard to Tailwind CSS 4.3.3 and `@tailwindcss/postcss`, removed legacy Tailwind 3 config and Autoprefixer.
- Full npm audit (production + development) found zero vulnerabilities at time checked; 33 tests, typecheck and build passed with the committed lockfile.
- Raised secondary-text contrast: axe-core WCAG 2/2.1 A/AA automated checks reported zero violations at 375px and 1440px after correction; Chromium mobile/tablet/desktop responsive checks passed.
- Manually checked rapid repository switching, stale responses, independent API error panels, keyboard search focus and the public read-only HTTP endpoints.
- **Remaining release gates:** platform-wide rate limiting via Vercel WAF and final preview/manual accessibility review. This repository has not been publicly deployed.
- In [PR #8](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/8), independently settled Actions and PR panels, added accessible loading status announcements and safe non-JSON WAF 429 handling.
- Six new regression tests: **39/39 total passed**. Full manual npm audit: 0 findings. Chromium at 375/768/1440 and axe-core WCAG A/AA: 0 reported automated violations in tested error states.
- In [PR #9](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/9), added Next.js response security headers and corresponding HTTP/Node regression checks.
- **41/41 tests**, full TypeScript check, production build and manual live API smoke passed with the new headers. Full npm audit showed 0 findings at verification time.
- The limited CSP prevents framing, objects and unsafe base URLs; it is not a full script/style CSP and does not replace Vercel WAF rate limiting.
- Added a second browser-engine validation using Firefox 157.0 at 375/768/1440px; no horizontal overflow, failed forms or page JS errors. axe-core WCAG A/AA: 0 automated violations in the controlled error-state flow. Human screen-reader and WebKit coverage remain open.
- [PR #10](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/10) corrected workflow outcome classification and evidence-based failed-run suggestions; four new tests bring the manually verified suite to **45/45**. TypeScript, Next production build and real public API smoke passed.
- Added a third browser engine, **Playwright WebKit 27.2**, at 375/768/1440 px. No overflow, uncaught JS errors, failed invalid-repo validation or keyboard focus issues; axe-core WCAG A/AA: 0 automated violations in controlled API-error states.
- Browser testing does not substitute for human screen-reader and real-device review. Platform-wide WAF protection and public preview remain outstanding.
- [PR #11](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/11) handles GitHub secondary rate-limit 403 responses, including Retry-After and documented error messages, without retries; ordinary access-denied responses stay restricted.
- Three offline API regressions bring the manual suite to **48/48**; production build, TypeScript, full npm audit and real GitHub HTTP smoke passed in a temporary cloud sandbox.
- Added [human screen-reader acceptance checklist](docs/MANUAL_ACCESSIBILITY_ACCEPTANCE.md). Actual NVDA/VoiceOver verification and real screenshot artifact upload remain pending; the latter was blocked by secure file-transfer controls.
- [PR #12](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/12) forwards safely validated 1–3600s Retry-After hints through both public APIs and the dashboard. Invalid/oversized headers are discarded, 429s remain no-store, and no automatic retries are introduced.
- Nine offline regressions bring the suite to **57/57 passed**; manual clean install, TypeScript, production build, full npm audit (0 findings), and real-data localhost HTTP smoke passed.
- [PR #13](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/13) validates repository inputs before the process-local request gate, preserving 400/no-store under saturation and 503/no-store for legitimate overload.
- Two new Next.js route regression tests: **59/59 manually verified**, TypeScript/build/audit and production HTTP checks passed.
- [PR #14](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/14) adds accessible independent refresh for read-only Actions and PR panels, per-panel loading states and stale repository response cancellation. Manual Chromium 375/1440px mock-error/regression checks and axe WCAG A/AA scans passed with zero automated violations; full 59-test suite, build, typecheck and npm audit passed.
- [PR #15](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/15) fixes hidden GitHub rate limiting on PR detail fetches: any detail 403/429 rate limit returns 429/no-store instead of misleading HTTP 200, using the longest validated Retry-After across affected details. Non-rate-limit failures remain unknown.
- **64/64 manually verified tests**, full TypeScript check and production build passed; full npm audit showed 0 findings at the time checked. Real public Actions/PR localhost HTTP smoke passed. No CI or deployment.
- [PR #16](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/16) limits PR-detail GETs to two concurrent calls, skips unscheduled detail requests once any quota failure is observed, and keeps the longest safe Retry-After from requests already in flight. Three new regression tests bring the manually verified suite to **67/67**; TypeScript, build, full audit and live HTTP smoke passed.
- [PR #17](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/17) adds accessible, request-scoped slow PR feedback after 2.5 seconds, clearing on completion or repository switches with no extra GitHub requests. Manual Chromium 375/1440px slow-response/race QA, axe A/AA (0 violations), 67/67 tests, full build/audit and real HTTP smoke passed. Controlled five-PR fixture measured 243ms/482ms at simulated 80ms/160ms detail delays.
- [PR #19](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/19) adds a zero-dependency, Vercel-only **per-instance** 20/60s public API throttle, secure edge-IP source selection, bounded hashed bucket storage and safe local 429 responses before GitHub calls. Six new regressions; **73/73** tests, TypeScript, production build, full npm audit (0 findings) and real HTTP smoke manually passed. This is not a cross-instance limiter and does not close the WAF gate.
- [PR #20](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/20) unifies equivalent expanded/compressed IPv6 and IPv4-mapped IPv6 source addresses in the existing Hobby local rate-limiter key. Three new tests bring the manually verified suite to **76/76**; TypeScript, production build, npm audit (0 findings), and real GitHub HTTP smoke passed. Platform-wide edge WAF is still not enforced.
- No GitHub Actions or CircleCI jobs were configured or run.

**Not yet released:** Platform-wide rate limiting, final manual cross-browser/screen-reader review and public preview deployment remain pending.
