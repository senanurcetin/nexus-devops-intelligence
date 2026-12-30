# Commit checks JSON output (`nexusena.devops.commit-checks/v1`)

`node scripts/jarvis-commit-checks.mjs --json owner/repo FULL_SHA` (also `npx nexusena-commit-checks --json ...`) prints one
JSON object. The same object is returned by the MCP tool and built by `buildCommitCheckReport` in
`src/lib/nexusena-commit-checks.mjs`. Fields are added only in a new schema version; consumers should ignore unknown fields.

Exit codes: `0` no failing record in the sample, `1` at least one failing record, `2` usage or validation error,
`3` no verified source (`coverage: "none"`).

## Top-level fields

| Field | Type | Meaning |
| --- | --- | --- |
| `schema` | string | Always `"nexusena.devops.commit-checks/v1"` |
| `generated_at_utc` | string (ISO 8601) | When the report was built |
| `repository` | string | `owner/repo` as requested |
| `commit_sha` | string | Lowercase 40- or 64-character SHA as requested |
| `access` | object | `{ "mode": "read_only", "write_actions": [], "paid_api_used": false }`, fixed |
| `sources` | object | `checks` and `commit_statuses`, each one of `verified`, `rate_limited`, `not_found`, `invalid`, `unavailable` |
| `coverage` | string | `both_sources`, `checks_only`, `commit_statuses_only` or `none` (no verified source; nothing can be inferred) |
| `sampled_records` | integer | Number of entries in `items` |
| `truncated` | object | `checks` and `commit_statuses` booleans; `true` when GitHub reported more records than were read (max 100 each) |
| `counts` | object | `failure`, `pending`, `success`, `other` integer counts over `items` |
| `observed_state` | string | `failure_observed`, `pending_observed`, `no_failure_in_sample` or `no_records_in_sample` |
| `items` | array of record | Every sampled check run and commit status (see below) |
| `attention` | array of record | Failing and pending records only, failures first, at most 20 |
| `limitations` | array of string | Fixed statements about what the report does not prove |

## Record fields (`items[]`, `attention[]`)

| Field | Type | Meaning |
| --- | --- | --- |
| `kind` | string | `check_run` (Checks API) or `commit_status` (Statuses API) |
| `id` | integer | GitHub check run id; only on `check_run` |
| `provider` | string | `github-actions`, `circleci`, `vercel` or `other`, from the app slug or name |
| `name` | string | Check name or status context, control characters removed, max 160 characters |
| `outcome` | string | `failure`, `pending`, `success` or `other` |
| `reported_status` | string | GitHub's raw status (`queued`, `in_progress`, `completed`) or status state |
| `reported_conclusion` | string or null | GitHub's raw conclusion for check runs; `null` for commit statuses or unfinished runs |
| `source_url` | string | `https://github.com/<repo>/commit/<sha>/checks` |
| `inspection_hint` | string | Where to look next; not a verified root cause |

Outcome mapping for check runs: not `completed` -> `pending`; `action_required` -> `pending` (needs a person, not a
test failure); `failure`, `timed_out`, `startup_failure` -> `failure`; `success` -> `success`; anything else
(`neutral`, `skipped`, `cancelled`, `stale`) -> `other`. Commit statuses `error` and `failure` -> `failure`; only the
newest state of each context is kept.

## Example

```json
{
  "schema": "nexusena.devops.commit-checks/v1",
  "generated_at_utc": "2026-12-17T19:40:00.000Z",
  "repository": "octo/repo",
  "commit_sha": "2397f4ba10001e3126760ba8b033cad43658b261",
  "access": { "mode": "read_only", "write_actions": [], "paid_api_used": false },
  "sources": { "checks": "verified", "commit_statuses": "verified" },
  "coverage": "both_sources",
  "sampled_records": 2,
  "truncated": { "checks": false, "commit_statuses": false },
  "counts": { "failure": 1, "pending": 0, "success": 1, "other": 0 },
  "observed_state": "failure_observed",
  "items": [
    {
      "kind": "check_run", "id": 101, "provider": "github-actions", "name": "test",
      "outcome": "failure", "reported_status": "completed", "reported_conclusion": "failure",
      "source_url": "https://github.com/octo/repo/commit/2397f4ba10001e3126760ba8b033cad43658b261/checks",
      "inspection_hint": "Inspect the failing test output in the original job logs."
    },
    {
      "kind": "commit_status", "provider": "vercel", "name": "Vercel",
      "outcome": "success", "reported_status": "success", "reported_conclusion": null,
      "source_url": "https://github.com/octo/repo/commit/2397f4ba10001e3126760ba8b033cad43658b261/checks",
      "inspection_hint": "Open the original check or commit-status details; this summary does not include logs."
    }
  ],
  "attention": ["... the failing check_run record above ..."],
  "limitations": ["... five fixed strings ..."]
}
```

`inspection_hint` texts above are illustrative; the exact wording comes from the code.
