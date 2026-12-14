# HerbAlly

A medical herbs SaaS application featuring a searchable database of 3,100+ published medicinal herbs, an adult-only (18+) unscaled monograph reference checker, and an AI-powered virtual herbalist for herb-drug interaction information.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19
- **Database**: Supabase (PostgreSQL + Auth)
- **Styling**: Tailwind CSS 4 + shadcn/ui (base-nova)
- **AI**: Ollama Cloud (`deepseek-v4.1-flash` by default, override via `OLLAMA_CLOUD_MODEL`) for virtual herbalist chat. See `src/app/api/chat/route.ts` for the fallback chain.
- **APIs**: RxNorm (drug lookup), OpenFDA (adverse events)

## Prerequisites

- Node.js 20+
- Supabase project
- Ollama Cloud API key (`OLLAMA_CLOUD_API_KEY`)

## Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Run database migrations via Supabase dashboard or CLI

# Start development server
npm run dev
```

## Scripts

| Script                  | Description                  |
| ----------------------- | ---------------------------- |
| `npm run dev`           | Start dev server (Turbopack) |
| `npm run build`         | Production build             |
| `npm run start`         | Start production server      |
| `npm run lint`          | Run ESLint                   |
| `npm run typecheck`     | TypeScript type checking     |
| `npm run test`          | Run tests (watch mode)       |
| `npm run test:run`      | Run tests (single run)       |
| `npm run test:coverage` | Run tests with coverage      |
| `npm run test:e2e`      | Run Playwright e2e tests     |
| `npm run format`        | Format code with Prettier    |
| `npm run format:check`  | Check formatting             |
| `npm run analyze`       | Bundle analysis build        |

## Project Structure

```
src/
  app/
    (auth)/         # Login, register, password reset
    (main)/         # Herbs catalog, calculator, pharmacist, dashboard
    (marketing)/    # Landing page, about, legal pages
    admin/          # Admin panel (herbs CRUD, interactions, users)
    api/            # API routes (chat, rxnorm, openfda, health)
    manifest.ts     # PWA manifest
  components/
    ui/             # shadcn/ui components
    herbs/          # Herb-specific components (incl. ProvenanceBadge, evidence-grade)
    calculator/     # Dosage calculator components
    pharmacist/     # AI chat components (incl. ChatMarkdown with PMID/evidence enrichment)
    layout/         # Navigation, footer
    auth/           # Login/register/reset forms, account menu
    shared/         # Loading skeletons, common UI
  lib/
    actions/        # Server actions (ActionResponse<T> pattern)
    ai/             # Ollama Cloud client, system prompt
    chat/           # Markdown enrichment (remarkHerbAlly) and safety guard
    supabase/       # Database client factories
    types/          # TypeScript types, database schema (incl. provenance.ts)
    utils/          # Dosage calculations, RxNorm client
```

## Routes

- `/` — Marketing landing page (hero, stats, feature grid, CTA).
- `/herbs` — Browseable catalog of 3,100+ published herbs.
- `/herbs/[slug]` — Herb detail page with provenance badge.
- `/herbalist` — Full-screen AI chat with PMID-linkified markdown and safety guard.
- `/calculator` — Adult-only (18+) unscaled monograph reference checker (pediatric dosing & scaling formulas disabled).
- `/symptoms`, `/compare` — Adjacent tools.
- `/admin` — Herb / interaction / user CRUD (admin role required).
- `/login`, `/register`, `/forgot-password`, `/reset-password` — Supabase auth flows.
- `/auth/callback` — PKCE email-confirmation / reset callback.
- `/?herb=<slug>` and `/?medications=<list>` are 308-redirected to `/herbalist` for backward compatibility.

## AI safety

The chat route buffers the AI response server-side and runs it
through the safety guard (`src/lib/chat/safety-guard.ts`) BEFORE a single
byte reaches the client. The guard scans for red-flag phrases (e.g. "stop
taking your insulin") and either appends a localised disclaimer (soft warn)
or replaces the response with a refusal (hard block). Guarded text is what
gets streamed to the client and what gets cached — the client-side guard is
defense-in-depth only, never the sole control.

## Editorial Governance & MLT Scope

- **Editorial Maintainer:** Yasser Bheekun, MLT (OPTMQ · CSMLS) — Medical Laboratory Technologist (DEC in Biomedical Laboratory Technology, Dawson College; hospital laboratory, McGill University Health Centre, Montreal).
- **Editorial vs. Clinical Separation:** Editorial review verifies alignment against cited regulatory and biomedical sources, plain-language framing, and EN/FR parity. Yasser is **not** a licensed physician, pharmacist, or clinical herbalist: independent licensed clinician sign-off (`clinical_action_status = 'clinician_approved'`) is strictly tracked separately (`0 / 655` interactions clinician-signed at release `v3.16.0`), and unreviewed legacy rows carry blocked clinical-action notices. See [`/editorial-policy`](https://herbally.app/editorial-policy) and [`/clinical-review`](https://herbally.app/clinical-review).

## Herb Provenance

`herbs.provenance` is a structured `jsonb` column recording source traceability (`manual`, `primary_source`, `ai_summarized`, `unverified`, or `needs_re_review`). Only entries with explicit regulatory/human source alignment display source-checked badges, and clinical sign-off requires a separate consented licensed clinician in `public.reviewer_registry` with verified regulatory standing:

```jsonc
{
  "verification_method": "primary_source" | "ai_summarized" | "unverified",
  "review_status": "needs_re_review",
  "sources": ["Health Canada LNHPD", "EMA HMPC", "NCCIH"],
  "primary_url": "https://nccih.nih.gov/health/ginger"
}
```

## Herb Coverage & Primary Sources

HerbAlly indexes **3,118 published botanical entries**, **655 curated herb–drug interaction pairs** across **183 medications and drug classes**, and **116 permanently quarantined toxic botanicals**, anchored against primary regulatory and peer-reviewed sources:

- **Regulatory Monographs & Registries:** Health Canada LNHPD & NHPID monographs, European Medicines Agency (EMA) HMPC monographs
- **Government Clinical References:** NIH NCCIH, NIH ODS, NIH/NLM LiverTox
- **Peer-Reviewed Biomedical Literature & Identifiers:** PubMed / Europe PMC, ClinicalTrials.gov, PubChem, FDA Drug Labeling, MSKCC About Herbs
- **Botanical Taxonomy Only (never clinical dosing/safety):** GBIF Backbone, ITIS, NCBI Taxonomy

## Open Data & Citation (`v3.16.0`)

Structured JSON feeds (synchronized to a shared `snapshotId` with SHA-256 verification and OpenAPI 3.1 schema) are published at [`https://herbally.app/open-data`](https://herbally.app/open-data) and bundled at `/open-data/v3-16-0.json`.

- Machine-readable metadata: [`CITATION.cff`](CITATION.cff) · [`.zenodo.json`](.zenodo.json)
- Author ORCID & Zenodo archival DOI: **pending owner archival release**

```bibtex
@dataset{bheekun_2026_herbally_3_16_0,
  author       = {Bheekun, Yasser},
  title        = {{HerbAlly: Bilingual Open Botanical Safety \& Herb-Drug Interaction Reference}},
  year         = {2026},
  month        = dec,
  version      = {3.16.0},
  publisher    = {HerbAlly},
  url          = {https://herbally.app/open-data},
  note         = {Open Data compilation (CC BY 4.0); editorial curation by Yasser Bheekun, MLT (OPTMQ / CSMLS); 0/655 interactions independently clinician-signed}
}
```

## License

- **Application source code:** [MIT License](LICENSE) (Copyright (c) 2026 Yasser Bheekun)
- **Open Data compilations (`/open-data/*.json`):** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (cited third-party regulatory texts retain upstream publisher licences)

## Disclaimer

HerbAlly is an educational reference tool only. It is not medical advice, diagnosis, treatment, or clinical clearance. Always consult a licensed pharmacist, physician, or prescriber before starting, stopping, or combining herbal supplements with prescription medications.
