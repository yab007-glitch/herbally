#!/usr/bin/env node
/**
 * Harvest completed adult-eligible interventional human clinical trials from
 * ClinicalTrials.gov API v2 for the top non-quarantined published herbs.
 *
 * Writes results to scratch cache JSON:
 *   /Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch/clinicaltrials-harvest.json
 *
 * Usage:
 *   node scripts/harvest-clinicaltrials.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCRATCH_DIR =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch";
const INPUT_STEP =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9186/output.txt";
const OUT_JSON = path.join(SCRATCH_DIR, "clinicaltrials-harvest.json");

const NON_BOTANICAL_OR_FORMULA_SLUGS = new Set([
  "omega3-cardiovasc",
  "beta-glucan-source",
  "alpha-lipoic-source",
  "can-sha",
  "triphala",
  "triphala-indian",
  "dashamula-indian",
]);

const PEDIATRIC_TITLE_RE =
  /\b(?:child(?:ren|hood)?|p[ae]diatric|infants?|toddlers?|neonat(?:e|al)|adolescents?|schoolchildren|youth|boys|girls|under\s+18)\b/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadDangerousSlugs() {
  const txt = readFileSync(
    path.join(ROOT, "src/lib/data/dangerous-herb-slugs.ts"),
    "utf8"
  );
  const m = txt.match(
    /export const DANGEROUS_HERB_SLUGS[\s\S]*?new Set\(\[([\s\S]*?)\]\);/
  );
  if (!m) throw new Error("Failed to parse DANGEROUS_HERB_SLUGS");
  return new Set([...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
}

function parseUntrustedJsonArray(filePath) {
  const raw = readFileSync(filePath, "utf8");
  const outer = JSON.parse(raw);
  const resultText = outer.result ?? raw;
  const m = resultText.match(
    /<untrusted-data-[^>]+>\s*(\[[\s\S]*?\])\s*<\/untrusted-data-/
  );
  if (!m) throw new Error(`Could not find JSON array in ${filePath}`);
  return JSON.parse(m[1]);
}

function cleanBotanicalQuery(sci) {
  if (!sci) return "";
  return sci
    .replace(/\b(?:var\.|subsp\.|ssp\.|f\.)\s+\S+/gi, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isRelevantTrial(study, terms) {
  const p = study?.protocolSection;
  if (!p) return false;
  if (p.designModule?.studyType !== "INTERVENTIONAL") return false;
  const count = p.designModule?.enrollmentInfo?.count ?? 0;
  if (typeof count !== "number" || count < 10) return false;

  const stdAges = p.eligibilityModule?.stdAges ?? [];
  if (
    Array.isArray(stdAges) &&
    stdAges.length > 0 &&
    !stdAges.includes("ADULT") &&
    !stdAges.includes("OLDER_ADULT")
  ) {
    return false;
  }

  const title = (p.identificationModule?.briefTitle ?? "").trim();
  if (!title || PEDIATRIC_TITLE_RE.test(title)) return false;

  const interventions = (p.armsInterventionsModule?.interventions ?? [])
    .map((i) => i?.name ?? "")
    .filter(Boolean);
  const haystack = `${title} | ${interventions.join(" | ")}`;

  for (const term of terms) {
    if (!term || term.length < 4) continue;
    const re = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
    if (re.test(haystack)) return true;
  }
  return false;
}

function formatTrialLine(study) {
  const p = study.protocolSection;
  const nct = p.identificationModule?.nctId ?? "";
  const title = (p.identificationModule?.briefTitle ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
  const phases = Array.isArray(p.designModule?.phases)
    ? p.designModule.phases.filter((ph) => ph && ph !== "NA")
    : [];
  const enrollment = p.designModule?.enrollmentInfo?.count;
  const compDate = p.statusModule?.completionDateStruct?.date ?? "";
  const year = compDate ? compDate.slice(0, 7) : "";

  const meta = [];
  if (phases.length > 0) meta.push(`Phase: ${phases.join("/")}`);
  if (typeof enrollment === "number" && enrollment > 0)
    meta.push(`N=${enrollment}`);
  if (year) meta.push(`Completed: ${year}`);

  return meta.length > 0
    ? `${nct} — ${title} (${meta.join(", ")})`
    : `${nct} — ${title}`;
}

async function queryClinicalTrials(term) {
  const url = new URL("https://clinicaltrials.gov/api/v2/studies");
  url.searchParams.set("query.intr", term);
  url.searchParams.set("filter.overallStatus", "COMPLETED");
  url.searchParams.set("pageSize", "10");
  url.searchParams.set(
    "fields",
    "NCTId,BriefTitle,StudyType,Phase,EnrollmentCount,CompletionDate,InterventionName,StdAge"
  );

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "HerbAlly/1.0 (https://herbally.app; botanical clinical trials metadata indexer)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 429 || res.status >= 500) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      return null;
    } catch {
      await sleep(1000 * (attempt + 1));
    }
  }
  return null;
}

async function main() {
  mkdirSync(SCRATCH_DIR, { recursive: true });
  const dangerous = loadDangerousSlugs();
  const candidates = parseUntrustedJsonArray(INPUT_STEP).filter(
    (h) =>
      !dangerous.has(h.slug) &&
      !NON_BOTANICAL_OR_FORMULA_SLUGS.has(h.slug) &&
      !/mixed formula|ten-root/i.test(h.scientific_name ?? "")
  );

  const selected = candidates.slice(0, 250);
  console.log(
    `[ctgov] Harvesting completed interventional studies for ${selected.length} non-quarantined herbs...`
  );

  const records = [];
  let hits = 0;
  for (let i = 0; i < selected.length; i++) {
    const herb = selected[i];
    const sciClean = cleanBotanicalQuery(herb.scientific_name);
    const commonClean = (herb.name ?? "")
      .replace(/\s+(?:Extract|Herb|Leaf|Root|Seed|Bark|Flower|Berry)$/i, "")
      .trim();

    const searchTerms = [];
    if (sciClean && sciClean.split(/\s+/).length >= 2)
      searchTerms.push(sciClean);
    if (commonClean && commonClean.toLowerCase() !== sciClean.toLowerCase()) {
      searchTerms.push(commonClean);
    }

    const matchTerms = [
      ...new Set(
        [sciClean, commonClean, herb.name].filter((t) => t && t.length >= 4)
      ),
    ];

    const matchedMap = new Map();
    let queryUsed = searchTerms[0] ?? herb.name;

    for (const q of searchTerms) {
      const data = await queryClinicalTrials(q);
      await sleep(220);
      const studies = Array.isArray(data?.studies) ? data.studies : [];
      for (const s of studies) {
        if (!isRelevantTrial(s, matchTerms)) continue;
        const nct = s.protocolSection?.identificationModule?.nctId;
        if (nct && !matchedMap.has(nct)) {
          matchedMap.set(nct, s);
          queryUsed = q;
        }
      }
      if (matchedMap.size >= 5) break;
    }

    const topStudies = [...matchedMap.values()]
      .sort(
        (a, b) =>
          (b.protocolSection?.designModule?.enrollmentInfo?.count ?? 0) -
          (a.protocolSection?.designModule?.enrollmentInfo?.count ?? 0)
      )
      .slice(0, 5);

    if (topStudies.length > 0) {
      hits++;
      const latestDate = topStudies
        .map((s) => s.protocolSection?.statusModule?.completionDateStruct?.date)
        .filter(Boolean)
        .map((d) => (d.length === 7 ? `${d}-01` : d))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort()
        .at(-1);

      records.push({
        slug: herb.slug,
        name: herb.name,
        scientific_name: herb.scientific_name,
        url: `https://clinicaltrials.gov/search?intr=${encodeURIComponent(queryUsed)}&aggFilters=status:com,studyType:int`,
        monograph_date: latestDate ?? null,
        claims: topStudies.map(formatTrialLine),
        safety: [
          "Listed records are completed interventional human studies registered on ClinicalTrials.gov; trial registration reflects study completion and enrollment rather than regulatory approval or guaranteed efficacy.",
          "Pediatric-only studies are excluded from public HerbAlly excerpts; consult a qualified healthcare professional before applying clinical trial interventions alongside prescription medications.",
        ],
        study_count: topStudies.length,
      });
    }

    if ((i + 1) % 50 === 0) {
      console.log(
        `[ctgov] processed ${i + 1}/${selected.length} (hits=${hits})`
      );
    }
  }

  writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        total_queried: selected.length,
        hit_count: hits,
        records,
      },
      null,
      2
    )
  );
  console.log(`[ctgov] Done: ${hits} herbs matched -> ${OUT_JSON}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
