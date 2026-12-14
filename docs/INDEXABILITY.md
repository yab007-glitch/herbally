# Indexability map

What every route type is allowed to do in search, why, and where the rule lives
in code. Change the code and this table together.

## Indexable

| Route                                                                         | Locales | In sitemap                                                                                       | Canonical | Notes                                                                                     |
| ----------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------- |
| `/`                                                                           | en, fr  | yes                                                                                              | self      | Hero checker + 785 EN / 867 FR words below the fold                                       |
| `/herbs`                                                                      | en, fr  | yes                                                                                              | self      | Directory + search; paginated/filter query URLs use `rel="nofollow"` and `noindex,follow` |
| `/herbs/<slug>`                                                               | en, fr  | **when `isHerbIndexable(slug)` is true** — see below                                             | self      | FR only when `translations->fr` exists; untranslated FR falls back to `noindex, follow`   |
| `/symptoms`                                                                   | en, fr  | yes                                                                                              | self      | Hub with symptom cluster links                                                            |
| `/symptoms/<slug>`                                                            | en, fr  | **only when a published herb carries its keyword**                                               | self      | Empty hubs emit `noindex, follow` until data lands                                        |
| `/compare/turmeric/vs/ginger` and the `POPULAR_COMPARISONS` set               | en, fr  | yes (119 curated pairs)                                                                          | self      | Reversed/aliased/merged slugs 308-redirect to canonical; uncurated pairs `noindex,follow` |
| `/medications`                                                                | en, fr  | yes                                                                                              | self      | Reverse medication lookup directory                                                       |
| `/medications/<drug>`                                                         | en, fr  | yes, when at least one record passes `isIndexableInteractionRecord`; FR only when `hasFr`        | self      | Excludes retracted/quarantined/draft/collisions                                           |
| `/interactions/<herb>`                                                        | en, fr  | yes, for non-dangerous herbs with at least one indexable interaction; FR only when `hasFr`       | self      | Dangerous herbs stay `noindex, follow`                                                    |
| `/interactions/<herb>/<drug>`                                                 | en, fr  | yes, for non-dangerous herbs passing `isIndexableInteractionRecord` without unresolved collision | self      | Unresolved collisions stay `noindex, nofollow`                                            |
| `/herb-drug-interactions`                                                     | en, fr  | yes                                                                                              | self      | Was reachable as `/interactions` — now a 301                                              |
| `/calculator`, `/npn-checker`, `/surgery-planner`, `/widgets`                 | en, fr  | yes                                                                                              | self      | Clinical & consumer safety tools                                                          |
| `/faq`, `/about`, `/methodology`, `/guides`, `/herbalist`, `/clinical-review` | en, fr  | yes                                                                                              | self      | Published guides & educational resources                                                  |
| Policy pages (`/disclaimer`, `/privacy`, `/terms`, `/editorial-policy`, etc.) | en, fr  | yes                                                                                              | self      | Trust, legal & transparency pages                                                         |

## Noindex

| Route                                         | robots            | Reason                                                                                                                           |
| --------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Non-GSC quarantined toxic herbs (`104` slugs) | `noindex, follow` | Permanently quarantined toxic botanicals (`DANGEROUS_HERB_SLUGS`) minus the `12` GSC-active stubs (`GSC_PROTECTED_TOXIC_SLUGS`). |
| Non-GSC zero-citation stubs (`29` slugs)      | `noindex, follow` | Zero-citation entries (`ZERO_CITATION_PRUNE_SLUGS`) minus `prodigiosa-mex` (`GSC_PROTECTED_ZERO_CITATION_SLUGS`).                |
| `/herbs?page=...`, `?q=...`, `?category=...`  | `noindex, follow` | Paginated/filtered directory states canonicalizing to `/herbs` (`rel="nofollow"` on internal query links).                       |
| `/symptoms/<slug>` with zero matching herbs   | `noindex, follow` | Empty state until matching published herbs are present.                                                                          |
| `/garden`                                     | `noindex`         | Account/session-scoped personal regimen (internal links carry `rel="nofollow"`).                                                 |
| Any 404                                       | `noindex, follow` | Missing/invalid route.                                                                                                           |

## Herb indexability rule (`src/lib/seo/indexable.ts`)

`isHerbIndexable(slug)` is the single shared source of truth imported by both
`src/app/sitemap.ts` and `src/app/[locale]/(herb-detail)/herbs/[slug]/page.tsx`,
preventing any sitemap-vs-robots mismatch:

- Non-GSC quarantined toxic stubs (`104` of `116` `DANGEROUS_HERB_SLUGS`) and
  non-GSC zero-citation stubs (`29` of `30` `ZERO_CITATION_PRUNE_SLUGS`) are
  simultaneously excluded from `/sitemap.xml` and marked `noindex, follow`.
- Confirmed GSC-impression stubs (`12` toxic slugs in
  `GSC_PROTECTED_TOXIC_SLUGS` + `prodigiosa-mex` in
  `GSC_PROTECTED_ZERO_CITATION_SLUGS`) stay indexable until full Search Console
  exports warrant further pruning.

## Deliberately absent from the sitemap

`/admin/*`, `/api/*`, `/profile/*`, `/garden`, and query-parameter tool states
(`/herbs?q=…`, `/herbs?page=…`, `/calculator?herb=…`, `/herbalist?q=…`,
`/herb-drug-interactions?herb=…`). Internal links pointing to `robots.ts`-blocked
query parameters and `/garden` carry `rel="nofollow"` to conserve crawl budget.

## Related

- `docs/GOOGLE_INDEXING.md` — Search Console / Bing / IndexNow setup
- `docs/seo-performance-baseline.md` — Lighthouse numbers
- `docs/review-priority.md` — Tier 1/2/3 review queue
