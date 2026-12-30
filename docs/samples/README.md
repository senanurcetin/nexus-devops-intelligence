# Sample report and gallery

A **sample** Snapshot review report, made on the maintainer's own public repository
([`senanurcetin/nexus-devops-intelligence`](https://github.com/senanurcetin/nexus-devops-intelligence))
to show what a customer receives. It is not a customer deliverable: the human sign-off in
section 7 is intentionally left unsigned.

| File | What it is |
| --- | --- |
| [sample-snapshot-report.md](sample-snapshot-report.md) | The report as Markdown |
| [sample-snapshot-report.pdf](sample-snapshot-report.pdf) | The same report, print-ready (A4, 3 pages) |
| [sample-snapshot-report.json](sample-snapshot-report.json) | Machine-readable report, schema `nexus.review-report/v1` |
| [gallery/gallery-1-report.png](gallery/gallery-1-report.png) | Engagement record, sources and summary |
| [gallery/gallery-2-findings.png](gallery/gallery-2-findings.png) | Findings and the unsigned human sign-off |
| [gallery/gallery-3-workflow-observations.png](gallery/gallery-3-workflow-observations.png) | Workflow hygiene observations (not a security audit) |
| [gallery/gallery-4-deploy-gate-summary.png](gallery/gallery-4-deploy-gate-summary.png) | The deploy-gate job summary text for one commit |

## How it was made

```sh
npm run review:report -- senanurcetin/nexus-devops-intelligence --sample --out engagements/sample-m5
node --import tsx scripts/review-gallery.mjs engagements/sample-m5/report.json engagements/sample-m5 \
  --gate-sha 50e969f0c603dec1ce4e3435a3be21fd39dfeb3f
```

- Report: 13 anonymous GitHub GET requests (budget 18), all 5 sources verified, 0 findings,
  3 workflow observations. Generated 18 Dec 2026 by tool version 0.5.0 at `50e969f`.
- PDF and PNGs: rendered locally with headless Chrome (no service, no upload). Images are
  1200 x 900 CSS pixels at 2x scale (2400 x 1800).
- Gallery 4: 2 more anonymous GET requests for commit `50e969f`: 5 checks passing, 0 failing,
  0 pending at the time it was taken.
- Re-rendered on 30 Dec 2026 from the committed JSON after the brand name changed to NEXUSENA. The
  report data is still the 18 Dec 2026 snapshot; gallery 4 was read again for the same commit, with
  the same result.
- Every link in the report was opened and returned HTTP 200 (5 links, all on `https://github.com`).
