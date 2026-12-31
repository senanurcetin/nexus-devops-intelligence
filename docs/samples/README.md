# Sample report and gallery

A **sample** Snapshot review report, made on the maintainer's own public repository
([`senanurcetin/nexusena-devops-intelligence`](https://github.com/senanurcetin/nexusena-devops-intelligence))
to show what a customer receives. It is not a customer deliverable: the human sign-off in
section 7 is intentionally left unsigned.

| File | What it is |
| --- | --- |
| [sample-snapshot-report.md](sample-snapshot-report.md) | The report as Markdown |
| [sample-snapshot-report.pdf](sample-snapshot-report.pdf) | The same report, print-ready (A4, 3 pages) |
| [sample-snapshot-report.json](sample-snapshot-report.json) | Machine-readable report, schema `nexusena.review-report/v1` |
| [gallery/gallery-1-report.png](gallery/gallery-1-report.png) | Engagement record, sources and summary |
| [gallery/gallery-2-findings.png](gallery/gallery-2-findings.png) | Findings and the unsigned human sign-off |
| [gallery/gallery-3-workflow-observations.png](gallery/gallery-3-workflow-observations.png) | Workflow hygiene observations (not a security audit) |
| [gallery/gallery-4-deploy-gate-summary.png](gallery/gallery-4-deploy-gate-summary.png) | The deploy-gate job summary text for one commit |

## How it was made

```sh
npm run review:report -- senanurcetin/nexusena-devops-intelligence --sample --out engagements/sample-0.6.0
node --import tsx scripts/review-gallery.mjs engagements/sample-0.6.0/report.json engagements/sample-0.6.0 \
  --gate-sha ab188a333f5d0632e8bed6e828817f93362be837
```

- Report: 14 anonymous GitHub GET requests (budget 18), all 5 sources verified, 1 finding (GitHub had
  not reported the merge state of PR #239), 3 workflow observations. Generated 31 Dec 2026 by tool
  version 0.6.0 at `ab188a3`.
- PDF and PNGs: rendered locally with headless Chrome (no service, no upload). Images are
  1200 x 900 CSS pixels at 2x scale (2400 x 1800).
- Gallery 4: 2 more anonymous GET requests for commit `ab188a3`: 5 checks passing, 0 failing,
  0 pending at the time it was taken.
- Every link in the report was opened without signing in and returned HTTP 200 (6 links, all on
  `https://github.com`).
- This replaces the sample of 18 Dec 2026, which was made with 0.5.0 under the name NEXUS.
