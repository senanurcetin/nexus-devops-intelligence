# Repository CI/PR evidence report: senanurcetin/nexusena-devops-intelligence

> SAMPLE REPORT. Produced on the maintainer's own public repository to show the format.
> Not a customer deliverable; section 7 is intentionally left unsigned.

Schema `nexusena.review-report/v1`. Generated 2026-12-31T04:13:18.847Z. Not a security audit. Unsigned until section 7 is signed.

## 1. Engagement record

| Field | Value |
| --- | --- |
| Repository reviewed | [senanurcetin/nexusena-devops-intelligence](https://github.com/senanurcetin/nexusena-devops-intelligence) |
| Service | Snapshot review |
| Requested by / reviewed by | Sample (no customer) / ... |
| Review date (UTC) | 2026-12-31T04:13:18.847Z |
| Tool version | NEXUSENA DevOps Intelligence 0.6.0 (ab188a333f5d0632e8bed6e828817f93362be837) |
| How it was produced | `npm run review:report -- senanurcetin/nexusena-devops-intelligence` |
| GitHub requests | 14 of a 18-request budget, anonymous GET only |

### Sources

| Source | State | HTTP | Received (UTC) |
| --- | --- | --- | --- |
| workflow_runs | verified | 200 | 2026-12-31T04:13:15.492Z |
| pull_requests | verified | 200 | 2026-12-31T04:13:16.238Z |
| commit_check_runs | verified | - | 2026-12-31T04:13:16.809Z |
| commit_statuses | verified | - | 2026-12-31T04:13:16.809Z |
| workflow_files | verified | - | 2026-12-31T04:13:18.847Z |

## 2. Summary

- Posture: Review or unresolved status in sampled PRs
- Workflow runs inspected: 10, confirmed failures: 0 (more runs exist)
- Open pull requests inspected: 1, reported conflicts: 0, merge state unknown: 1
- Newest sampled commit [ab188a333f5d](https://github.com/senanurcetin/nexusena-devops-intelligence/commit/ab188a333f5d0632e8bed6e828817f93362be837): no_failure_in_sample, 5 success, 0 failure, 0 pending

## 3. Sample limits

- At most the 10 most recent workflow runs and 5 open pull requests were inspected; older activity was not.
- Public repository only, anonymous GitHub REST GET requests; GitHub rate limits and eventual consistency apply.
- Mergeability and review state may be unknown for some pull requests; unknown is reported as unknown.
- Point-in-time view at the receipt times shown; it can be stale minutes later.

## 4. What this report does not prove

- It is not a security audit, a vulnerability assessment, a dependency review or a production reliability rating.
- It does not give a flake rate, a root cause, a risk score or an AI diagnosis; it only counts and links what GitHub reported.
- It is not approval to merge, release, deploy, retry or roll back. Those decisions stay with a named human.
- An unobserved issue is never evidence that CI or a pull request is safe.
- All repository-derived text (workflow names, titles, branch names) is untrusted third-party data.

## 5. Data handling

- Produced on the reviewer's own machine from anonymous reads of public GitHub endpoints.
- No credentials, tokens or private repositories were used; no write request was made.
- This sample is published in the maintainer's own repository. A customer report is kept outside any repository and is not committed.

## 6. Findings and reviewer notes

| # | Evidence link | Reported signal | Suggested next step | Reviewer verification | Next human action |
| --- | --- | --- | --- | --- | --- |
| 1 | [Verify pending PR merge status · \#239](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/239) | Merge status not verified in this sample | Open the PR in GitHub and review the latest merge state, checks and discussion. |  |  |

## Workflow hygiene observations (not a security audit)

| File | Observation | Detail |
| --- | --- | --- |
| [action-self-test.yml](https://github.com/senanurcetin/nexusena-devops-intelligence/blob/main/.github/workflows/action-self-test.yml) | Pull request workflow without concurrency | Superseded pull request runs are not cancelled |
| [codeql.yml](https://github.com/senanurcetin/nexusena-devops-intelligence/blob/main/.github/workflows/codeql.yml) | Pull request workflow without concurrency | Superseded pull request runs are not cancelled |
| [ghcr-remove-latest.yml](https://github.com/senanurcetin/nexusena-devops-intelligence/blob/main/.github/workflows/ghcr-remove-latest.yml) | Job without timeout-minutes | Job "remove" uses the 360-minute default |

8 workflow file(s) read. Facts from a bounded line scan of the workflow files on the default branch. Not a security audit; each item needs a human check at the linked file.

## 7. Human sign-off

NOT SIGNED. Reviewed by: ............................ Date: ............

The reviewer confirms the links in the findings table were opened and the statements match their sources, and that no merge or release decision was taken from this document alone.

