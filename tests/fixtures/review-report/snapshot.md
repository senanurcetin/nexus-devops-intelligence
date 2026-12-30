# Repository CI/PR evidence report: example-org/example-repo

Schema `nexusena.review-report/v1`. Generated 2026-12-18T10:00:30.000Z. Not a security audit. Unsigned until section 7 is signed.

## 1. Engagement record

| Field | Value |
| --- | --- |
| Repository reviewed | [example-org/example-repo](https://github.com/example-org/example-repo) |
| Service | Snapshot review |
| Requested by / reviewed by | ... / ... |
| Review date (UTC) | 2026-12-18T10:00:30.000Z |
| Tool version | NEXUSENA DevOps Intelligence 0.0.0-test (ffffffffffffffffffffffffffffffffffffffff) |
| How it was produced | `npm run review:report -- example-org/example-repo` |
| GitHub requests | 8 of a 18-request budget, anonymous GET only |

### Sources

| Source | State | HTTP | Received (UTC) |
| --- | --- | --- | --- |
| workflow_runs | verified | 200 | 2026-12-18T10:00:01.000Z |
| pull_requests | verified | 200 | 2026-12-18T10:00:02.000Z |
| commit_check_runs | verified | - | 2026-12-18T10:00:05.000Z |
| commit_statuses | verified | - | 2026-12-18T10:00:05.000Z |
| workflow_files | verified | - | 2026-12-18T10:00:30.000Z |

## 2. Summary

- Posture: Confirmed signals in sampled records
- Workflow runs inspected: 3, confirmed failures: 2
- Open pull requests inspected: 2, reported conflicts: 1, merge state unknown: 0
- Newest sampled commit [aaaaaaaaaaaa](https://github.com/example-org/example-repo/commit/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa): failure_observed, 1 success, 1 failure, 0 pending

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
- The report is kept outside any repository and is not committed.

## 6. Findings and reviewer notes

| # | Evidence link | Reported signal | Suggested next step | Reviewer verification | Next human action |
| --- | --- | --- | --- | --- | --- |
| 1 | [Resolve confirmed merge conflict · \#7](https://github.com/example-org/example-repo/pull/7) | GitHub reports conflicting mergeability | Open the PR to inspect the conflicting files and base branch. Resolve conflicts in GitHub or locally after review. |  |  |
| 2 | [Inspect failed workflow · Deploy \| \<b\>prod\</b\> \[redacted\]](https://github.com/example-org/example-repo/actions/runs/103) | GitHub conclusion: failure | Open the original GitHub Actions run to review logs, affected jobs and any retry history before assigning a cause. |  |  |
| 3 | [Inspect failed workflow · Deploy \| \<b\>prod\</b\> \[redacted\]](https://github.com/example-org/example-repo/actions/runs/102) | GitHub conclusion: failure | Open the original GitHub Actions run to review logs, affected jobs and any retry history before assigning a cause. |  |  |

## Workflow hygiene observations (not a security audit)

| File | Observation | Detail |
| --- | --- | --- |
| [ci.yml](https://github.com/example-org/example-repo/blob/main/.github/workflows/ci.yml) | No top-level permissions block | Token permissions fall back to the repository default |
| [ci.yml](https://github.com/example-org/example-repo/blob/main/.github/workflows/ci.yml) | Pull request workflow without concurrency | Superseded pull request runs are not cancelled |
| [ci.yml](https://github.com/example-org/example-repo/blob/main/.github/workflows/ci.yml) | Job without timeout-minutes | Job "test" uses the 360-minute default |
| [ci.yml](https://github.com/example-org/example-repo/blob/main/.github/workflows/ci.yml) | Third-party action not pinned to a full commit SHA | vendor/setup@v3 |
| [ci.yml](https://github.com/example-org/example-repo/blob/main/.github/workflows/ci.yml) | Package manager used without dependency caching | "npm ci" without a cache setting |

1 workflow file(s) read. Facts from a bounded line scan of the workflow files on the default branch. Not a security audit; each item needs a human check at the linked file.

## 7. Human sign-off

NOT SIGNED. Reviewed by: ............................ Date: ............

The reviewer confirms the links in the findings table were opened and the statements match their sources, and that no merge or release decision was taken from this document alone.

