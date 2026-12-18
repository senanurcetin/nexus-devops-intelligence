# Commercial decisions (18 Dec 2026)

Decision: sell the paid services first as an Upwork Project Catalog offer from the owner's existing, verified Upwork
freelancer profile, in USD, with no own checkout. Upwork collects payment, holds it in escrow and handles client
disputes, so no payment provider account and no own terms or privacy page are needed for the first sales.

| Question | Decision | Why |
| --- | --- | --- |
| Where to sell | Upwork Project Catalog, one offer with three tiers | The owner already has a public, identity-verified Upwork profile that can take work; Upwork handles payment, escrow and client terms. No new account or spend. |
| Currency | USD | Upwork prices in USD; earlier market scan and comparable offers are in USD |
| Prices (launch) | Starter USD 120, Standard USD 300, Advanced USD 450 | The profile has 0 completed jobs and 0 reviews, so launch below comparable audit offers (one CI/CD pipeline audit on Contra starts at USD 400) to win first reviews; raise by about 25% after 3 five-star reviews |
| Refund rule | Upwork fixed-price escrow; if the delivery target is missed or scope cannot be delivered, refund the unfinished part | Matches the earlier conservative wording; Upwork's dispute process applies on top |
| Direct sales (later) | Paddle as Merchant of Record when there are repeat buyers outside Upwork | Paddle lists Türkiye as supported; Lemon Squeezy stopped accepting new stores on 16 Nov 2026; Polar is the fallback |
| Invoicing entity and tax | Before the first payout is withdrawn to Türkiye, open a sole proprietorship (şahıs şirketi) with a software services activity code through a mali müşavir | Service export is VAT exempt (KDV 11/1-a) and, from 2026, eligible for a 100% income deduction (Presidential Decision 11257) if the income is brought to Türkiye; this needs a registered business |
| Free Redis (#7) | Not needed for the product; keep the hosted demo single-instance | The demo is non-commercial; Upstash free tier (256 MB, 500K commands/month) is enough if multi-instance is ever needed, at no cost |
| Hosted demo redeploy (#49) | Leave the October demo as is; the product is the Action, CLI and Docker image | Production redeploy needs the human device review in #49 by repository policy |

## Upwork offer (text to paste)

**Title:** You will get a CI and pull request health review of your GitHub repository

**Description:**
I review the GitHub Actions runs, commit checks and open pull requests of your public repository and send you a
short report: what is failing or stuck, where to look first, and links to every source on GitHub. I use NEXUS DevOps
Intelligence, an open-source, read-only tool I built (MIT, github.com/senanurcetin/nexus-devops-intelligence). I never
need write access or a token for public repositories.

This is an evidence review of CI state, not a security audit. I do not change your code.

| Tier | Starter | Standard | Advanced |
| --- | --- | --- | --- |
| Repositories | 1 | up to 3 | 1 |
| Report | Findings table, up to 5 items | Findings table for each repository, plus one re-run within 7 days | Findings table, plus a deploy gate workflow added to your repository by pull request |
| Delivery | 3 days | 5 days | 7 days |
| Price | USD 120 | USD 300 | USD 450 |

**Requirements from the buyer:** the repository name (`owner/repo`); for Advanced, a collaborator invite for the pull request.

## Sources (checked 18 Dec 2026)

- Merchant of Record options and Lemon Squeezy closure: [buildmvpfast comparison](https://www.buildmvpfast.com/blog/lemon-squeezy-vs-polar-paddle-merchant-of-record-2026), [Lemon Squeezy shutdown note](https://notevibes.com/blog/lemon-squeezy-shutdown-where-to-move), [Paddle vs Lemon Squeezy in Turkey](https://ahmetcanal.com/en/yazilar/paddle-vs-lemon-squeezy-turkiye)
- Paddle supported countries: [Paddle developer docs](https://developer.paddle.com/concepts/sell/supported-countries-locales/)
- Turkish service export tax: [Ali Ozan Şahin, 2026](https://www.aliozansahin.com/yazilim-hizmeti-ihracati-istisnasi-2026/), [faturaport on Decision 11257](https://faturaport.com/blog/vergi/yazilim-ihracatinda-100-vergi-muafiyeti-11257-sayili-cumhurbaskani-karari-ve-sartlari), [remotevergi](https://remotevergi.com/hizmet-ihracati-istisnasi/)
- Comparable offer: [Contra CI/CD pipeline audit](https://contra.com/s/WkMNWLO6-cicd-pipeline-audit-git-hub-actions-docker-and-aws)
- Upstash free tier: [Upstash pricing docs](https://upstash.com/docs/redis/overall/pricing)

Tax points come from practitioner articles, not the Official Gazette text; confirm them with a mali müşavir when the
business is opened. Prices and fees on third-party pages can change.
