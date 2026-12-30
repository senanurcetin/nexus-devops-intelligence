# Paid services

Three fixed-price services around the free, MIT-licensed NEXUSENA DevOps Intelligence. Prices are owner-approved
(18 Dec 2026, source: [`../pricing.json`](../pricing.json)). **Delivery targets, sales channel, refund rule and terms
are proposals, waiting for Sena.** Service terms draft: `SERVICE_TERMS_DRAFT.md` (M7).

None of these services is a security audit, a vulnerability assessment, a dependency review, a production
reliability rating, an AI root cause or an approval to merge, release or deploy.

## At a glance

| | Snapshot review | Review Pack | Assisted self-hosted install |
| --- | --- | --- | --- |
| Price (fixed, approved) | USD 150 | USD 450 | USD 300 |
| Repositories | 1 public | up to 3 public | 1 public (deploy gate) |
| You get | 1 evidence report | 1 report per repository + 1 re-run within 7 days | Install runbook, deploy-gate pull request, handover notes |
| Delivery target (proposal) | 4 calendar days | 6 calendar days | 5 calendar days, plus an optional session you schedule |
| Access we need | none | none | none |

Delivery targets are the earlier proposal of 2 and 4 business days, converted to calendar days so a weekend fits
inside them (marketplaces such as Upwork count calendar days). The clock starts when all requirements below are
received.

## Common rules (all services)

- **Public repositories only.** We read them anonymously through the public GitHub REST API (GET requests only, within
  the documented request budgets). We never ask for tokens, passwords, SSH keys, private logs or customer data, and
  never need write access.
- **Point in time.** Each report shows the UTC time its data was received. GitHub can change minutes later.
- **Sample limits.** At most the 10 most recent workflow runs and 5 open pull requests per repository, plus the
  repository's workflow files (from M4). Older activity is not inspected.
- **Human-checked.** Every finding links to its GitHub source and is opened and checked by the reviewer before
  delivery; the report ends with a human sign-off.
- **Out of scope for every service:** private repositories, security or dependency audits, penetration testing,
  remediation or code changes (except the deploy-gate pull request in the install), monitoring, on-call, uptime or
  response-time commitments, ongoing support.

## 1. Snapshot review - USD 150

**You give us**
- The repository as `owner/name`, confirmed public.
- Optional: which workflows matter most to you, and your time zone.

**You get**
- One evidence report (Markdown and print-ready PDF) with: engagement record and tool version; sample limits; what the
  report does not prove; data handling; a findings table of up to 5 items, each with a source link and the reviewer's
  verification note; workflow hygiene observations (not a security audit); and the reviewer's sign-off.

**Delivered when** the signed report is sent to you through the order.

**Re-run:** not included. A later Snapshot is a new order.

## 2. Review Pack - USD 450

**You give us**
- Up to 3 repositories as `owner/name`, each confirmed public.
- Optional: which workflows matter most, and your time zone.

**You get**
- One report per repository, as in the Snapshot.
- One re-run of every report within 7 calendar days of delivery, on request. The re-run adds a "changed since first
  run" section. Differences are expected, because GitHub changes; they are not defects.

**Delivered when** all first reports are sent. The order closes 7 calendar days later, or when the re-run is sent,
whichever comes first.

## 3. Assisted self-hosted install - USD 300

The install runs on **your** host, by **you**. We never log in to your machines and never need access to your
GitHub account.

**You give us**
- The repository as `owner/name` (public) that should get the deploy gate.
- The Ubuntu host you will install on (Ubuntu 24.04 with Docker Engine 28 or newer; we do not need its address).
- Where you deploy from that repository (for example a GitHub Actions job), so the gate can be placed in front of it.

**You get**
- A step-by-step install runbook for the self-hosted Community edition: pull the signed image
  `ghcr.io/senanurcetin/nexusena-devops-intelligence`, verify its attestation, start it with Docker Compose bound to
  `127.0.0.1` only, and check it with the built-in acceptance script.
- Optional: a screen-share session that **you** schedule, in which you run the commands and we guide. We never take
  remote control.
- A pull request to your repository from our fork that adds the deploy-gate workflow
  ([`examples/deploy-gate.yml`](../../examples/deploy-gate.yml)): the deploy job runs only when CI finished on that
  commit with no failing and no pending check. A public repository accepts this pull request without giving anyone
  collaborator access; you review and merge it yourself.
- Handover notes: what was installed, how to update or remove it, and what the gate does and does not decide.

**Not included:** installing Docker or Ubuntu, other operating systems, Kubernetes, reverse proxies or public
exposure, private repositories, changes to your deploy scripts beyond adding the gate.

**Delivered when** the runbook and handover notes are sent and the deploy-gate pull request is open. Merging it is
your decision.

## When an order cannot be done

If a repository turns out to be private, archived, or has no GitHub Actions runs, we tell you before starting and you
can name another repository. If GitHub rate limits or outages block data, the report says so for each source instead
of guessing; we retry within the delivery target. What happens when a target is missed is part of the refund
proposal in the terms draft (M7), waiting for Sena.
