# NEXUS DevOps Intelligence - product definition

Status: 17 Dec 2026. Version under definition: 0.4.0. Launch tracking: [`LAUNCH_CHECKLIST.md`](LAUNCH_CHECKLIST.md).

## One sentence

A read-only tool that turns a repository's GitHub Actions runs, commit checks and pull requests into a short,
source-linked evidence view, so a maintainer can answer "is this commit safe to ship, and why did CI fail?" in
minutes instead of clicking through dozens of pages.

## Target users

| Segment | Who | What they use | Why they come |
| --- | --- | --- | --- |
| Primary | Maintainers of open-source repositories with 5-50 active contributors | Web explorer, CLI, GitHub Action | Triage red CI and stale PRs without write access or a paid CI analytics tool |
| Secondary | Small software teams (2-15 engineers) on GitHub Actions | Self-hosted Docker install, deploy gate Action | Gate deploys on commit checks and keep a trail of why a deploy was allowed |
| Tertiary | AI coding agent users (Claude Code, Codex, Jarvis) | MCP server, JSON CLI output | Give an agent a bounded, citeable view of CI state instead of raw API dumps |

Not for: enterprises that need SSO, audit retention, private-repository SaaS hosting or an uptime SLA.

## Problem it solves

1. GitHub's own UI spreads CI evidence over runs, jobs, check suites and PR pages; there is no single
   "what is the state of this commit and why" answer.
2. Existing CI analytics products are paid SaaS that need broad token scopes and store your data.
3. Agents and scripts that ask "can I deploy this SHA?" need a stable, machine-readable answer with a
   fail-closed default when checks are pending or missing.

## What ships (v0.4.0 scope)

| Surface | Status | Notes |
| --- | --- | --- |
| Web explorer (Next.js) | Live on Vercel Hobby as a public, non-commercial demo | Public repositories, read-only, rate-limited |
| Self-hosted Docker (Community) | Image builds in CI; acceptance on native Ubuntu tracked in L5-L7 | Localhost-only, no token needed, read-only root FS, non-root distroless runtime |
| CLI `nexus-commit-checks` | Shipped | JSON output; schema documented in L2 |
| GitHub Action (`action.yml`) | Shipped | Deploy gate; pending-checks input in L4 |
| MCP server for agents | Shipped | Read-only tools, used by Jarvis |

Principles that stay fixed: read-only GitHub access, no secrets stored, fail closed on missing evidence,
every claim links to its GitHub source.

## Pricing model

Open core with paid services. The software stays MIT; money comes from work around it, not from a license.

| Tier | Price | What the buyer gets | State |
| --- | --- | --- | --- |
| Community | Free, MIT | Everything in this repository: web explorer, Docker, CLI, Action, MCP | Live |
| Starter review | USD 120 fixed | One public repository, CI/PR evidence report, findings table (up to 5 items), 3 days | Decided 18 Dec 2026, sold on Upwork |
| Standard review | USD 300 fixed | Up to 3 public repositories, report each, one re-run within 7 days, 5 days | Decided 18 Dec 2026, sold on Upwork |
| Advanced review | USD 450 fixed | One repository, report plus a deploy gate workflow added by pull request, 7 days | Decided 18 Dec 2026, sold on Upwork |

Why this model: a hosted multi-tenant SaaS is not allowed on Vercel Hobby and would need paid hosting; a Pro
license would need new premium code in a separate private codebase. Fixed-scope services need neither and use the
existing, tested product. Prices sit at the low end of fixed-scope CI review offers because the deliverable is a
bounded evidence digest, not a security audit, and must never be sold as one
(market scan and wording: [`CUSTOMER_REVIEW_DELIVERABLE_TEMPLATE_DRAFT.md`](CUSTOMER_REVIEW_DELIVERABLE_TEMPLATE_DRAFT.md) section 8).

Out of scope for every paid tier: private repositories, security or dependency audits, remediation, monitoring,
on-call, uptime commitments.

## What success looks like in the first 90 days

| Measure | Target |
| --- | --- |
| Community installs (Docker pulls or Action uses visible on GitHub) | 25 |
| External issues or discussions opened | 10 |
| Paid engagements (after owner approval of prices) | 3 |
| CI on `main` | Green on every merge |

## Commercial decisions

Prices, currency, sales channel, refund rule and the tax setup were decided on 18 Dec 2026 with sources in
[`COMMERCIAL_DECISIONS_2026-12-18.md`](COMMERCIAL_DECISIONS_2026-12-18.md).

## Steps that still need the owner

Publishing the Upwork catalog offer under her name, opening the sole proprietorship with a mali müşavir before the
first payout, and any spend. Engineering does not create payment accounts, publish prices as final, or open paid
plans. See [`COMMERCIAL_READINESS_2026-10-29.md`](COMMERCIAL_READINESS_2026-10-29.md).
