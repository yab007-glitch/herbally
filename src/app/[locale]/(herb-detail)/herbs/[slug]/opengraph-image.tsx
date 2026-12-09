import { ImageResponse } from "next/og";
import { getDangerousHerb } from "@/lib/data/dangerous-herbs";

/**
 * Per-herb social card.
 *
 * Until now every herb shared the one site-wide `/opengraph-image`, so a link
 * to Turmeric, Milk Thistle or Lion's Mane all previewed identically. This
 * route renders the herb's own name and evidence grade instead.
 *
 * Typographic on purpose: fetching the herb's photograph server-side would add
 * a Wikimedia round-trip (and its rate limit) to every social scrape, and a
 * failed fetch would break the card rather than degrade it.
 */
export const alt = "HerbAlly herb profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

interface HerbOg {
  name: string;
  scientific_name: string;
  evidence_level: string | null;
  name_fr?: string | null;
}

const SLUG_RE = /^[a-z0-9-]{1,120}$/;

const OG_CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
};

async function loadHerb(slug: string): Promise<HerbOg | null> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  try {
    const res = await fetch(
      `${base}/rest/v1/herbs?slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&select=name,scientific_name,evidence_level,name_fr&limit=1`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 604800 },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as HerbOg[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

const EVIDENCE_LABEL_EN: Record<string, string> = {
  A: "Evidence A · Multiple RCTs",
  B: "Evidence B · Some clinical data",
  C: "Evidence C · Preliminary / preclinical",
  trad: "Traditional use",
};

const EVIDENCE_LABEL_FR: Record<string, string> = {
  A: "Niveau A · Multiples ERC",
  B: "Niveau B · Données cliniques modérées",
  C: "Niveau C · Préliminaire / préclinique",
  trad: "Usage traditionnel",
};

export default async function HerbOpengraphImage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  if (!SLUG_RE.test(slug)) {
    return new Response("Not Found", { status: 404 });
  }
  const fr = locale === "fr";
  const dangerousInfo = getDangerousHerb(slug);
  const herb = await loadHerb(slug);
  if (!dangerousInfo && !herb) {
    return new Response("Not Found", { status: 404 });
  }
  const name =
    (fr ? herb?.name_fr?.trim() : undefined) ||
    herb?.name ||
    slug.replace(/-/g, " ");
  const scientific = herb?.scientific_name ?? "";
  if (dangerousInfo) {
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#7f1d1d",
          padding: "68px 76px",
          fontFamily: "system-ui, sans-serif",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 1.5,
            color: "#fecaca",
          }}
        >
          <div style={{ display: "flex" }}>
            {fr
              ? "QUARANTAINE BOTANIQUE TOXIQUE PERMANENTE"
              : "PERMANENT TOXIC BOTANICAL QUARANTINE"}
          </div>
          <div style={{ display: "flex" }}>herbally.app</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: name.length > 26 ? 64 : 84,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -1.5,
            }}
          >
            {name}
          </div>
          {scientific ? (
            <div
              style={{
                display: "flex",
                fontSize: 34,
                fontStyle: "italic",
                color: "#fecaca",
              }}
            >
              {scientific}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 10,
              padding: "12px 24px",
              borderRadius: 999,
              border: "2px solid #fca5a5",
              background: "#991b1b",
              fontSize: 24,
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            {fr
              ? "NE PAS CONSOMMER · PAS UNE PLANTE MÉDICINALE"
              : "DO NOT CONSUME · NOT AN HERBAL MEDICINE"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 21,
            fontWeight: 600,
            color: "#fee2e2",
            borderTop: "1px solid #b91c1c",
            paddingTop: 24,
          }}
        >
          <div style={{ display: "flex" }}>
            {fr
              ? "Centre antipoison É.-U. 1-800-222-1222 · Canada 1-844-764-7669 · 911"
              : "Poison Control US 1-800-222-1222 · Canada 1-844-764-7669 · 911"}
          </div>
        </div>
      </div>,
      { ...size, headers: OG_CACHE_HEADERS }
    );
  }
  const evidenceLabels = fr ? EVIDENCE_LABEL_FR : EVIDENCE_LABEL_EN;
  const evidence = herb?.evidence_level
    ? (evidenceLabels[herb.evidence_level] ??
      (fr
        ? `Niveau ${herb.evidence_level}`
        : `Evidence ${herb.evidence_level}`))
    : null;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#f7f4ec",
        padding: "68px 76px",
        fontFamily: "system-ui, sans-serif",
        color: "#1f2a24",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 26,
          letterSpacing: 1,
          color: "#2f5d46",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "#2f5d46",
            }}
          />
          <div style={{ display: "flex", fontWeight: 700 }}>HerbAlly</div>
        </div>
        <div style={{ display: "flex" }}>herbally.app</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            display: "flex",
            fontSize: name.length > 26 ? 64 : 84,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -1.5,
          }}
        >
          {name}
        </div>
        {scientific ? (
          <div
            style={{
              display: "flex",
              fontSize: 34,
              fontStyle: "italic",
              color: "#5b6b61",
            }}
          >
            {scientific}
          </div>
        ) : null}
        {evidence ? (
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid #cdd8cf",
              background: "#eef3ee",
              fontSize: 24,
              color: "#2f5d46",
            }}
          >
            {evidence}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 22,
          color: "#6b7a70",
          borderTop: "1px solid #ded8c9",
          paddingTop: 24,
        }}
      >
        <div style={{ display: "flex" }}>
          {fr
            ? "Référence gratuite sur les plantes et interactions"
            : "Free herb & drug-interaction reference"}
        </div>
        <div style={{ display: "flex" }}>English · Français</div>
      </div>
    </div>,
    { ...size, headers: OG_CACHE_HEADERS }
  );
}
