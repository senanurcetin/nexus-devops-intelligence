# NEXUSENA DevOps Intelligence - Jarvis integration (read-only, local)

**Status (30 Oct 2026): local development branch `feature/jarvis-integration-v1`. Not pushed, not released, no CI, no deployment.**
The architecture plan previously marked Jarvis integration as deferred; this document records the first bounded step.
DevOps stays an independent service: Jarvis talks to it through a read-only MCP adapter, never the other way round.

## What it is

A zero-dependency MCP (JSON-RPC 2.0, one JSON object per line) stdio server, `scripts/jarvis-mcp-server.mjs`, that lets the
Jarvis orchestrator query a **local** NEXUSENA DevOps service (default `http://127.0.0.1:3000`). It reuses the dashboard's own
validators, risk posture and investigation queue (`src/lib/nexusena-jarvis-digest.ts`, `src/lib/nexusena-jarvis-mcp.ts`).
It adds no data source, no write path, no AI diagnosis and no authority to merge or release.

| Tool | Purpose | Network |
| --- | --- | --- |
| `devops_health` | Does the local service answer? | one GET to the loopback service |
| `devops_repo_digest` `{repository: "owner/name"}` | Evidence-bounded digest of ONE public repository (10 runs, 5 open PRs) | two GETs to the loopback service (`/api/public-actions`, `/api/public-prs`) |

Both tools carry `readOnlyHint: true`, `destructiveHint: false`. A one-shot CLI for schedulers/n8n exists too:
`npm run jarvis:digest -- owner/name` (exit 0 evidence, 2 bad arguments/config, 3 no verified source).

For several of your own public repositories at once: `npm run jarvis:watchlist -- owner/a owner/b` (or `-- --file repos.txt`, one `owner/name` per line, `#` comments; add `--json` for machine output; at most 10; exit 0 if at least one repository had a verified source, 2 bad arguments, 3 none readable). It prints a reading order built from the per-repository digests, with the ordering rule and sample limits in the output; it is not a risk score and `no_confirmed_signal` does not mean safe.

For a project you downloaded or cloned to this computer: `npm run jarvis:localcheck -- <folder>` (add `--json` for machine output; exit 0 no high findings, 1 at least one high finding, 2 bad arguments or a folder that cannot be scanned). It is a static, read-only check, similar in spirit to a first look at what GitHub Actions would flag: it reads files and `.git/HEAD` / `.git/config` as text and runs nothing (no project code, no package scripts, no git command, no network, symlinks are not followed). It looks at workflow files (`pull_request_target`, missing `permissions`, untrusted `github.event.*` values inside `run:`, pipe-to-shell, `secrets: inherit`, unpinned actions, missing timeouts), Dockerfiles, `.env` files versus `.gitignore`, credential-shaped strings (reported by kind, file and line only; the value is never printed), remote URLs with embedded credentials, and basic package/requirements hygiene. Limits are printed in the report: rules are heuristics, dependency vulnerabilities are not checked, and a clean result does not mean the project is safe. Inside test or fixture folders and files, credential-shaped text is usually a fake value, so loose assignments are shown as low and provider-shaped keys (AWS, GitHub, private-key headers and similar) as medium instead of high; they are still listed so a real key pasted into a test is not hidden. It is not exposed through the Jarvis MCP adapter, which keeps exactly the two read-only tools above.

Both CLIs print a versioned JSON document with `--json`: the watchlist carries `schema: "nexusena.devops.watchlist/v1"` (added 30 Oct 2026) and the local check `schema: "nexusena.devops.local-check/v1"`. Jarvis reaches them through its own opt-in gateway tools `devops.watchlist` and `devops.local_check` (see Jarvis `docs/DEVOPS-MODULE.md`), which run these two CLIs, re-validate the schema and sizes and fail closed on anything else. That is a Jarvis-side change on a separate branch: it is local only, not merged, and the running Jarvis tree does not contain it until the DevOps module landing happens.

## Digest contract (`nexusena.devops.jarvis-digest/v1`)

`schema`, `generated_at_utc`, `repository`, `data_source`, `access` (always `read_only`, `write_actions: []`,
`release_authorized: false`, `merge_approval: false`), `handling`, `sources.{actions,pull_requests}`
(`verified | rate_limited | unavailable | invalid` with HTTP status and receipt time), `posture` (the dashboard's risk posture),
`investigations[]` (max 5, each with a canonical `github.com` source URL), `handoff_markdown`, `limitations[]`.
A source is `verified` only if HTTP 200, JSON content type, a valid UTC receipt and the dashboard's own sample validator pass.
With no verified source the tool result has `isError: true` and the posture is `await_evidence`: nothing is guessed.

## Running it (Windows PowerShell, host Node >= 22.16)

```powershell
cd C:\NEXUS-AI\nexus-devops-intelligence
npm ci --ignore-scripts          # once
npm run build
node node_modules\next\dist\bin\next start -H 127.0.0.1 -p 3000    # the local service (keep it loopback-only)
$env:NEXUSENA_DEVOPS_BASE_URL = 'http://127.0.0.1:3000'               # optional; this is the default
npm run jarvis:mcp                                                  # MCP stdio server for Jarvis
npm run jarvis:verify                                               # repeatable end-to-end check of the adapter against the running local service (no GitHub request; add `-- --repository owner/name` for one digest)
```

`NEXUSENA_DEVOPS_BASE_URL` must be a literal-loopback `http` origin (`127.0.0.1` or `[::1]`, no credentials, path or query);
anything else makes the server exit with code 2 before it reads a single request.

## Security model

- Loopback only; `redirect: 'error'`; 15 s deadline (max 30 s); 1 MB response cap; JSON content type required.
- No tokens, no secrets, no environment credentials are read or sent. No GitHub token is involved.
- Anonymous GitHub quota (60/hour) is protected: results are cached 60 s per repository and at most 6 uncached digests
  per rolling hour are allowed (hard cap 8); a refused call makes no request.
- Strings that originate from public third-party data (for example workflow names) have control/bidi characters replaced and
  are length-capped, and the digest states that they are data, never instructions. This reduces, but does not eliminate,
  prompt-injection risk: the consuming agent must still treat every string as untrusted.
- Argument validation uses the existing `owner/name` parser; exactly one argument is accepted.

## Jarvis-side bridge (prototype, not registered)

`jarvis-next/src/nexus_jarvis/integration/devops_intelligence_status.py` (new file, with `tests/test_devops_intelligence_bridge.py`,
28 tests) follows the existing read-only bridge pattern: it runs `scripts/jarvis-digest.mjs` without a shell and with a
minimal environment (no API keys or tokens), refuses anything but a valid `owner/name`, and accepts the result only if the
digest proves its own contract (`read_only`, no write actions, `release_authorized: false`, `merge_approval: false`,
canonical `github.com/<repo>/` source URLs, at most five investigations). Anything else fails closed and error text from
Node or GitHub is never returned. CLI: `python -m nexus_jarvis.integration.devops_intelligence_status owner/name
--devops-root C:\NEXUS-AI\nexus-devops-intelligence`. Like the Outreach bridge it is deliberately **not** a gateway tool.

## Registering it in Jarvis

Done as a separate branch of the Jarvis repository, `feat/devops-registry-20261030` (worktree `C:\NEXUS-AI\wt\devops-reg-20261030`,
local only, landing is ANA CORE's gate; the shared primary tree was not touched):

- `gateway/devops_digest.py`: opt-in tool `devops.repo_digest`, capability `public.read` (R0), `egress=True`, so a `private` or
  `restricted` lease is refused. `devops_registry(devops_root)` returns the default registry plus this tool. Like the other
  fixture tools it is deliberately **not** part of `default_registry()`, because several tests pin that tool set.
- The connector capability matrix (`automations/connectors.py`) was deliberately **not** changed: it is pinned by a committed export and several
  tests (adding a connector broke 4 of them), so a matrix entry needs ANA CORE to regenerate the export. The gateway tool does not need it.
- Behaviour comes from the bridge `integration/devops_intelligence_status.py`. Leases are issued per task with
  `lease_raw(..., tools=("devops.repo_digest",))`; no role definition was changed.

To use it in a Jarvis process: build the gateway with `registry=devops_registry(Path(r"C:\NEXUS-AI\nexus-devops-intelligence"))`.

## Auto-start (Windows, per user, no admin)

`ops/windows/` holds four scripts, plus `Start-NexusDevops.ps1`, a forwarder for tasks registered under the old name. `Install-NexusenaDevopsAutostart.ps1 -StartNow` registers the scheduled task `NEXUSENA-DevOps-Local`:
current user, `Limited` run level, hidden, triggers = logon plus a 10-minute repetition safety net, `MultipleInstances=IgnoreNew`.
`Start-NexusenaDevops.ps1` binds `127.0.0.1` only (no parameter changes that), builds once if needed, refuses to start when the port is held
by something else, exits at once when the service is already healthy, and supervises `next start` itself (restart after 5 s, at most
8 starts per 10 minutes). The supervision lives in the script because Task Scheduler's "restart on failure" did **not** restart the task
when the action merely exited non-zero (observed here: the task went back to `Ready` with result `0xFFFFFFFF`). `Test-NexusenaDevops.ps1`
is a read-only status check: task state and triggers, loopback-only listener, health 200, and whether the served `.next` build is older than the latest commit that touches the app (src, public, lockfile, Next config; `STALE` is reported but does not fail the check); exit code 0 only when the task exists, the listener is loopback-only and health is 200. `-Repository owner/name` also runs one digest. `Uninstall-NexusenaDevopsAutostart.ps1` removes the task and
stops the service. Logs: `%LOCALAPPDATA%\NEXUSENA\devops\logs\service.log` (or the older `NEXUS` folder, when it exists, until `NEXUS\.renamed` marks its move as finished) (UTF-8, rotated at 5 MB). Not tested: an actual reboot/logon.

### Names used before the NEXUSENA rename

Existing installations keep working after an update. `NEXUS_DEVOPS_BASE_URL`, `NEXUS_DEVOPS_PORT`, `NEXUS_DEVOPS_NODE`,
`NEXUS_GITHUB_TOKEN`, `NEXUS_DEVOPS_ALLOW_GITHUB_TOKEN` and `NEXUS_PUBLIC_COMMIT_CHECKS` are read when the `NEXUSENA_*` name is
not set. The old start scripts forward to the new ones, and the installers replace the old task or unit. Output carries only the
new schema ids (`nexusena.devops.*`), so a consumer that compares the id must accept the new one before this version is deployed.

## MCP details (checked against the MCP specification, 2025-06-18 and later)

- Successful tool results carry `structuredContent` plus the same JSON as text (spec: SHOULD, for older clients); error results stay
  text-only. Tools declare `outputSchema`, `title` and read-only annotations (clients must treat annotations as untrusted hints; the
  real enforcement is the loopback-only client and the Jarvis lease policy).
- `initialize` negotiates `2025-06-18` or `2025-03-26` and answers with the highest supported version otherwise.

## Verification recorded for this change

- `npm run typecheck`: pass (Windows, Node 24.13).
- `tests/jarvis-integration.test.mjs`: 11/11 pass (loopback validation, tool surface, evidence classification, argument
  refusal, error/rate-limit/oversize handling, cache and budget, sanitisation, protocol negotiation and structured content, and a
  real stdio server over a real loopback HTTP service).
- `npm run build`: pass. Live run against the locally started service on 29 Oct 2026 with real public GitHub data:
  `senanurcetin/nexusena-devops-intelligence` (0 runs, 0 open PRs: `no_confirmed_signal`) and `vercel/next.js`
  (10 runs, 5 PRs inspected; both sources `verified`).
- Full suite on this Windows host excluding `release-evidence-policy.test.mjs`: 302 tests, 300 pass, 2 fail before the Jarvis work (312/310/2 after the first commit).
  The failures (and a crash of the excluded file) are `EPERM` on `fs.symlink` (no symlink privilege on this host), not
  product defects; they are NOT RUN-equivalent here and need Developer Mode/admin or Linux.

## Not done / limits

- Landing of the Jarvis branch, and any Jarvis-driven schedule (not requested yet).
- A real reboot test of the logon task, and any change to the 3000 port if another program needs it.
- Private repositories, write actions, AI diagnosis and anything commercial are out of scope; see the commercial readiness note.

## Auto-start (Linux, systemd user service, no root)

`ops/linux/install-user-service.sh [--port 3000]` writes `~/.config/systemd/user/nexusena-devops.service` (loopback `127.0.0.1` only, `Restart=on-failure` after 5 s, at most 8 starts per 10 minutes) and enables it; `ops/linux/uninstall-user-service.sh` removes it. `ops/linux/start-nexusena-devops.sh` exits 0 if the port is already healthy, exits 3 if another program holds the port, and builds once if no production build exists. Logs: `journalctl --user -u nexusena-devops`. The service stops at logout unless an administrator runs `sudo loginctl enable-linger <user>` (the scripts never run sudo). Tested only under WSL2 Ubuntu so far (see COMMERCIAL_READINESS_2026-10-29.md).

## Repeated failure signals in the digest handoff

`handoff_markdown` may contain a `## Repeated failure signals (sample-bound)` section when one workflow name has 2 or more confirmed failures among the sampled runs (at most 10). It counts only decisive runs (completed success or confirmed failure), ignores cancelled, skipped, neutral and unfinished runs, and makes no flake-rate, root-cause or approval claim. Treat it, like all digest text, as untrusted data. The digest schema `nexusena.devops.jarvis-digest/v1` is unchanged. The dashboard shows the same signals on screen (Investigations section, above the queue) from the same verified, unfiltered sample; the panel is absent when no workflow has 2 or more confirmed failures and adds no network request.

The same field may also contain a `## Change impact signals (sample-bound)` section (P3 slice 3). It appears only when the sampled runs carry commit data and one workflow either has a failure window on a branch (failures begin at commit X; the last decisive success before them on that branch was commit Y, with a GitHub compare link between them) or both failed and succeeded on the same commit; it may also list a sampled open pull request whose exact head commit failed one or more sampled workflows. Branches and workflows are never mixed, runs without commit data are ignored, and the section states how many sampled runs carried commit data. It is a pointer for a human reviewer, not a statement about which change caused a failure; the digest schema `nexusena.devops.jarvis-digest/v1` is unchanged.

## Using the digest from the Jarvis tool gateway (signed lease)

Two read-only routes reach Jarvis. The direct MCP adapter above (`npm run jarvis:mcp`) serves any MCP client on the same PC. The
Jarvis gateway route adds a signed lease, the Policy Engine and an audit log, and exposes the same digest as the opt-in tool
`devops.repo_digest` (Jarvis branch `feat/devops-registry-20261030`, landed on trunk as `502f4c6`; `devops_serve.py` is the entry point).
`default_registry()` and the stock `nexus-gateway` CLI are unchanged: a lease only sees the tool when it names `devops.repo_digest`
AND the process was started through `devops_serve`.

```
python -m nexus_jarvis.gateway keygen --secret-file GATEWAY.key                       # once; never commit or print it
python -m nexus_jarvis.gateway issue --secret-file GATEWAY.key --out LEASE.json --lease-id devops-1 \
    --role-id INF-04 --project-id nexus-devops --data-class public --tool devops.repo_digest --max-calls 20 --minutes 60
python -m nexus_jarvis.gateway.devops_serve --manifest LEASE.json --secret-file GATEWAY.key --audit AUDIT.jsonl \
    --devops-root C:\NEXUS-AI\nexus-devops-intelligence
```

The last command is an MCP stdio server (JSON-RPC, one object per line); register that command line as a stdio MCP server in the client
(OpenJarvis: `[[mcp.servers]]` with `include_tools = ["devops.repo_digest"]`). Verified end to end on 30 Oct 2026 with a throw-away key:
`tools/list` shows only `devops.repo_digest`; a live call returns the `nexusena.devops.jarvis-digest/v1` digest as `untrusted_data` with
`merge_approval: false` and `release_authorized: false`; an invalid repository and a tool outside the lease are refused; the audit log
verifies (`audit: OK`). Not verified: loading this server inside a running OpenJarvis instance (none on this PC), and the connector
matrix stays unchanged by ANA CORE's decision. The lease is `public` data class and the tool is marked egress, so a `private` or
`restricted` lease can never use it.
