#!/usr/bin/env python3
"""Harvest full EMA HMPC herbal monograph sections and generate migration 00112.

Reads all verified slug -> EMA monograph PDF URLs from:
  1. `EMA_DIRECT` in src/lib/data/gov-sources.ts
  2. artifacts/ema-final-mapping.json
  3. verified HTTP 200 additions

Downloads PDFs to a scratch cache directory (never inside the git repo),
extracts text with `pdftotext -raw`, parses sections 4.1 (claims),
4.2 (adult-only posology, stripped of any pediatric mentions), 4.3-4.8 (safety),
and adoption/revision dates, cross-checks against `src/lib/data/dangerous-herb-slugs.ts`,
and writes idempotent SQL migration:
  supabase/migrations/00112_ema_hmpc_monograph_sources_and_backfill.sql

Usage:
  python3 scripts/harvest-ema-monograph-sources.py
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = Path(
    "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch/ema_pdfs"
)
GOV_SOURCES_PATH = ROOT / "src" / "lib" / "data" / "gov-sources.ts"
FINAL_MAP_PATH = ROOT / "artifacts" / "ema-final-mapping.json"
DANGEROUS_SLUGS_PATH = ROOT / "src" / "lib" / "data" / "dangerous-herb-slugs.ts"
OUT_SQL = ROOT / "supabase" / "migrations" / "00112_ema_hmpc_monograph_sources_and_backfill.sql"
REPORT_PATH = (
    Path("/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch")
    / "ema-harvest-report.json"
)

PEDIATRIC_RE = re.compile(
    r"\b(?:child(?:ren|hood)?|adolescents?|p[ae]diatric|infants?|toddlers?|"
    r"neonat(?:e|al)|minors?|under\s+(?:1[0-8]|[1-9])\s+years?(?:\s+of\s+age)?|"
    r"below\s+(?:1[0-8]|[1-9])\s+years?)\b",
    re.IGNORECASE,
)

BOILERPLATE_RE = re.compile(
    r"^(?:not\s+applicable|none\s+(?:known|reported|stated)|"
    r"the\s+use\s+is\s+not\s+recommended\s+unless\s+advised|"
    r"no\s+fertility\s+data\s+available|"
    r"the\s+product\s+is\s+a\s+traditional\s+herbal\s+medicinal\s+product)\b",
    re.IGNORECASE,
)


def load_dangerous_slugs() -> set[str]:
    text = DANGEROUS_SLUGS_PATH.read_text(encoding="utf-8")
    m = re.search(
        r"export const DANGEROUS_HERB_SLUGS\b[\s\S]*?new Set\(\[([\s\S]*?)\]\);",
        text,
    )
    if not m:
        raise RuntimeError("Could not parse DANGEROUS_HERB_SLUGS")
    return set(re.findall(r'"([^"]+)"', m.group(1)))


def load_slug_urls() -> dict[str, str]:
    text = GOV_SOURCES_PATH.read_text(encoding="utf-8")
    m = re.search(
        r"const EMA_DIRECT:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\n\};",
        text,
    )
    if not m:
        raise RuntimeError("Could not parse EMA_DIRECT")
    slug_urls: dict[str, str] = {}
    for entry in re.finditer(
        r'(?:"([^"]+)"|([a-z0-9-]+)):\s*\n?\s*"([^"]+)"', m.group(1)
    ):
        slug = entry.group(1) or entry.group(2)
        url = entry.group(3)
        slug_urls[slug] = url

    if FINAL_MAP_PATH.exists():
        for slug, url in json.loads(FINAL_MAP_PATH.read_text(encoding="utf-8")):
            if slug not in slug_urls:
                slug_urls[slug] = url

    return slug_urls


def download_pdf(url: str) -> Path | None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    fname = url.split("/")[-1].split("?")[0]
    path = CACHE_DIR / fname
    if path.exists() and path.stat().st_size > 10_000:
        if path.read_bytes()[:4] == b"%PDF":
            return path
    tmp_path = Path("/tmp/ema_pdfs") / fname
    if tmp_path.exists() and tmp_path.stat().st_size > 10_000 and tmp_path.read_bytes()[:4] == b"%PDF":
        path.write_bytes(tmp_path.read_bytes())
        return path
    for attempt in range(3):
        try:
            hdr_file = CACHE_DIR / f".{fname}.hdr"
            subprocess.run(
                [
                    "curl",
                    "-sL",
                    "-A",
                    "Mozilla/5.0 (compatible; HerbAlly/1.0; +https://herbally.app)",
                    "--max-time",
                    "45",
                    "-D",
                    str(hdr_file),
                    "-o",
                    str(path),
                    url,
                ],
                capture_output=True,
                timeout=50,
                check=False,
            )
            if path.exists() and path.stat().st_size > 10_000 and path.read_bytes()[:4] == b"%PDF":
                if hdr_file.exists():
                    hdr_file.unlink()
                return path
            hdr_txt = hdr_file.read_text(encoding="utf-8", errors="ignore") if hdr_file.exists() else ""
            if hdr_file.exists():
                hdr_file.unlink()
            if path.exists():
                path.unlink()
            if " 429 " in hdr_txt:
                m = re.search(r"retry-after:\s*([0-9.]+)", hdr_txt, re.I)
                wait_s = float(m.group(1)) if m else 12.0
                time.sleep(min(max(wait_s, 10.0), 30.0))
                continue
            return None
        except Exception:
            if path.exists():
                path.unlink()
            time.sleep(5.0)
    return None


def extract_text(pdf_path: Path) -> str:
    res = subprocess.run(
        ["pdftotext", "-raw", str(pdf_path), "-"],
        capture_output=True,
        text=True,
        timeout=30,
    )
    return res.stdout or ""


def clean_pdf_noise(raw: str) -> str:
    pages = raw.split("\x0c")
    started = False
    cleaned_pages: list[str] = []
    for page in pages:
        if not started:
            if re.search(
                r"(?m)^\s*(?:1\.?\s+Name\s+of\b|4\.?\s+Clinical\s+particulars\b)",
                page,
                re.IGNORECASE,
            ):
                started = True
            else:
                continue
        p = page
        # Strip EMA monograph title + EMA/HMPC ref + Page X/Y running headers/footers (single or multi-line)
        p = re.sub(
            r"(?im)^\s*(?:European Union|Community)\s+herbal\s+monograph\s+on\b[\s\S]*?Page\s+\d+/\d+\s*",
            "",
            p,
        )
        # Strip section-1 top monograph title block before "1. Name of the medicinal product"
        p = re.sub(
            r"(?is)^\s*(?:European Union|Community)\s+herbal\s+monograph\s+on\b[\s\S]*?(?=^\s*[12]\.\s+(?:Name|Qualitative))",
            "",
            p,
        )
        # Strip bottom-of-page numbered quality/Ph.Eur./guideline footnote blocks (ASCII or PUA symbol numeral)
        p = re.sub(
            r"(?im)^\s*(?:\d+|[\uf020-\uf0ff])\s*(?:\n+\s*|\s+)(?:The\s+(?:declaration|material\s+complies)|"
            r"Detailed\s+specifications|For\s+guidance\s+on\s+herbal\s+substance|"
            r"According\s+to\s+the)[\s\S]*$",
            "",
            p,
        )
        out_lines: list[str] = []
        for line in p.splitlines():
            s = re.sub(r"\s+", " ", line).strip()
            if not s:
                out_lines.append("")
                continue
            # Drop standalone footnote index lines like "1", "2", or PUA symbol glyph
            if re.match(r"^(?:\d{1,2}|[\uf020-\uf0ff])$", s):
                continue
            if re.match(
                r"^(?:EMA/HMPC/\d+|EMEA/HMPC/\d+|©\s*European Medicines Agency|"
                r"Page \d+/\d+|Well-established use\s+Traditional use|"
                r"Well-established use$|Traditional use$)",
                s,
                re.IGNORECASE,
            ):
                continue
            if re.match(
                r"^(?:\d+|[\uf020-\uf0ff])\s+(?:The\s+(?:declaration|material\s+complies)|"
                r"Detailed\s+specifications|"
                r"For\s+guidance\s+on\s+herbal\s+substance|"
                r"According\s+to\s+the)",
                s,
                re.IGNORECASE,
            ):
                continue
            out_lines.append(s)
        page_txt = re.sub(r"\n{3,}", "\n\n", "\n".join(out_lines)).strip()
        if page_txt:
            cleaned_pages.append(page_txt)
    return "\n".join(cleaned_pages)


SECTION_TITLES = {
    "4.1": r"(?m)^\s*4\.1\.?\s+Therapeutic\s+indications?\b[^\n]*",
    "4.2": r"(?m)^\s*4\.2\.?\s+Posology[^\n]*(?:\n+\s*(?:and\s+method\s+of\s+administration|method\s+of\s+administration|of\s+administration)\b[^\n]*)*",
    "4.3": r"(?m)^\s*4\.3\.?\s+Contraindications?\b[^\n]*",
    "4.4": r"(?m)^\s*4\.4\.?\s+Special\s+warnings[^\n]*(?:\n+\s*(?:and\s+precautions(?:\s+for\s+use)?|precautions\s+for\s+use|for\s+use)\b[^\n]*)*",
    "4.5": r"(?m)^\s*4\.5\.?\s+Interactions?[^\n]*(?:\n+\s*(?:with\s+other\s+medicinal\s+products[^\n]*|and\s+other\s+forms\s+of\s+interaction[^\n]*|other\s+forms\s+of\s+interaction[^\n]*|of\s+interaction[^\n]*))*",
    "4.6": r"(?m)^\s*4\.6\.?\s+Fertility[^\n]*(?:\n+\s*(?:pregnancy\s+and\s+lactation|and\s+lactation)\b[^\n]*)*",
    "4.7": r"(?m)^\s*4\.7\.?\s+Effects\s+on\s+ability[^\n]*(?:\n+\s*(?:to\s+drive\s+and\s+use\s+machines|drive\s+and\s+use\s+machines|use\s+machines)\b[^\n]*)*",
    "4.8": r"(?m)^\s*4\.8\.?\s+Undesirable\s+effects?\b[^\n]*",
    "4.9": r"(?m)^\s*4\.9\.?\s+Overdose\b[^\n]*",
    "5.": r"(?m)^\s*5\.?\s+(?:Pharmacological\s+properties|5\.1\.?\s+Pharmacodynamic)[^\n]*",
    "5 ": r"(?m)^\s*5\.1\.?\s+Pharmacological\s+properties[^\n]*",
}


def slice_section(text: str, section_num: str, next_nums: list[str]) -> str:
    start_pat = SECTION_TITLES.get(section_num, re.escape(section_num))
    m = re.search(start_pat, text, re.IGNORECASE)
    if not m:
        return ""
    start = m.end()
    end = len(text)
    for nxt in next_nums:
        nxt_pat = SECTION_TITLES.get(nxt, re.escape(nxt))
        nm = re.search(nxt_pat, text[start:], re.IGNORECASE)
        if nm:
            end = min(end, start + nm.start())
    return text[start:end]


TRAILING_STOPWORDS = frozenset(
    {"for", "of", "in", "to", "and", "or", "the", "a", "an", "with", "as", "by", "on", "at"}
)


def trim_cleanly(text: str, max_len: int, suffix: str = "…") -> str:
    if len(text) <= max_len:
        return text
    cut = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,;:")
    words = cut.split()
    while len(words) > 4 and words[-1].lower().strip(".,;:") in TRAILING_STOPWORDS:
        words.pop()
    return " ".join(words).rstrip(" ,;:") + suffix


def clean_inline_artifacts(raw: str) -> str:
    s = re.sub(r"[\uf020-\uf0ff]", " ", raw)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(
        r"(?:\b\d+\s+)?(?:The\s+declaration\s+of\s+the\s+active\s+substance\(s\).*?quality\s+guidance\.?|"
        r"The\s+material\s+complies\s+with\s+the\s+Ph\.\s*Eur\..*?\)\.?|"
        r"For\s+guidance\s+on\s+herbal\s+substance.*?(?:Rev\.?\s*\d*\)\.?|$))",
        " ",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(
        r"\b4\.[1-9]\.?\s+(?:Therapeutic\s+indications?|Posology(?:\s+and\s+method\s+of\s+administration)?|"
        r"Contraindications?|Special\s+warnings(?:\s+and\s+precautions\s+for\s+use)?|"
        r"Interactions?\s+with\s+other\s+medicinal\s+products(?:\s+and\s+other\s+forms\s+of\s+interaction)?|"
        r"Fertility,\s+pregnancy\s+and\s+lactation|Undesirable\s+effects?|Overdose)\b",
        " ",
        s,
        flags=re.IGNORECASE,
    )
    # Remove trailing orphan footnote numerals left after "to aid 1" or "mouth 1"
    s = re.sub(r"\s+\d{1,2}\s*$", "", s)
    return re.sub(r"\s+", " ", s).strip()


def split_clean_items(block: str, max_items: int, min_len: int = 25, max_len: int = 360) -> list[str]:
    if not block:
        return []
    paragraphs = [clean_inline_artifacts(p) for p in re.split(r"\n\s*\n+", block) if p.strip()]
    parts: list[str] = []
    for para in paragraphs:
        if not para:
            continue
        subparts = re.split(
            r"(?<=\.)\s+(?=(?:Indication\s*\d+\)|[a-z]\)|Traditional\s+herbal|Herbal\s+medicinal|Patients\b|Concomitant\b|The\s+use\b|Use\s+is\b|Hypersensitivity\b|Gastrointestinal\b|If\s+symptoms\b|Allergic\b|Adverse\b|Safety\b))",
            para,
        )
        parts.extend(subparts)
    items: list[str] = []
    seen: set[str] = set()
    for p in parts:
        cleaned = clean_inline_artifacts(p.strip(" ;,-•’'"))
        cleaned = re.sub(
            r"^(?:Therapeutic\s+indications?|Contraindications?|Special\s+warnings(?:\s+and\s+precautions\s+for\s+use)?|"
            r"and\s+precautions\s+for\s+use|"
            r"Interactions?\s+with\s+other\s+medicinal\s+products(?:\s+and\s+other\s+forms\s+of\s+interaction)?|"
            r"(?:with\s+other\s+medicinal\s+products(?:\s+and\s+other\s+forms\s+of\s+interaction)?)|"
            r"Fertility,\s+pregnancy\s+and\s+lactation|(?:pregnancy\s+and\s+lactation)|Undesirable\s+effects?|of\s+interaction|and\s+method\s+of\s+administration)\s*",
            "",
            cleaned,
            flags=re.IGNORECASE,
        ).strip()
        cleaned = re.sub(r"\s+‘[^’]+’\)?\s*$", "", cleaned).strip()
        if len(cleaned) < min_len:
            continue
        if cleaned.startswith(")"):
            continue
        if re.match(r"^[a-z]", cleaned) and not re.match(r"^[a-f]\d?\)\s+", cleaned):
            continue
        if BOILERPLATE_RE.match(cleaned) or re.search(r"\bNone\s+(?:reported|known)\s*\.?$", cleaned, re.I):
            continue
        cleaned = trim_cleanly(cleaned, max_len, "…")
        key = cleaned.lower()[:60]
        if key in seen:
            continue
        seen.add(key)
        items.append(cleaned)
        if len(items) >= max_items:
            break
    return items


def parse_posology(block: str) -> list[str]:
    if not block:
        return []
    flat = clean_inline_artifacts(block)
    flat = re.sub(
        r"^(?:and\s+method\s+of\s+administration\s*)?(?:\d+\s+)?Posology\s*",
        "",
        flat,
        flags=re.IGNORECASE,
    )
    sentences = re.split(r"(?<=[.!?])\s+|\s+(?=[a-z]\)\s+)", flat)
    kept: list[str] = []
    for s in sentences:
        st = clean_inline_artifacts(s)
        if len(st) < 12:
            continue
        if PEDIATRIC_RE.search(st):
            continue
        if re.match(r"^(?:Method\s+of\s+administration|Duration\s+of\s+use)\s*$", st, re.I):
            continue
        if re.match(r"^See\s+section\s+\d", st, re.I) and not re.search(r"\b\d+(?:\.\d+)?\s*(?:mg|g|ml|µg|drops?|capsules?|tablets?)\b", st, re.I):
            continue
        kept.append(st)
    if not kept:
        return []
    joined = re.sub(r"\s+", " ", " ".join(kept)).strip()
    if len(joined) > 420:
        joined = trim_cleanly(joined, 420, ".")
        joined = re.sub(r"\s+[a-f]\)\s*\S{0,15}\.?$", ".", joined).strip()
    return [joined] if len(joined) >= 15 and not PEDIATRIC_RE.search(joined) else []


MONTHS = {
    "january": "01", "february": "02", "march": "03", "april": "04",
    "may": "05", "june": "06", "july": "07", "august": "08",
    "september": "09", "october": "10", "november": "11", "december": "12",
}


def parse_monograph_date(raw: str) -> str | None:
    head = raw[:3500]
    for m in re.finditer(r"(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})", head, re.I):
        day = int(m.group(1))
        mon = MONTHS[m.group(2).lower()]
        yr = m.group(3)
        if 2005 <= int(yr) <= 2030 and 1 <= day <= 31:
            return f"{yr}-{mon}-{day:02d}"
    return None


def sql_str(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def sql_jsonb(value: object) -> str:
    dumped = json.dumps(value, ensure_ascii=False)
    return "'" + dumped.replace("'", "''") + "'::jsonb"


def process_one(args: tuple[str, str, bool]) -> dict:
    slug, url, is_dangerous = args
    pdf = download_pdf(url)
    if not pdf:
        return {"slug": slug, "url": url, "status": "download_failed"}
    raw = extract_text(pdf)
    if len(raw.strip()) < 400:
        return {"slug": slug, "url": url, "status": "no_text_layer"}
    cleaned = clean_pdf_noise(raw)
    mdate = parse_monograph_date(raw)

    sec_41 = slice_section(cleaned, "4.1", ["4.2", "4.3"])
    sec_42 = slice_section(cleaned, "4.2", ["4.3", "4.4"])
    sec_43 = slice_section(cleaned, "4.3", ["4.4", "4.5"])
    sec_44 = slice_section(cleaned, "4.4", ["4.5", "4.6"])
    sec_45 = slice_section(cleaned, "4.5", ["4.6", "4.7", "4.8"])
    sec_46 = slice_section(cleaned, "4.6", ["4.7", "4.8"])
    sec_48 = slice_section(cleaned, "4.8", ["4.9", "5.", "5 "])

    claims = [] if is_dangerous else split_clean_items(sec_41, max_items=6, min_len=20, max_len=340)
    doses = [] if is_dangerous else parse_posology(sec_42)

    safety: list[str] = []
    for blk in (sec_43, sec_44, sec_45, sec_46, sec_48):
        safety.extend(split_clean_items(blk, max_items=3, min_len=22, max_len=320))
    # Deduplicate safety while keeping order
    dedup_safety: list[str] = []
    seen_s: set[str] = set()
    for item in safety:
        k = item.lower()[:55]
        if k not in seen_s:
            seen_s.add(k)
            dedup_safety.append(item)
        if len(dedup_safety) >= 10:
            break

    if not claims and not dedup_safety and not doses:
        return {"slug": slug, "url": url, "status": "empty_sections"}

    # Clean short indications/contraindications/side_effects for herbs table fallback columns
    contra_items = split_clean_items(sec_43, max_items=5, min_len=15, max_len=200)
    se_items = split_clean_items(sec_48, max_items=5, min_len=15, max_len=200)
    trad_items = [
        trim_cleanly(c, 175, "").rstrip(" ,;:…")
        for c in claims[:5]
    ]

    return {
        "slug": slug,
        "url": url,
        "status": "ok",
        "is_dangerous": is_dangerous,
        "monograph_date": mdate,
        "claims": claims,
        "safety": dedup_safety,
        "doses": doses,
        "contra_items": contra_items,
        "se_items": se_items,
        "trad_items": trad_items,
    }


def main() -> None:
    dangerous = load_dangerous_slugs()
    slug_urls = load_slug_urls()
    print(f"[ema-harvest] {len(slug_urls)} distinct slugs mapped; downloading & parsing...")

    tasks = [(slug, url, slug in dangerous) for slug, url in sorted(slug_urls.items())]
    results = []
    seen_urls: dict[str, Path | None] = {}
    for slug, url, is_d in tasks:
        if url not in seen_urls:
            fname = url.split("/")[-1].split("?")[0]
            cached = (CACHE_DIR / fname).exists() and (CACHE_DIR / fname).stat().st_size > 10_000
            p = download_pdf(url)
            seen_urls[url] = p
            if not cached:
                time.sleep(2.0)
        results.append(process_one((slug, url, is_d)))

    ok_rows = [r for r in results if r["status"] == "ok"]
    status_counts: dict[str, int] = {}
    for r in results:
        status_counts[r["status"]] = status_counts.get(r["status"], 0) + 1
    print("[ema-harvest] status breakdown:", json.dumps(status_counts))

    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(json.dumps(results, indent=2), encoding="utf-8")

    # Build SQL migration
    today_iso = date.today().isoformat()
    lines: list[str] = [
        "-- 00112_ema_hmpc_monograph_sources_and_backfill.sql",
        f"-- Harvested {len(ok_rows)} verified EMA HMPC herbal monographs (claims, adult-only posology, safety, dates).",
        "-- Cross-checks and backfills missing provenance, adult dosage (non-dangerous only),",
        "-- contraindications, side effects, and traditional uses on public.herbs, then refreshes bundles.",
        "",
        "BEGIN;",
        "",
        "-- 1. Canonicalize legacy short 'EMA' / 'EMA HMPC' source labels when canonical row absent",
        "UPDATE public.herb_monograph_sources s",
        "SET source = 'European Medicines Agency (HMPC)'",
        "WHERE s.source IN ('EMA', 'EMA HMPC')",
        "  AND NOT EXISTS (",
        "    SELECT 1 FROM public.herb_monograph_sources e",
        "    WHERE e.herb_slug = s.herb_slug",
        "      AND e.source = 'European Medicines Agency (HMPC)'",
        "  );",
        "",
        "DELETE FROM public.herb_monograph_sources s",
        "WHERE s.source IN ('EMA', 'EMA HMPC')",
        "  AND EXISTS (",
        "    SELECT 1 FROM public.herb_monograph_sources e",
        "    WHERE e.herb_slug = s.herb_slug",
        "      AND e.source = 'European Medicines Agency (HMPC)'",
        "  );",
        "",
        "-- 2. Seed and upgrade EMA HMPC monograph rows with full verbatim claims, safety, and adult doses",
        "WITH ema_seed (",
        "  herb_slug, url, monograph_date, claims, safety, doses,",
        "  dosage_adult, contra_arr, se_arr, trad_arr, allow_dose",
        ") AS (",
        "  VALUES",
    ]

    value_rows: list[str] = []
    for r in ok_rows:
        dose_text = r["doses"][0] if (r["doses"] and not r["is_dangerous"]) else None
        allow_dose = "true" if not r["is_dangerous"] else "false"
        contra_sql = (
            "ARRAY[" + ", ".join(sql_str(x) for x in r["contra_items"]) + "]::text[]"
            if r["contra_items"]
            else "NULL::text[]"
        )
        se_sql = (
            "ARRAY[" + ", ".join(sql_str(x) for x in r["se_items"]) + "]::text[]"
            if r["se_items"]
            else "NULL::text[]"
        )
        trad_sql = (
            "ARRAY[" + ", ".join(sql_str(x) for x in r["trad_items"]) + "]::text[]"
            if r["trad_items"]
            else "NULL::text[]"
        )
        mdate_sql = f"{sql_str(r['monograph_date'])}::date" if r["monograph_date"] else "NULL::date"
        value_rows.append(
            "  (\n"
            f"    {sql_str(r['slug'])},\n"
            f"    {sql_str(r['url'])},\n"
            f"    {mdate_sql},\n"
            f"    {sql_jsonb(r['claims'])},\n"
            f"    {sql_jsonb(r['safety'])},\n"
            f"    {sql_jsonb(r['doses'])},\n"
            f"    {sql_str(dose_text)},\n"
            f"    {contra_sql},\n"
            f"    {se_sql},\n"
            f"    {trad_sql},\n"
            f"    {allow_dose}\n"
            "  )"
        )

    lines.append(",\n".join(value_rows))
    lines.extend([
        "),",
        "-- Update existing EMA HMPC rows only where claims/safety/doses are empty or footnote-corrupted",
        "updated_existing AS (",
        "  UPDATE public.herb_monograph_sources t",
        "  SET",
        "    url = s.url,",
        "    licence = 'ema-reproduction-with-attribution',",
        "    attribution = 'European Medicines Agency (EMA). Reproduced with attribution under the EMA legal notice.',",
        "    monograph_date = COALESCE(s.monograph_date, t.monograph_date),",
        "    claims = CASE",
        "      WHEN (",
        "        jsonb_array_length(COALESCE(t.claims, '[]'::jsonb)) = 0",
        "        OR t.claims::text ~* 'declaration of the active substance|material complies with the Ph\\. Eur\\.'",
        "      ) AND jsonb_array_length(s.claims) > 0",
        "      THEN s.claims",
        "      ELSE t.claims",
        "    END,",
        "    safety = CASE WHEN jsonb_array_length(COALESCE(t.safety, '[]'::jsonb)) = 0 AND jsonb_array_length(s.safety) > 0 THEN s.safety ELSE t.safety END,",
        "    doses = CASE",
        "      WHEN NOT s.allow_dose THEN '[]'::jsonb",
        "      WHEN jsonb_array_length(COALESCE(t.doses, '[]'::jsonb)) = 0 AND jsonb_array_length(s.doses) > 0 THEN s.doses",
        "      ELSE t.doses",
        "    END,",
        "    generation_method = 'imported-ema-licensed',",
        f"    retrieved_at = '{today_iso}'::date",
        "  FROM ema_seed s",
        "  JOIN public.herbs h ON h.slug = s.herb_slug AND h.is_published = true",
        "  WHERE t.herb_slug = s.herb_slug",
        "    AND t.source = 'European Medicines Agency (HMPC)'",
        "  RETURNING t.herb_slug",
        "),",
        "inserted_new AS (",
        "  INSERT INTO public.herb_monograph_sources (",
        "    herb_slug, source, licence, attribution, url,",
        "    claims, safety, doses, generation_method, monograph_date, retrieved_at",
        "  )",
        "  SELECT",
        "    s.herb_slug,",
        "    'European Medicines Agency (HMPC)',",
        "    'ema-reproduction-with-attribution',",
        "    'European Medicines Agency (EMA). Reproduced with attribution under the EMA legal notice.',",
        "    s.url,",
        "    s.claims,",
        "    s.safety,",
        "    s.doses,",
        "    'imported-ema-licensed',",
        "    s.monograph_date,",
        f"    '{today_iso}'::date",
        "  FROM ema_seed s",
        "  JOIN public.herbs h ON h.slug = s.herb_slug AND h.is_published = true",
        "  WHERE NOT EXISTS (",
        "    SELECT 1 FROM public.herb_monograph_sources e",
        "    WHERE e.herb_slug = s.herb_slug",
        "      AND e.source = 'European Medicines Agency (HMPC)'",
        "  )",
        "  RETURNING herb_slug",
        ")",
        "-- 3. Backfill provenance, missing adult dosage (non-dangerous only), and empty clinical arrays",
        "UPDATE public.herbs h",
        "SET",
        "  dosage_adult = CASE",
        "    WHEN s.allow_dose AND (h.dosage_adult IS NULL OR trim(h.dosage_adult) = '') AND s.dosage_adult IS NOT NULL",
        "    THEN s.dosage_adult",
        "    ELSE h.dosage_adult",
        "  END,",
        "  contraindications = CASE",
        "    WHEN (h.contraindications IS NULL OR cardinality(h.contraindications) = 0) AND s.contra_arr IS NOT NULL",
        "    THEN s.contra_arr",
        "    ELSE h.contraindications",
        "  END,",
        "  side_effects = CASE",
        "    WHEN (h.side_effects IS NULL OR cardinality(h.side_effects) = 0) AND s.se_arr IS NOT NULL",
        "    THEN s.se_arr",
        "    ELSE h.side_effects",
        "  END,",
        "  traditional_uses = CASE",
        "    WHEN (h.traditional_uses IS NULL OR cardinality(h.traditional_uses) = 0) AND s.trad_arr IS NOT NULL",
        "    THEN s.trad_arr",
        "    ELSE h.traditional_uses",
        "  END,",
        "  provenance = jsonb_set(",
        "    COALESCE(h.provenance, '{}'::jsonb),",
        "    '{sources}',",
        "    CASE",
        "      WHEN EXISTS (",
        "        SELECT 1",
        "        FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) elem",
        "        WHERE elem->>'name' IN ('EMA', 'EMA HMPC', 'European Medicines Agency (HMPC)')",
        "      ) THEN COALESCE(h.provenance->'sources', '[]'::jsonb)",
        "      ELSE COALESCE(h.provenance->'sources', '[]'::jsonb) || jsonb_build_array(",
        "        jsonb_build_object(",
        "          'name', 'European Medicines Agency (HMPC)',",
        "          'type', 'regulator',",
        "          'licence', 'EMA Legal Notice (attribution required)',",
        "          'url', s.url",
        "        )",
        "      )",
        "    END,",
        "    true",
        "  )",
        "FROM ema_seed s",
        "WHERE h.slug = s.herb_slug",
        "  AND h.is_published = true",
        "  AND (",
        "    (s.allow_dose AND (h.dosage_adult IS NULL OR trim(h.dosage_adult) = '') AND s.dosage_adult IS NOT NULL)",
        "    OR ((h.contraindications IS NULL OR cardinality(h.contraindications) = 0) AND s.contra_arr IS NOT NULL)",
        "    OR ((h.side_effects IS NULL OR cardinality(h.side_effects) = 0) AND s.se_arr IS NOT NULL)",
        "    OR ((h.traditional_uses IS NULL OR cardinality(h.traditional_uses) = 0) AND s.trad_arr IS NOT NULL)",
        "    OR NOT EXISTS (",
        "      SELECT 1",
        "      FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) elem",
        "      WHERE elem->>'name' IN ('EMA', 'EMA HMPC', 'European Medicines Agency (HMPC)')",
        "    )",
        "  );",
        "",
        "-- 4. Refresh precomputed bundles so live herb pages immediately surface updated EMA data",
        "DO $$",
        "DECLARE n int;",
        "BEGIN",
        "  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN",
        "    LOOP",
        "      n := public.refresh_herb_page_bundles(500);",
        "      EXIT WHEN n = 0;",
        "    END LOOP;",
        "  END IF;",
        "END $$;",
        "",
        "COMMIT;",
        "",
    ])

    OUT_SQL.write_text("\n".join(lines), encoding="utf-8")
    print(f"[ema-harvest] wrote {len(ok_rows)} EMA monographs to {OUT_SQL}")


if __name__ == "__main__":
    main()
