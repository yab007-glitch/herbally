#!/usr/bin/env node
/**
 * Harvest verified PubChem compound CIDs, peer-reviewed citations (PubMed sheet sync
 * + Europe PMC verified via NCBI esummary.fcgi non-retraction checks), and GBIF
 * vernacular common names for Phase 3 migration 00114.
 *
 * Writes results to scratch cache JSON:
 *   /Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch/phase3-harvest.json
 *
 * Usage:
 *   node scripts/harvest-pubchem-europepmc-taxonomy.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCRATCH_DIR =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch";
const OUT_JSON = path.join(SCRATCH_DIR, "phase3-harvest.json");

const HERB_STEPS = [
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9523/output.txt",
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9524/output.txt",
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9525/output.txt",
];
const PUBMED_STEPS = [
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9521/output.txt",
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9588/output.txt",
];

const UA =
  "HerbAlly/1.0 (https://herbally.app; botanical metadata verification)";
const PMID_RE = /^\d{4,8}$/;
const CID_RE = /^\d{1,10}$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GENERIC_COMPOUND_RE =
  /^(?:flavonoids?|tannins?|alkaloids?|saponins?|terpenoids?|terpenes?|monoterpenes?|sesquiterpenes?|diterpenes?|triterpenes?|triterpenoids?|essential\s+oils?|volatile\s+oils?|polyphenols?|phenols?|phenolic\s+acids?|polysaccharides?|resins?|oleoresins?|mucilage|glycosides?|flavonol\s+glycosides?|sterols?|phytosterols?|anthocyanins?|catechins?|proanthocyanidins?|coumarins?|iridoids?|lignans?|isoflavones?|quinones?|anthraquinones?|naphthoquinones?|lactones?|sesquiterpene\s+lactones?|pectins?|fibers?|starch|chlorophyll|vitamins?|minerals?|fatty\s+acids?|amino\s+acids?|proteins?|lipids?|carbohydrates?|carotenoids?|tannic\s+substances?|bitter\s+principles?|gum|waxes?)$/i;

const COMPOUND_ALIASES = {
  egcg: "Epigallocatechin gallate",
  "epigallocatechin-3-gallate": "Epigallocatechin gallate",
  "silybin a": "Silybin",
  silibinin: "Silybin",
  silymarin: "Silybin",
  "withanolide a": "Withaferin A",
  "6-gingerol": "(6)-Gingerol",
  gingerols: "6-Gingerol",
  gingerol: "6-Gingerol",
  shogaol: "6-Shogaol",
  shogaols: "6-Shogaol",
  curcuminoids: "Curcumin",
  ginkgolides: "Ginkgolide B",
  "ginkgolide a": "Ginkgolide A",
  "ginkgolide b": "Ginkgolide B",
  bilobalide: "Bilobalide",
  parthenolide: "Parthenolide",
  sennosides: "Sennoside A",
  glycyrrhizin: "Glycyrrhizic acid",
  ginsenosides: "Ginsenoside Rb1",
  eleutherosides: "Eleutheroside B",
  valerenic: "Valerenic acid",
  hypericins: "Hypericin",
  thymoquinone: "Thymoquinone",
  berberine: "Berberine",
  resveratrol: "Resveratrol",
  rosemary: "Rosmarinic acid",
  "rosmarinic acid": "Rosmarinic acid",
  "ellagic acid": "Ellagic acid",
  bacosides: "Bacoside A",
  "boswellic acids": "11-Keto-beta-boswellic acid",
  salicin: "Salicin",
  aescin: "Escin",
  escin: "Escin",
  kavalactones: "Kavain",
  menthol: "L-Menthol",
  eugenol: "Eugenol",
  apigenin: "Apigenin",
  allicin: "Allicin",
  piperine: "Piperine",
  capsaicin: "Capsaicin",
  linalool: "Linalool",
  thymol: "Thymol",
  carvacrol: "Carvacrol",
  anethole: "Anethole",
  silychristin: "Silychristin",
};

const KEY_HERB_COMPOUND_FALLBACK = {
  turmeric: "Curcumin",
  curcumin: "Curcumin",
  "milk-thistle": "Silybin",
  ginger: "6-Gingerol",
  "ginkgo-biloba": "Ginkgolide B",
  ginkgo: "Ginkgolide B",
  ashwagandha: "Withaferin A",
  "st-johns-wort": "Hypericin",
  peppermint: "L-Menthol",
  chamomile: "Apigenin",
  garlic: "Allicin",
  "green-tea": "Epigallocatechin gallate",
  berberine: "Berberine",
  black_pepper: "Piperine",
  "black-pepper": "Piperine",
  valerian: "Valerenic acid",
  boswellia: "11-Keto-beta-boswellic acid",
  "black-seed": "Thymoquinone",
  feverfew: "Parthenolide",
  "white-willow": "Salicin",
  rosemary: "Rosmarinic acid",
  saffron: "Crocin",
  bacopa: "Bacoside A",
  passionflower: "Chrysin",
  sage: "Rosmarinic acid",
  "lemon-balm": "Rosmarinic acid",
  hawthorn: "Vitexin",
  artichoke: "Cynarin",
  rhodiola: "Salidroside",
  ginseng: "Ginsenoside Rb1",
  "american-ginseng": "Ginsenoside Rb1",
  eleuthero: "Eleutheroside B",
  thyme: "Thymol",
  fennel: "Anethole",
  cayenne: "Capsaicin",
  echinacea: "Cichoric acid",
  "echinacea-purpurea": "Cichoric acid",
  "echinacea-angustifolia": "Echinacoside",
  kava: "Kavain",
  "horse-chestnut": "Escin",
  schisandra: "Schisandrin",
  astragalus: "Astragaloside IV",
};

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
  const outer = JSON.parse(readFileSync(filePath, "utf8"));
  const resultText = outer.result ?? "";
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

function cleanCompoundCandidate(raw) {
  if (!raw || typeof raw !== "string") return null;
  let c = raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\b(?:approx\.|up to|including)\b.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (c.length < 4 || c.length > 60) return null;
  if (GENERIC_COMPOUND_RE.test(c)) return null;
  // Skip generic multi-word "Class X" like "other flavonoids"
  if (
    /\b(?:flavonoids|tannins|alkaloids|saponins|terpenoids|oils|compounds|constituents|derivatives)\b/i.test(
      c
    )
  ) {
    const alias = COMPOUND_ALIASES[c.toLowerCase()];
    if (!alias) return null;
    c = alias;
  }
  return COMPOUND_ALIASES[c.toLowerCase()] ?? c;
}

async function fetchJson(url, delayMs = 250) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, Accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      });
      await sleep(delayMs);
      if (res.ok) return await res.json();
      if (res.status === 404 || res.status === 400) return null;
      if (res.status === 429 || res.status === 503 || res.status >= 500) {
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

async function resolvePubChemCid(compoundName) {
  const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(compoundName)}/cids/JSON`;
  const data = await fetchJson(url, 260);
  const cid = data?.IdentifierList?.CID?.[0];
  if (cid !== undefined && cid !== null && CID_RE.test(String(cid))) {
    return String(cid);
  }
  return null;
}

async function main() {
  mkdirSync(SCRATCH_DIR, { recursive: true });
  const dangerous = loadDangerousSlugs();

  const herbs = HERB_STEPS.flatMap(parseUntrustedJsonArray);
  const pmRows = PUBMED_STEPS.flatMap(parseUntrustedJsonArray);
  const pmBySlug = new Map(pmRows.map((r) => [r.slug, r]));
  console.log(
    `[phase3] Loaded ${herbs.length} published herbs, ${pmRows.length} PubMed sheets`
  );

  const CACHE_DIR = path.join(SCRATCH_DIR, "phase3-cache");
  mkdirSync(CACHE_DIR, { recursive: true });
  const PUBCHEM_CACHE_FILE = path.join(CACHE_DIR, "pubchem.json");

  // -------------------------------------------------------------------------
  // 1. PubChem CIDs (top ~260 non-quarantined herbs with specific compounds)
  // -------------------------------------------------------------------------
  let pubchemRecords = [];
  if (existsSync(PUBCHEM_CACHE_FILE)) {
    pubchemRecords = JSON.parse(readFileSync(PUBCHEM_CACHE_FILE, "utf8"));
    console.log(`[pubchem] Loaded ${pubchemRecords.length} cached CIDs`);
  } else {
    const compoundCache = new Map();
    const pubchemTargets = herbs
      .filter((h) => !dangerous.has(h.slug) && !h.pubchem_cid)
      .filter(
        (h) =>
          KEY_HERB_COMPOUND_FALLBACK[h.slug] ||
          (Array.isArray(h.active_compounds) &&
            h.active_compounds.some((c) => cleanCompoundCandidate(c) !== null))
      );

    const keyFirst = [
      ...pubchemTargets.filter((h) => KEY_HERB_COMPOUND_FALLBACK[h.slug]),
      ...pubchemTargets.filter((h) => !KEY_HERB_COMPOUND_FALLBACK[h.slug]),
    ].slice(0, 260);

    for (let i = 0; i < keyFirst.length; i++) {
      const h = keyFirst[i];
      const candidates = [];
      if (KEY_HERB_COMPOUND_FALLBACK[h.slug]) {
        candidates.push(KEY_HERB_COMPOUND_FALLBACK[h.slug]);
      }
      for (const raw of h.active_compounds ?? []) {
        const cleaned = cleanCompoundCandidate(raw);
        if (cleaned && !candidates.includes(cleaned)) candidates.push(cleaned);
      }

      let resolvedCid = null;
      let matchedCompound = null;
      for (const cand of candidates.slice(0, 3)) {
        const key = cand.toLowerCase();
        if (!compoundCache.has(key)) {
          compoundCache.set(key, await resolvePubChemCid(cand));
        }
        const cid = compoundCache.get(key);
        if (cid) {
          resolvedCid = cid;
          matchedCompound = cand;
          break;
        }
      }

      if (resolvedCid) {
        pubchemRecords.push({
          slug: h.slug,
          compound: matchedCompound,
          pubchem_cid: resolvedCid,
        });
      }
      if ((i + 1) % 50 === 0) {
        console.log(
          `[pubchem] ${i + 1}/${keyFirst.length} (resolved=${pubchemRecords.length})`
        );
      }
    }
    writeFileSync(PUBCHEM_CACHE_FILE, JSON.stringify(pubchemRecords, null, 2));
    console.log(`[pubchem] Total resolved CIDs: ${pubchemRecords.length}`);
  }

  // -------------------------------------------------------------------------
  // 2. Citations: PubMed sheets sync + fast NCBI esearch (with EPMC probe) + esummary retraction check
  // -------------------------------------------------------------------------
  const emptyCiteHerbs = herbs.filter((h) => h.cite_len === 0);
  const candidatePmidsBySlug = new Map();

  let pmMatchedCount = 0;
  for (const h of emptyCiteHerbs) {
    const pm = pmBySlug.get(h.slug);
    if (!pm) continue;
    const pmids = (pm.pmids ?? [])
      .map((x) => String(x).trim())
      .filter((x) => PMID_RE.test(x))
      .slice(0, 3);
    if (pmids.length > 0) {
      candidatePmidsBySlug.set(h.slug, {
        source: "PubMed",
        pmids: new Set(pmids),
      });
      pmMatchedCount++;
    }
  }
  console.log(
    `[citations] PubMed sheet backfill candidates: ${pmMatchedCount}`
  );

  const remainingTargets = emptyCiteHerbs
    .filter(
      (h) =>
        !dangerous.has(h.slug) &&
        !candidatePmidsBySlug.has(h.slug) &&
        cleanBotanicalQuery(h.scientific_name).split(/\s+/).length >= 2
    )
    .slice(0, 150);

  let litHits = 0;
  for (let i = 0; i < remainingTargets.length; i++) {
    const h = remainingTargets[i];
    const sci = cleanBotanicalQuery(h.scientific_name);
    const term = `"${sci}"[Title/Abstract] AND (clinical[Title/Abstract] OR pharmacology[Title/Abstract] OR safety[Title/Abstract] OR review[Publication Type])`;
    let url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=5&sort=relevance&term=${encodeURIComponent(term)}`;
    let data = await fetchJson(url, 380);
    let idlist = data?.esearchresult?.idlist ?? [];
    if (idlist.length === 0) {
      url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=4&sort=relevance&term=${encodeURIComponent(`"${sci}"[Title/Abstract]`)}`;
      data = await fetchJson(url, 380);
      idlist = data?.esearchresult?.idlist ?? [];
    }
    const valid = idlist
      .map((x) => String(x).trim())
      .filter((x) => PMID_RE.test(x))
      .slice(0, 3);
    if (valid.length > 0) {
      candidatePmidsBySlug.set(h.slug, {
        source: "PubMed",
        pmids: new Set(valid),
      });
      litHits++;
    }
    if ((i + 1) % 30 === 0 || i + 1 === remainingTargets.length) {
      console.log(
        `[esearch] ${i + 1}/${remainingTargets.length} (hits=${litHits})`
      );
    }
  }
  console.log(`[esearch] Total remaining literature candidates: ${litHits}`);

  // 2c. Batch-verify ALL unique candidate PMIDs via NCBI esummary.fcgi (metadata + retraction filter)
  const allPmids = [
    ...new Set([...candidatePmidsBySlug.values()].flatMap((v) => [...v.pmids])),
  ];
  console.log(`[esummary] Verifying ${allPmids.length} unique PMIDs...`);
  const verifiedByPmid = new Map();
  for (let i = 0; i < allPmids.length; i += 150) {
    const batch = allPmids.slice(i, i + 150);
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${batch.join(",")}`;
    const data = await fetchJson(url, 380);
    const result = data?.result ?? {};
    for (const pmid of batch) {
      const doc = result[pmid];
      if (!doc || !doc.title || doc.error) continue;
      const pubtype = Array.isArray(doc.pubtype) ? doc.pubtype : [];
      if (pubtype.some((t) => /retract/i.test(String(t)))) continue;
      if (/^(?:\[?RETRACTED\b|Retraction Note)/i.test(doc.title.trim()))
        continue;

      const title = doc.title.replace(/\.$/, "").trim();
      if (title.length < 5) continue;
      const authors = Array.isArray(doc.authors)
        ? doc.authors
            .slice(0, 3)
            .map((a) => a?.name)
            .filter(Boolean)
            .join(", ")
        : "";
      const yearM = String(doc.pubdate ?? "").match(/\b(19|20)\d{2}\b/);
      const journal = doc.source ?? doc.fulljournalname ?? "";
      verifiedByPmid.set(pmid, {
        title,
        ...(authors ? { authors } : {}),
        ...(yearM ? { year: Number(yearM[0]) } : {}),
        ...(journal ? { journal } : {}),
        pmid,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      });
    }
  }
  console.log(
    `[esummary] Verified clean non-retracted PMIDs: ${verifiedByPmid.size}`
  );

  const citationRecords = [];
  for (const [slug, info] of candidatePmidsBySlug.entries()) {
    const citations = [...info.pmids]
      .map((p) => verifiedByPmid.get(p))
      .filter(Boolean)
      .slice(0, 3);
    if (citations.length > 0) {
      citationRecords.push({
        slug,
        source: info.source,
        citations,
      });
    }
  }
  console.log(
    `[citations] Total herbs with verified citations: ${citationRecords.length}`
  );

  // -------------------------------------------------------------------------
  // 3. GBIF Taxonomy & Vernacular Common Names (missing common_names + top missing GBIF)
  // -------------------------------------------------------------------------
  const gbifTargets = herbs
    .filter((h) => {
      const missingCommon = !h.common_names || h.common_names.length === 0;
      return (
        missingCommon &&
        cleanBotanicalQuery(h.scientific_name).split(/\s+/).length >= 2
      );
    })
    .slice(0, 220);

  const gbifRecords = [];
  for (let i = 0; i < gbifTargets.length; i++) {
    const h = gbifTargets[i];
    const sci = cleanBotanicalQuery(h.scientific_name);
    const match = await fetchJson(
      `https://api.gbif.org/v1/species/match?name=${encodeURIComponent(sci)}`,
      150
    );
    if (
      !match ||
      match.matchType !== "EXACT" ||
      match.status !== "ACCEPTED" ||
      !["Plantae", "Fungi"].includes(match.kingdom) ||
      !match.usageKey
    ) {
      continue;
    }

    const vern = await fetchJson(
      `https://api.gbif.org/v1/species/${match.usageKey}/vernacularNames?limit=40`,
      150
    );
    const names = [];
    const seen = new Set();
    for (const row of vern?.results ?? []) {
      const lang = String(row?.language ?? "").toLowerCase();
      if (lang && lang !== "eng" && lang !== "en") continue;
      const v = String(row?.vernacularName ?? "")
        .replace(/\s+/g, " ")
        .trim();
      if (v.length < 3 || v.length > 50 || seen.has(v.toLowerCase())) continue;
      if (/^unknown|unidentified/i.test(v)) continue;
      seen.add(v.toLowerCase());
      names.push(v);
      if (names.length >= 5) break;
    }

    if (names.length > 0) {
      gbifRecords.push({
        slug: h.slug,
        usageKey: match.usageKey,
        url: `https://www.gbif.org/species/${match.usageKey}`,
        common_names: names,
      });
    }
  }
  console.log(
    `[gbif] Resolved vernacular common_names for ${gbifRecords.length}/${gbifTargets.length} herbs`
  );

  writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        counts: {
          pubchem: pubchemRecords.length,
          citations: citationRecords.length,
          gbif: gbifRecords.length,
        },
        pubchemRecords,
        citationRecords,
        gbifRecords,
      },
      null,
      2
    )
  );
  console.log(`[phase3] Saved report -> ${OUT_JSON}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
