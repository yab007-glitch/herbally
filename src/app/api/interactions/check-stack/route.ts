import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { getAnonClient } from "@/lib/supabase/anonymous";
import * as interactionPairs from "@/lib/interactions/pairs";
import type { InteractionPair } from "@/lib/interactions/pairs";
import { resolveHerb } from "@/lib/interactions/resolve-herb";
import { matchInteractionPairDetailed } from "@/lib/interactions/check";
import { pairPath } from "@/lib/interactions/pair-url";
import {
  getDangerousHerb,
  getDangerousHerbParts,
  matchDangerousHerbInput,
  type DangerousHerb,
} from "@/lib/data/dangerous-herbs";
import {
  computeStackAlerts,
  highestSeverityOf,
  sortStackMatches,
  type StackConflictItem,
  type StackHerbSummary,
  type StackMatchItem,
  type StackQuarantinedHerbItem,
  type StackUnrecordedItem,
  type StackWithheldItem,
} from "@/lib/interactions/stack";
import { rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { logger } from "@/lib/utils/logger";
import { readJsonBodyWithLimit } from "@/lib/http/read-json-body";
import { assertSameOrigin } from "@/lib/http/same-origin";

const MAX_STACK_ITEMS = 10;

const checkStackBodySchema = z.object({
  herbs: z.array(z.string()).max(MAX_STACK_ITEMS * 2),
  drugs: z.array(z.string()).max(MAX_STACK_ITEMS * 2),
  locale: z.enum(["en", "fr"]).optional(),
});

function normalizeTerms(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.replace(/[<>]/g, "").trim().slice(0, 120);
    if (trimmed.length < 2) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * Multi-herb × multi-medication safety checker.
 *
 * POST /api/interactions/check-stack
 * Body: { herbs: string[], drugs: string[], locale?: "en" | "fr" }
 */
export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const headerFr = request.headers.get("x-locale") === "fr";

  const { success } = await rateLimitLocal(
    rateLimitKey("interactions-stack", getClientIP(request)),
    30,
    60_000
  );
  if (!success) {
    return NextResponse.json(
      {
        error: headerFr
          ? "Trop de requêtes. Réessayez dans une minute."
          : "Too many requests. Try again in a minute.",
        rateLimited: true,
      },
      { status: 429, headers: { "Retry-After": "60", ...NO_STORE_HEADERS } }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 16 * 1024);
  if (!bodyResult.ok) {
    return NextResponse.json(
      {
        error:
          bodyResult.reason === "too_large"
            ? headerFr
              ? "Corps de requête trop volumineux."
              : "Request body too large."
            : headerFr
              ? "Corps JSON invalide."
              : "Invalid JSON body.",
      },
      {
        status: bodyResult.reason === "too_large" ? 413 : 400,
        headers: NO_STORE_HEADERS,
      }
    );
  }
  const rawBody = bodyResult.data;

  const parsedBody = checkStackBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        error: headerFr
          ? `Fournissez entre 1 et ${MAX_STACK_ITEMS} plantes et entre 1 et ${MAX_STACK_ITEMS} médicaments.`
          : `Provide between 1 and ${MAX_STACK_ITEMS} herbs and between 1 and ${MAX_STACK_ITEMS} medications.`,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const locale: "en" | "fr" =
    parsedBody.data.locale === "en" || parsedBody.data.locale === "fr"
      ? parsedBody.data.locale
      : headerFr
        ? "fr"
        : "en";

  const herbs = normalizeTerms(parsedBody.data.herbs);
  const drugs = normalizeTerms(parsedBody.data.drugs);

  if (
    !herbs ||
    !drugs ||
    herbs.length === 0 ||
    drugs.length === 0 ||
    herbs.length > MAX_STACK_ITEMS ||
    drugs.length > MAX_STACK_ITEMS
  ) {
    return NextResponse.json(
      {
        error:
          locale === "fr"
            ? `Fournissez entre 1 et ${MAX_STACK_ITEMS} plantes et entre 1 et ${MAX_STACK_ITEMS} médicaments.`
            : `Provide between 1 and ${MAX_STACK_ITEMS} herbs and between 1 and ${MAX_STACK_ITEMS} medications.`,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const supabase = getAnonClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          locale === "fr"
            ? "Base de données indisponible."
            : "Database unavailable.",
        unavailable: true,
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const resolvedHerbs = await Promise.all(
      herbs.map(async (input) => {
        const directDanger = matchDangerousHerbInput(input);
        if (directDanger) {
          let displayName = input;
          let scientificName: string | null = null;
          try {
            const candidate = await resolveHerb(input);
            if (candidate) {
              displayName =
                locale === "fr" && candidate.frName
                  ? candidate.frName
                  : candidate.name;
              scientificName = candidate.scientific_name;
            }
          } catch {
            // Toxic quarantine must still return even if non-critical enrichment fails.
          }
          return {
            input,
            quarantined: {
              slug: directDanger.slug,
              name: displayName,
              scientificName,
              entry: directDanger.entry,
            },
            candidate: null,
          };
        }

        const candidate = await resolveHerb(input);
        if (!candidate) {
          return {
            input,
            quarantined: null as {
              slug: string;
              name: string;
              scientificName: string | null;
              entry: DangerousHerb;
            } | null,
            candidate: null,
          };
        }

        const resolvedDanger = getDangerousHerb(candidate.slug);
        if (resolvedDanger) {
          const displayName =
            locale === "fr" && candidate.frName
              ? candidate.frName
              : candidate.name;
          return {
            input,
            quarantined: {
              slug: candidate.slug,
              name: displayName,
              scientificName: candidate.scientific_name,
              entry: resolvedDanger,
            },
            candidate: null,
          };
        }

        return {
          input,
          quarantined: null,
          candidate,
        };
      })
    );

    const safeSlugs = Array.from(
      new Set(
        resolvedHerbs
          .map((item) => item.candidate?.slug)
          .filter((s): s is string => Boolean(s))
      )
    );

    let pairsBySlug: Map<string, InteractionPair[]>;
    if (safeSlugs.length === 0) {
      pairsBySlug = new Map();
    } else if (
      "getHerbsPairsBatch" in interactionPairs &&
      typeof interactionPairs.getHerbsPairsBatch === "function"
    ) {
      pairsBySlug = await interactionPairs.getHerbsPairsBatch(
        safeSlugs,
        locale
      );
    } else {
      const entries = await Promise.all(
        safeSlugs.map(
          async (slug) =>
            [slug, await interactionPairs.getHerbPairs(slug, locale)] as const
        )
      );
      pairsBySlug = new Map(entries);
    }

    const resolvedList = resolvedHerbs.map((item) => {
      if (!item.candidate) {
        return {
          ...item,
          pairs: [] as InteractionPair[],
          retractedPairs: [] as InteractionPair[],
        };
      }
      const allPairs = pairsBySlug.get(item.candidate.slug) ?? [];
      const pairs = allPairs.filter(
        (p) => p.publicationStatus !== "retracted_hold"
      );
      const retractedPairs = allPairs.filter(
        (p) => p.publicationStatus === "retracted_hold"
      );
      return {
        ...item,
        pairs,
        retractedPairs,
      };
    });

    const herbSummaries: StackHerbSummary[] = [];
    const unresolvedHerbs: string[] = [];
    const quarantinedHerbs: StackQuarantinedHerbItem[] = [];
    const seenQuarantinedSlugs = new Set<string>();
    const matches: StackMatchItem[] = [];
    const conflicts: StackConflictItem[] = [];
    const withheld: StackWithheldItem[] = [];
    const unrecorded: StackUnrecordedItem[] = [];

    for (const item of resolvedList) {
      if (item.quarantined) {
        const q = item.quarantined;
        herbSummaries.push({
          input: item.input,
          found: true,
          slug: q.slug,
          name: q.name,
          scientificName: q.scientificName,
          pairCount: 0,
          isDangerous: true,
        });
        if (!seenQuarantinedSlugs.has(q.slug)) {
          seenQuarantinedSlugs.add(q.slug);
          quarantinedHerbs.push({
            herbInput: item.input,
            herbSlug: q.slug,
            herbName: q.name,
            reason: locale === "fr" ? q.entry.reasonFr : q.entry.reason,
            parts: getDangerousHerbParts(q.entry, locale),
            emergencyContacts: {
              usPoisonControl: "1-800-222-1222",
              canadaPoisonControl: "1-844-764-7669",
              emergency: "911",
            },
          });
        }
        continue;
      }

      if (!item.candidate) {
        unresolvedHerbs.push(item.input);
        herbSummaries.push({
          input: item.input,
          found: false,
          slug: null,
          name: null,
          scientificName: null,
          pairCount: 0,
        });
        for (const drugInput of drugs) {
          unrecorded.push({
            herbInput: item.input,
            herbSlug: null,
            herbName: item.input,
            drugInput,
          });
        }
        continue;
      }

      const displayName =
        locale === "fr" && item.candidate.frName
          ? item.candidate.frName
          : item.candidate.name;

      herbSummaries.push({
        input: item.input,
        found: true,
        slug: item.candidate.slug,
        name: displayName,
        scientificName: item.candidate.scientific_name,
        pairCount: item.pairs.length,
      });

      for (const drugInput of drugs) {
        const match = matchInteractionPairDetailed(drugInput, item.pairs);
        if (match.kind === "collision") {
          logger.warn("interactions_check_stack_collision", {
            herbSlug: item.candidate.slug,
            drugSlug: match.drugSlug,
            count: match.pairs.length,
          });
          conflicts.push({
            herbInput: item.input,
            herbSlug: item.candidate.slug,
            herbName: displayName,
            drugInput,
            drugSlug: match.drugSlug,
            pairUrl: `/interactions/${item.candidate.slug}/${match.drugSlug}`,
            records: match.pairs.map((pair) => ({
              herbInput: item.input,
              herbSlug: item.candidate.slug,
              herbName: displayName,
              drugInput,
              drugName: pair.drugName,
              drugSlug: pair.drugSlug,
              severity: pair.severity,
              description: pair.description,
              mechanism: pair.mechanism,
              evidenceLevel: pair.evidenceLevel,
              source: pair.source,
              sourceUrl: pair.sourceUrl,
              pairUrl: pairPath(item.candidate.slug, pair.drugName),
              publicationStatus: pair.publicationStatus ?? "legacy_unreviewed",
            })),
          });
        } else if (match.kind === "match") {
          const pair = match.pair;
          matches.push({
            herbInput: item.input,
            herbSlug: item.candidate.slug,
            herbName: displayName,
            drugInput,
            drugName: pair.drugName,
            drugSlug: pair.drugSlug,
            severity: pair.severity,
            description: pair.description,
            mechanism: pair.mechanism,
            evidenceLevel: pair.evidenceLevel,
            source: pair.source,
            sourceUrl: pair.sourceUrl,
            pairUrl: pairPath(item.candidate.slug, pair.drugName),
            publicationStatus: pair.publicationStatus ?? "legacy_unreviewed",
          });
        } else {
          const retractedMatch = matchInteractionPairDetailed(
            drugInput,
            item.retractedPairs
          );
          if (retractedMatch.kind !== "none") {
            withheld.push({
              herbInput: item.input,
              herbSlug: item.candidate.slug,
              herbName: displayName,
              drugInput,
              status: "withheld",
              reason: "retracted_hold",
            });
          } else {
            unrecorded.push({
              herbInput: item.input,
              herbSlug: item.candidate.slug,
              herbName: displayName,
              drugInput,
            });
          }
        }
      }
    }

    const sortedMatches = sortStackMatches(matches);
    const stackAlerts = computeStackAlerts(sortedMatches, locale);

    return NextResponse.json(
      {
        checkedAt: new Date().toISOString(),
        locale,
        herbs: herbSummaries,
        drugs,
        summary: {
          totalCombinations: herbs.length * drugs.length,
          matchedCount: sortedMatches.length,
          unrecordedCount: unrecorded.length,
          withheldCount: withheld.length,
          quarantinedCount: quarantinedHerbs.length,
          conflictCount: conflicts.length,
          hasConflicts: conflicts.length > 0,
          highestSeverity: highestSeverityOf(sortedMatches),
          unresolvedHerbs,
        },
        matches: sortedMatches,
        conflicts,
        quarantinedHerbs,
        withheld,
        unrecorded,
        stackAlerts,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    logger.error("interactions_check_stack_error");
    return NextResponse.json(
      {
        error:
          locale === "fr"
            ? "Impossible de vérifier les interactions pour le moment."
            : "Unable to check stack right now.",
        unavailable: true,
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
