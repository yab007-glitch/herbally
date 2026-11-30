#!/usr/bin/env node
/**
 * Harvest missing Health Canada NHPID single-ingredient monographs for published herbs
 * that currently lack a 'Health Canada' row in public.herb_monograph_sources.
 *
 * Writes results to scratch cache JSON:
 *   /Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch/nhpid-gaps-harvest.json
 *
 * Usage:
 *   node scripts/harvest-nhpid-gaps.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCRATCH_DIR =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch";
const HC_CACHE = path.join(SCRATCH_DIR, "hc-cache");
const OUT_JSON = path.join(SCRATCH_DIR, "nhpid-gaps-harvest.json");

const STEP_MISSING_1 =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9448/output.txt";
const STEP_MISSING_2 =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/.system_generated/steps/9451/output.txt";

const UA =
  "HerbAlly/1.0 (https://herbally.app; importing Open Government Licence - Canada text with attribution)";
const LIST_URL =
  "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/monosReq?monotype=single&lang=eng";
const PAGE_URL = (id) =>
  `https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=${encodeURIComponent(id)}&lang=eng`;

const PEDIATRIC_SENTENCE_RE =
  /\b(?:child(?:ren|hood)?|adolescents?|p[ae]diatric|infants?|toddlers?|neonat(?:e|al)|minors?|under\s+(?:1[0-8]|[1-9])\s+years?)\b/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENTITIES = {
  semi: ";",
  apos: "'",
  ndash: "\u2013",
  mdash: "\u2014",
  amp: "&",
  rpar: ")",
  lpar: "(",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201C",
  rdquo: "\u201D",
  nbsp: " ",
  eacute: "\u00E9",
  Eacute: "\u00C9",
  egrave: "\u00E8",
  agrave: "\u00E0",
  aacute: "\u00E1",
  auml: "\u00E4",
  ouml: "\u00F6",
  uuml: "\u00FC",
  oacute: "\u00F3",
  iacute: "\u00ED",
  oslash: "\u00F8",
  ccedil: "\u00E7",
  ocirc: "\u00F4",
  alpha: "\u03B1",
  omega: "\u03C9",
  reg: "\u00AE",
  gt: ">",
  lt: "<",
  ge: "\u2265",
  le: "\u2264",
  quot: '"',
};

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16))
    )
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-zA-Z][a-zA-Z0-9]{1,10});/g, (m, name) =>
      Object.prototype.hasOwnProperty.call(ENTITIES, name) ? ENTITIES[name] : m
    );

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

function loadHcDirect() {
  const txt = readFileSync(
    path.join(ROOT, "src/lib/data/gov-sources.ts"),
    "utf8"
  );
  const m = txt.match(
    /const HC_DIRECT:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\n\};/
  );
  if (!m) return {};
  const map = {};
  for (const hit of m[1].matchAll(
    /(?:"([^"]+)"|([a-z0-9-]+)):\s*\n?\s*"([^"]+)"/g
  )) {
    const slug = hit[1] ?? hit[2];
    const url = hit[3];
    const atidM = url.match(/atid=([^&]+)/);
    if (atidM) map[slug] = decodeURIComponent(atidM[1]);
  }
  return map;
}

function toLines(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i);
  let body = main ? main[0] : html;
  body = body
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<select[\s\S]*?<\/select>/gi, " ")
    .replace(/<option[\s\S]*?<\/option>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<form[\s\S]*?<\/form>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");
  return decode(body.replace(/<[^>]+>/g, "\n"))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const STOP = [
  /^Use\(s\) or Purpose\(s\)$/i,
  /^Dose\(s\)$/i,
  /^Direction\(s\) for use/i,
  /^Duration\(s\) of Use/i,
  /^Risk Information$/i,
  /^Caution\(s\) and warning\(s\)$/i,
  /^Contraindication\(s\)$/i,
  /^Known adverse reaction\(s\)$/i,
  /^References?$/i,
  /^Route of Administration$/i,
  /^Dosage Form\(s\)$/i,
  /^Monograph combination guide$/i,
  /^Non-medicinal ingredients$/i,
  /^Storage conditions?$/i,
  /^Specifications?$/i,
  /^Example product/i,
  /^Date$/i,
  /^Subpopulation\(s\)$/i,
  /^Quantity\(ies\)$/i,
  /^Notes?$/i,
];

function section(lines, startRe, endRes, ignoreStop = []) {
  const start = lines.findIndex((l) => startRe.test(l));
  if (start < 0) return [];
  let end = lines.length;
  const stops = [
    ...endRes,
    ...STOP.filter((re) => !ignoreStop.some((x) => String(x) === String(re))),
  ];
  for (const re of stops) {
    const i = lines.findIndex((l, n) => n > start && re.test(l));
    if (i >= 0 && i < end) end = i;
  }
  return lines.slice(start + 1, end);
}

function clean(items) {
  return items
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(
      (l) =>
        l &&
        l.length >= 12 &&
        !/^\(PDF Version/i.test(l) &&
        !/^This monograph is intended to serve as a guide/i.test(l) &&
        !/^Table \d+/i.test(l) &&
        !/^Notes?$/i.test(l) &&
        !/^(Must |Non-medicinal|Storage conditions?|Specifications?|Example product|Products making|All products$|All uses$|For multi-ingredient|To prevent the product|When ALL of|Subpopulation\(s\)$|Quantity\(ies\)$|Methods of preparation)/i.test(
          l
        )
    );
}

function stripPediatric(items) {
  return items
    .map((text) =>
      text
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.trim() && !PEDIATRIC_SENTENCE_RE.test(s))
        .join(" ")
        .trim()
    )
    .filter((s) => s.length >= 12 && !PEDIATRIC_SENTENCE_RE.test(s));
}

async function fetchCached(atid) {
  mkdirSync(HC_CACHE, { recursive: true });
  const safeName = atid.replace(/[^a-zA-Z0-9._-]/g, "_");
  const file = path.join(HC_CACHE, `${safeName}.html`);
  if (existsSync(file)) return readFileSync(file, "utf8");
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(PAGE_URL(atid), {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(20000),
      });
      const body = await r.text();
      if (r.ok && body.length > 1500 && !/^\{"timestamp"/.test(body)) {
        writeFileSync(file, body);
        await sleep(450);
        return body;
      }
    } catch {
      /* retry */
    }
    await sleep(1200 * (attempt + 1));
  }
  return null;
}

const normalise = (v) =>
  (v ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(
      /\b(extract|extracts|powder|powdered|dry|dried|oral|topical|root|leaf|leaves|herb|seed|seeds|fruit|flower|flowers|bark|gel|tincture|standardized|standardised)\b/g,
      " "
    )
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

async function main() {
  mkdirSync(SCRATCH_DIR, { recursive: true });
  const dangerous = loadDangerousSlugs();
  const hcDirect = loadHcDirect();

  const missingHerbs = [
    ...parseUntrustedJsonArray(STEP_MISSING_1),
    ...parseUntrustedJsonArray(STEP_MISSING_2),
  ];
  console.log(
    `[hc-gaps] ${missingHerbs.length} published herbs lack a Health Canada row`
  );

  const byScientific = new Map();
  const byNormalised = new Map();
  const bySlug = new Map();
  for (const h of missingHerbs) {
    bySlug.set(h.slug, h);
    if (h.scientific_name) {
      const sci = h.scientific_name.toLowerCase().trim();
      const list = byScientific.get(sci) ?? [];
      list.push(h);
      byScientific.set(sci, list);
    }
    for (const key of new Set([
      normalise(h.name ?? ""),
      normalise(h.slug.replace(/-/g, " ")),
    ])) {
      if (!key) continue;
      const list = byNormalised.get(key) ?? [];
      list.push(h);
      byNormalised.set(key, list);
    }
  }

  const listingHtml = await fetch(LIST_URL, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(25000),
  }).then((r) => r.text());

  const pairs = [
    ...listingHtml.matchAll(
      /href="(?:\.\/)?atReq[^"]*?atid=([^&"]+)[^"]*"[^>]*>([^<]{2,110})</g
    ),
  ].map(([, id, name]) => ({
    id: decodeURIComponent(decode(id)),
    name: decode(name).replace(/\s+/g, " ").trim(),
  }));

  const seenAtid = new Set();
  const entries = pairs.filter((p) =>
    seenAtid.has(p.id) ? false : seenAtid.add(p.id)
  );
  console.log(
    `[hc-gaps] ${entries.length} single-ingredient monographs fetched`
  );

  // Build candidate slug -> atid list
  const matchedPairs = new Map(); // slug -> { herb, atid, matchedBy }

  // 1) Direct overrides from HC_DIRECT not yet in herb_monograph_sources
  for (const [slug, atid] of Object.entries(hcDirect)) {
    const herb = bySlug.get(slug);
    if (herb && !matchedPairs.has(slug)) {
      matchedPairs.set(slug, { herb, atid, matchedBy: "HC_DIRECT" });
    }
  }

  // 2) Listing binomial and unambiguous common-name matches against missing herbs
  for (const entry of entries) {
    const listingBase = entry.name.split(/\s+[-–]\s+/)[0].trim();
    const listingBinomial =
      (entry.name.match(/[-–]\s*([A-Z][a-z]+ [a-z-]{3,})/) ?? [])[1] ?? null;

    let herb = null;
    let matchedBy = "";
    if (listingBinomial) {
      const sciHits = byScientific.get(listingBinomial.toLowerCase());
      if (sciHits && sciHits.length === 1) {
        herb = sciHits[0];
        matchedBy = "listing_binomial";
      }
    }
    if (!herb) {
      const norm = normalise(listingBase);
      const normHits = byNormalised.get(norm);
      if (norm && normHits && normHits.length === 1) {
        herb = normHits[0];
        matchedBy = "common_name";
      }
    }
    if (herb && !matchedPairs.has(herb.slug)) {
      matchedPairs.set(herb.slug, { herb, atid: entry.id, matchedBy });
    }
  }

  console.log(
    `[hc-gaps] Matched ${matchedPairs.size} missing herbs to NHPID monographs; downloading pages...`
  );

  const records = [];
  for (const { herb, atid, matchedBy } of matchedPairs.values()) {
    const html = await fetchCached(atid);
    if (!html) continue;
    const lines = toLines(html);
    const isDangerous = dangerous.has(herb.slug);

    const claimsRaw = clean(
      section(lines, /^Use\(s\) or Purpose\(s\)$/i, [
        /^Dose\(s\)$/i,
        /^Notes?$/i,
      ])
    );
    const dosesRaw = isDangerous
      ? []
      : clean(
          section(
            lines,
            /^Dose\(s\)$/i,
            [
              /^Direction\(s\) for use/i,
              /^Duration\(s\) of Use/i,
              /^Risk Information$/i,
            ],
            [/^Subpopulation\(s\)$/i, /^Quantity\(ies\)$/i, /^Notes?$/i]
          )
        );
    const riskRaw = clean(
      section(lines, /^Risk Information$/i, [/^References?$/i])
    );
    const cautions = clean(
      section(lines, /^Caution\(s\) and warning\(s\)$/i, [
        /^Contraindication\(s\)$/i,
      ])
    );
    const contras = clean(
      section(lines, /^Contraindication\(s\)$/i, [
        /^Known adverse reaction\(s\)$/i,
        /^References?$/i,
      ])
    );
    const adverse = clean(
      section(lines, /^Known adverse reaction\(s\)$/i, [/^References?$/i])
    );

    const safety = [
      ...new Set([...cautions, ...contras, ...adverse, ...riskRaw]),
    ]
      .filter((s) => s.length >= 12 && s.length <= 360)
      .slice(0, 12);
    const claims = isDangerous ? [] : [...new Set(claimsRaw)].slice(0, 8);
    const doses = isDangerous
      ? []
      : [...new Set(stripPediatric(dosesRaw))].slice(0, 8);

    if (claims.length === 0 && safety.length === 0) continue;

    let mdate = null;
    const dateLine = lines.find((l) => /^\d{4}-\d{2}-\d{2}$/.test(l));
    if (dateLine) mdate = dateLine;

    records.push({
      slug: herb.slug,
      atid,
      matchedBy,
      url: PAGE_URL(atid),
      monograph_date: mdate,
      claims,
      safety,
      doses,
      is_dangerous: isDangerous,
    });
  }

  writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        count: records.length,
        records,
      },
      null,
      2
    )
  );
  console.log(
    `[hc-gaps] Harvested ${records.length} NHPID gap records -> ${OUT_JSON}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
