# v0.4.0 launch checklist

Status: 17 Dec 2026. All engineering items L1-L10 are done; v0.4.0 (free Community edition) is released. Paid tiers wait for O3 and O4. Product scope and pricing: [`PRODUCT_DEFINITION.md`](PRODUCT_DEFINITION.md).
Rule for every item: one PR, tests and CI green before merge, evidence (PR, run or file) written in the last column.

## Engineering items (closed by PRs)

| ID | Item | Issue | State | Evidence |
| --- | --- | --- | --- | --- |
| L1 | Product definition and this checklist | - | Done | #208 |
| L2 | Document the CLI JSON output schema | #175 | Done | #211 |
| L3 | Example workflow that gates a deploy on commit checks | #173 | Done | #210 |
| L4 | Action input `fail-on-pending` | #174 | Done | #210 |
| L5 | Docker Compose acceptance on native Ubuntu (GitHub-hosted `ubuntu-24.04` VM with Docker Engine, not WSL or Docker Desktop) | #181 | Done | #209, run 50141308302 |
| L6 | Docker failure modes: port in use, no network, daemon stopped | #182 | Done | #209, run 50141308302 |
| L7 | Image vulnerability scan (Trivy) in CI, inherited Debian CVEs documented | #183 | Done | #212, [note](IMAGE_VULNERABILITY_NOTE_2026-12-17.md) |
| L8 | Pending dependency updates merged | #205 #206 | Done | #205, #206 |
| L9 | README quick start (5 minutes, Docker and Action) and links to pricing and support | - | Done | #213 |
| L10 | Release v0.4.0: changelog, tag on the exact green SHA, GitHub release notes with evidence links | - | Done | [v0.4.0](https://github.com/senanurcetin/nexusena-devops-intelligence/releases/tag/v0.4.0) on `37f8b1d` |

## Owner items (cannot be closed by engineering alone)

| ID | Item | Issue | Why it waits |
| --- | --- | --- | --- |
| O1 | Free Redis cross-instance throttling check | #7 | Not needed for launch: demo stays single-instance ([decisions](COMMERCIAL_DECISIONS_2026-12-18.md)) |
| O2 | Human device and screen-reader review of the protected Preview | #49 | Needs a person with the device |
| O3 | Prices, currency, refund rule, channel | - | Prices owner-approved 18 Dec 2026: Snapshot USD 150, Review Pack USD 450, Assisted install USD 300 ([pricing.json](pricing.json)). Channel, delivery days and refund rule: proposal, waiting for Sena ([decisions](COMMERCIAL_DECISIONS_2026-12-18.md)) |
| O4 | Payment route, terms, tax entity | - | Proposal, waiting for Sena: sell through a marketplace that handles payment; merchants of record (Paddle, Polar) do not accept these human services; tax setup decided with an accountant before the first payout |

## Launch gate

v0.4.0 is tagged when L1-L10 are closed and CI is green on the tagged SHA. Paid tiers are announced only after O3
and O4; until then the release is the free Community edition and the pricing table stays marked as a proposal.
