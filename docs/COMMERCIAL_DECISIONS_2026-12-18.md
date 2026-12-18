# Commercial decisions and proposals (18 Dec 2026)

**Correction.** The first version of this file (PR #217) listed Starter, Standard and Advanced tiers with prices Sena
had not approved, and marked the channel, refund rule and tax setup as decided. That was wrong. This version
replaces it.

## Decided by Sena (18 Dec 2026)

| Item | Decision | Source |
| --- | --- | --- |
| Prices | Snapshot review USD 150, Review Pack USD 450, Assisted self-hosted install USD 300, fixed | [`pricing.json`](pricing.json) |
| Currency | USD | [`pricing.json`](pricing.json) |

## Proposals, waiting for Sena

Nothing below is in force until Sena approves it in writing.

| Question | Proposal | Why |
| --- | --- | --- |
| Sales channel | Upwork Project Catalog | Sena has a public Upwork freelancer profile that can take work. Upwork handles payment, escrow and client terms, and reviews each catalog project before it goes live. No new account or spend. |
| Delivery target | Snapshot 2 business days, Review Pack 4 business days (earlier proposal); install to be proposed in `docs/services/SERVICES.md` | Upwork counts delivery in calendar days; the service file converts these. |
| Refund rule | A missed delivery target is answered by a revised date or a refund of the unfinished part | Earlier conservative wording; a marketplace's own dispute process applies on top. |
| Direct sales | Not through a merchant of record | Paddle's acceptable use policy bars human services that are not related to a software offering, including consulting and IT services; Polar's excludes human services and technical support. Re-check before any direct-sales plan. |
| Tax setup | Decide with an accountant (mali müşavir) before the first payout | Turkish service exports are VAT exempt (KDV 11/1-a) and, from 2026, eligible for a 100% income deduction (Presidential Decision 11257) when the income is brought to Türkiye; this needs a registered business. Practitioner sources, not the Official Gazette text. |
| Free Redis (#7) | Not needed for selling; the demo stays single-instance | The hosted demo is non-commercial. |
| Hosted demo (#49) | Stays as is and non-commercial | The demo runs on Vercel Hobby, which is for non-commercial use; production redeploy needs the human review in #49. |

The marketplace listing text is prepared separately as a draft (`docs/services/LISTING_KIT_DRAFT.md`, milestone M8).

## Sources (checked 18 Dec 2026)

- Paddle acceptable use policy: <https://paddle.com/support/aup/>
- Polar acceptable use policy: <https://polar.sh/legal/acceptable-use-policy>
- Upwork Project Catalog: <https://www.upwork.com/resources/how-to-create-project-catalog-service>
- Comparable offer: [Contra CI/CD pipeline audit](https://contra.com/s/WkMNWLO6-cicd-pipeline-audit-git-hub-actions-docker-and-aws)
- Turkish service export tax: [Ali Ozan Şahin, 2026](https://www.aliozansahin.com/yazilim-hizmeti-ihracati-istisnasi-2026/), [faturaport on Decision 11257](https://faturaport.com/blog/vergi/yazilim-ihracatinda-100-vergi-muafiyeti-11257-sayili-cumhurbaskani-karari-ve-sartlari)
- Upstash free tier: [Upstash pricing docs](https://upstash.com/docs/redis/overall/pricing)

Prices and policies on third-party pages can change.
