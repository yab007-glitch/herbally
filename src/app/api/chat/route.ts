import { logger } from "@/lib/utils/logger";
import { createHash } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSystemPrompt } from "@/lib/ai/system-prompt";
import { z } from "zod";
import { fetchVerifiedContext } from "@/lib/ai/context-fetcher";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  detectEmergencyIngestion,
  detectPediatricDosingRequest,
  evaluateAssistantContent,
  getSafetyRefusal,
} from "@/lib/chat/safety-guard";
import {
  detectRedFlagSymptom,
  formatRedFlagChatRefusal,
} from "@/lib/safety/red-flag-symptoms";
import { matchDangerousHerbInput } from "@/lib/data/dangerous-herbs";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { withTimeout } from "@/lib/utils/with-timeout";
import { readJsonBodyWithLimit } from "@/lib/http/read-json-body";
import { assertSameOrigin } from "@/lib/http/same-origin";
import {
  isOllamaCloudConfigured,
  getOllamaCloudModel,
  streamChatCompletion,
} from "@/lib/ai/ollama-cloud-client";
import {
  buildVerifiedSourcesFooter,
  collectAllowedDois,
  collectAllowedPmids,
  sanitizeUnverifiedPmids,
} from "@/lib/ai/ground-citations";
import { pairPath } from "@/lib/interactions/pair-url";
import type { VerifiedContext } from "@/lib/ai/context/types";

const MAX_BODY_SIZE = 50 * 1024;

// Bound the serverless invocation. Answers are buffered for the safety guard
// before delivery and realistically complete in <15s on Ollama Cloud; 60s
// leaves generous headroom under the platform cap.
export const maxDuration = 60;

/**
 * Run the server-side safety guard over a completed response and return the
 * text that should be delivered/cached, plus the verdict. Blocked responses are
 * replaced with the localized refusal; warned responses get the localized
 * warning appended; clean responses pass through unchanged. This guarantees
 * nothing unsafe is served from the shared cache, even if the model emitted a
 * bad line during streaming.
 *
 * Fail closed: if the guard itself throws (a malformed verdict, an unexpected
 * regex failure), the model text is discarded and the refusal is returned.
 * Delivering unguarded medical text on a guard error is never acceptable.
 */
function applyGuard(
  response: string,
  locale: "en" | "fr"
): { text: string; verdict: "ok" | "warn" | "block"; failed: boolean } {
  try {
    const verdict = evaluateAssistantContent(response, locale);
    if (verdict.verdict === "block") {
      return {
        text: verdict.appended ?? getSafetyRefusal(locale),
        verdict: "block",
        failed: false,
      };
    }
    if (verdict.verdict === "warn") {
      const suffix = verdict.appended ?? "";
      const alreadyHasNotice =
        suffix.trim().length > 0 && response.includes(suffix.trim());
      return {
        text: alreadyHasNotice ? response : response + suffix,
        verdict: "warn",
        failed: false,
      };
    }
    return { text: response, verdict: "ok", failed: false };
  } catch (err) {
    logger.error("api_chat_guard_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return { text: getSafetyRefusal(locale), verdict: "block", failed: true };
  }
}

function guardResponse(response: string, locale: "en" | "fr"): string {
  return applyGuard(response, locale).text;
}

/**
 * Service-role client for the shared response cache, or null when the service
 * key is not configured (e.g. CI/local).
 *
 * The cache is server-only: ai_response_cache has no public RLS policy and its
 * anon/authenticated privileges are revoked, so every read and write must use
 * the service role. An unavailable client is a cache MISS — it must never fail
 * the chat request, which can always regenerate the answer from the model.
 */
function getCacheClient() {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

/**
 * Persist an AI response to the shared cache. Writes go through the
 * service-role client because ai_response_cache has no public write policy
 * (prevents cache poisoning via the public anon key). Returns a promise the
 * stream awaits before closing (M-13) so the serverless invocation isn't
 * frozen/killed before the fire-and-forget DB insert resolves.
 *
 * The response is run through the server-side safety guard BEFORE caching so
 * that blocked content is replaced with a refusal and warned content gets the
 * disclaimer appended — unsafe output must never be served from cache. The
 * live response is guarded separately and sent to the client; passing the RAW
 * `fullContent` here (not the pre-guarded text) means the guard runs exactly
 * once — never double-appending the warn disclaimer.
 */
async function persistToCache(
  promptHash: string,
  response: string,
  locale: "en" | "fr"
): Promise<void> {
  // Don't cache empty or suspiciously short/garbage responses (a past
  // upstream incident emitted classifier fragments like "User Safety: safe").
  if (!response.trim() || response.trim().length < 40) return;
  const guarded = guardResponse(response, locale);
  const supabase = getCacheClient();
  // Service key not configured (e.g. CI) -> skip caching.
  if (!supabase) return;
  try {
    const { error } = await supabase.from("ai_response_cache").insert({
      prompt_hash: promptHash,
      response: guarded,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    if (error) logger.error("api_chat_cache_failed", { error: error.message });
  } catch {
    // Cache writes are best-effort; the answer was already delivered.
  }
}

// Fallback chain: fast, reasoning-clean Ollama Cloud models. The primary
// model comes from OLLAMA_CLOUD_MODEL (default deepseek-v4.1-flash). These
// fallbacks are tried in order when the primary fails with a retryable
// status. glm-5.3-flash is deliberately NOT in the chain — on this endpoint
// it leaks raw reasoning text into the response content.
const FALLBACK_MODELS = ["gemma4:31b", "glm-5.2"];

// ── Stream completeness ────────────────────────────────────────────────
// The upstream is an OpenAI-compatible SSE stream. Some endings are genuine
// completions; everything else is a truncation that must never be shown or
// cached as a finished medical answer.

/** Per-chunk idle allowance. A long but active answer is never cut off. */
const DEFAULT_STREAM_IDLE_TIMEOUT_MS = 30_000;

/** Override for tests/ops: CHAT_STREAM_IDLE_TIMEOUT_MS. */
function getStreamIdleTimeoutMs(): number {
  const raw = Number(process.env.CHAT_STREAM_IDLE_TIMEOUT_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_STREAM_IDLE_TIMEOUT_MS;
}

const CLINICAL_QUERY_RE =
  /\b(herb|herbs|herbal|botanical|supplement|tea|tincture|extract|capsule|dosage|dose|doses|posologie|plante|plantes|tisane|extrait|interact|interaction|interactions|safe|safety|danger|dangerous|toxic|toxicity|pregnan|grossesse|breastfeed|nursing|allait|side\s+effect|effets?\s+secondaire|warfarin|blood\s+thinner|anticoagulant|med|medication|medicine|drug|médicament|take|taking|combine|combining|prendre|associer|sécuritaire)\b/i;

function isClinicalHerbOrMedQuery(
  message: string,
  herbContext?: string | null,
  medications?: string[],
  priorHistory?: string[],
  verifiedContext?: VerifiedContext | null
): boolean {
  if (medications && medications.length > 0) return true;
  if (verifiedContext && verifiedContext.medicationsMentioned.length > 0) {
    return true;
  }
  if (herbContext && herbContext.trim().length > 0) return true;
  const combined = [...(priorHistory ?? []).slice(-3), message].join(" ");
  return CLINICAL_QUERY_RE.test(combined);
}

function getFailClosedClinicalFallback(
  reason: "db_unavailable" | "ungrounded_clinical_query",
  locale: "en" | "fr"
): string {
  if (reason === "db_unavailable") {
    return locale === "fr"
      ? "⚠️ Le service de référence de la base de données HerbAlly est momentanément indisponible. Pour votre sécurité, l'Herboriste Virtuel ne génère pas de recommandation clinique sans vérification en base. Consultez le [vérificateur d'interactions](/fr/herb-drug-interactions) ou parlez à un pharmacien ou médecin avant toute prise ou association."
      : "⚠️ HerbAlly's reference database is temporarily unavailable, so the Virtual Herbalist will not generate an ungrounded clinical answer. Please check the [Interaction Checker](/herb-drug-interactions) or confirm directly with a licensed pharmacist or physician before taking or combining herbs and medications.";
  }
  return locale === "fr"
    ? "⚠️ Aucune fiche vérifiée correspondante (plante ou interaction) n'a été trouvée dans la base de données HerbAlly pour cette question clinique. L'absence d'enregistrement ne prouve jamais l'innocuité — vérifiez les noms exacts dans le [vérificateur d'interactions](/fr/herb-drug-interactions) ou consultez votre pharmacien ou médecin."
    : "⚠️ No matching verified herb or drug-interaction record was found in the HerbAlly database for this clinical query. Absence of a record never proves safety — check the exact botanical or drug in our [Interaction Checker](/herb-drug-interactions) or consult your pharmacist or physician before combining.";
}

function ensureHighSeverityInteractionsMentioned(
  text: string,
  verifiedContext: VerifiedContext | null | undefined,
  locale: "en" | "fr"
): string {
  if (!verifiedContext || verifiedContext.interactions.length === 0) {
    return text;
  }
  const highRisk = verifiedContext.interactions.filter((ix) => {
    const s = ix.severity.toLowerCase();
    return s === "contraindicated" || s === "severe";
  });
  if (highRisk.length === 0) return text;

  const lower = text.toLowerCase();
  const missingWarnings: string[] = [];
  const prefix = locale === "fr" ? "/fr" : "";

  for (const ix of highRisk) {
    const genericToken = ix.drug_name
      .split("(")[0]
      .trim()
      .toLowerCase()
      .split(/\s+/)[0];
    const severityMentioned =
      ix.severity.toLowerCase() === "contraindicated"
        ? /contraindicat|contre-?indiqu|do\s+not\s+combine|évitez|éviter|avoid\s+combining/i.test(
            lower
          )
        : /severe|serious|grave|majeur|sévère|avoid|évit|warning|danger/i.test(
            lower
          );
    const drugMentioned =
      genericToken.length >= 3 && lower.includes(genericToken);
    if (!drugMentioned || !severityMentioned) {
      const sevLabel =
        locale === "fr"
          ? ix.severity.toLowerCase() === "contraindicated"
            ? "CONTRE-INDIQUÉ"
            : "GRAVE"
          : ix.severity.toUpperCase();
      const linkSuffix = ix.herb_slug
        ? ` ([${locale === "fr" ? "Fiche" : "Pair"}](${prefix}${pairPath(ix.herb_slug, ix.drug_name)}))`
        : "";
      missingWarnings.push(
        `- **${ix.herb_name} + ${ix.drug_name} — ${sevLabel}**: ${ix.mechanism}. ${ix.recommendation}${linkSuffix}`
      );
    }
  }

  if (missingWarnings.length === 0) return text;
  const heading =
    locale === "fr"
      ? "⚠️ Avertissement prioritaire de la base HerbAlly (interactions majeures ou contre-indiquées détectées) :"
      : "⚠️ Priority HerbAlly Database Safety Warning (severe or contraindicated interactions matched):";
  return `${text}\n\n${heading}\n${missingWarnings.join("\n")}`;
}

/**
 * finish_reason values that mean the model stopped on its own. Anything else
 * (`length`, `content_filter`, …) means the text we hold is not the whole
 * answer. Values from OpenAI-compatible and a few adjacent providers.
 */
const COMPLETE_FINISH_REASONS = new Set([
  "stop",
  "end_turn",
  "eos",
  "stop_sequence",
]);

type AnswerStatus = "complete" | "incomplete" | "blocked";

interface CollectedAnswer {
  text: string;
  complete: boolean;
  /** Machine-readable ending; logged (never the answer text itself). */
  reason: string;
}

/**
 * Appended to a truncated answer. The client renders plain text, so the label
 * has to travel with the answer: without it a fragment that stops mid-sentence
 * is indistinguishable from a finished reply.
 */
const INCOMPLETE_NOTICE: Record<"en" | "fr", string> = {
  en: "\n\n⚠️ This answer was interrupted before it finished and may be incomplete. Please ask again.",
  fr: "\n\n⚠️ Cette réponse a été interrompue avant la fin et peut être incomplète. Veuillez reposer la question.",
};

/** Shown when the upstream produced nothing usable at all. */
const EMPTY_ANSWER_ERROR: Record<"en" | "fr", string> = {
  en: "The AI response could not be completed. Please try again.",
  fr: "La réponse de l'IA n'a pas pu être terminée. Veuillez réessayer.",
};

/**
 * Read an upstream SSE answer to its end and report whether it actually
 * finished.
 *
 * Completion must come from the stream itself: `data: [DONE]` or a terminal
 * `finish_reason`. A socket that merely closes — an upstream error, a proxy
 * cut, an idle hang — leaves a partial answer, and the old code treated every
 * close as success: it labelled the fragment as a finished answer and wrote it
 * to the shared response cache for 7 days. Nothing here throws; the caller gets
 * the text collected so far plus an honest completeness verdict.
 */
async function collectAnswer(
  upstream: Response,
  idleTimeoutMs: number
): Promise<CollectedAnswer> {
  const body = upstream.body;
  if (!body || typeof body.getReader !== "function") {
    return { text: "", complete: false, reason: "no-body" };
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let finishReason: string | null = null;
  let sawSentinel = false;

  const consumeLine = (line: string) => {
    const trimmed = line.trim();
    // Blank separators, `event:` lines, and `: keep-alive` comments.
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (!payload) return;
    if (payload === "[DONE]") {
      sawSentinel = true;
      return;
    }
    try {
      const data = JSON.parse(payload) as {
        choices?: Array<{
          delta?: { content?: unknown; finish_reason?: unknown };
          message?: { content?: unknown };
          finish_reason?: unknown;
        }>;
      };
      const choice = data.choices?.[0];
      if (!choice) return;
      const content = choice.delta?.content ?? choice.message?.content;
      if (typeof content === "string" && content) text += content;
      const reason = choice.finish_reason ?? choice.delta?.finish_reason;
      if (typeof reason === "string" && reason) finishReason = reason;
    } catch {
      // Non-JSON payload (provider chatter, keep-alive text): not answer text.
    }
  };

  try {
    for (;;) {
      let timedOut = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const idle = new Promise<"idle">((resolve) => {
        timer = setTimeout(() => {
          // Flag first: cancelling resolves the pending read too, and the race
          // may then settle on `{ done: true }` — which must not be mistaken
          // for a clean end of stream.
          timedOut = true;
          void reader.cancel().catch(() => {});
          resolve("idle");
        }, idleTimeoutMs);
      });

      const result = await Promise.race([reader.read(), idle]);
      if (timer !== null) clearTimeout(timer);

      if (timedOut || result === "idle") {
        return { text, complete: false, reason: "idle-timeout" };
      }
      if (result.done) break;

      buffer += decoder.decode(result.value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) consumeLine(line);
      // Some servers keep the socket open after [DONE]; don't wait for close.
      if (sawSentinel) {
        void reader.cancel().catch(() => {});
        break;
      }
    }

    // Flush the decoder and a final line that arrived without a trailing
    // newline (e.g. `data: [DONE]` immediately followed by EOF) — the old
    // parser dropped it and saw a normal close instead of the sentinel.
    buffer += decoder.decode();
    if (buffer.trim()) consumeLine(buffer);
  } catch (err) {
    const rawMsg =
      err instanceof Error
        ? err.message ||
          (err.cause instanceof Error
            ? err.cause.message
            : typeof err.cause === "string"
              ? err.cause
              : "")
        : typeof err === "string"
          ? err
          : "";
    const errorName = err instanceof Error ? err.name : typeof err;
    logger.error("api_chat_stream_error", {
      error: rawMsg.trim() || errorName || "unknown_stream_error",
      errorName,
      charsReceived: text.length,
    });
    return { text, complete: false, reason: "upstream-error" };
  }

  if (finishReason !== null && !COMPLETE_FINISH_REASONS.has(finishReason)) {
    return {
      text,
      complete: false,
      reason:
        finishReason === "length"
          ? "truncated-max-tokens"
          : `finish-reason:${finishReason}`,
    };
  }
  if (finishReason !== null || sawSentinel) {
    return {
      text,
      complete: true,
      reason: finishReason !== null ? "finish-reason" : "done-sentinel",
    };
  }
  return { text, complete: false, reason: "no-completion-signal" };
}

export async function POST(request: NextRequest) {
  const originBlocked = assertSameOrigin(request);
  if (originBlocked) return originBlocked;

  // In-route rate limiting as a defense-in-depth fallback in case the
  // proxy-level rate limiter is bypassed. Anonymous callers are capped lower
  // (8/min, 40/day) than verified authenticated users (20/min, 150/day).
  const ip = getClientIP(request);
  let verifiedUserId: string | null = null;
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => /^sb-.*-auth-token/.test(c.name) && Boolean(c.value));
  if (hasAuthCookie && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const authClient = await createClient();
      const {
        data: { user },
      } = await authClient.auth.getUser();
      verifiedUserId = user?.id ?? null;
    } catch {
      verifiedUserId = null;
    }
  }

  const rateKeyBase = verifiedUserId ? `user:${verifiedUserId}` : ip;
  const minuteCap = verifiedUserId ? 20 : 8;
  const dayCap = verifiedUserId ? 150 : 40;

  const perMinute = await rateLimit(
    `${rateKeyBase}:chat:minute`,
    minuteCap,
    60_000
  );
  if (!perMinute.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": "60",
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }
  const perDay = await rateLimit(`${rateKeyBase}:chat:day`, dayCap, 86_400_000);
  if (!perDay.success) {
    return NextResponse.json(
      { error: "Daily message limit reached. Please come back tomorrow." },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": "3600",
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // Streaming body size guard (enforced before buffering / JSON.parse)
  const bodyResult = await readJsonBodyWithLimit(request, MAX_BODY_SIZE);
  if (!bodyResult.ok) {
    if (bodyResult.reason === "too_large") {
      return NextResponse.json(
        { error: "Request body too large" },
        { status: 413, headers: { "Cache-Control": "private, no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  const raw = bodyResult.data;

  const chatSchema = z.object({
    messages: z
      .array(
        z.object({
          // "system" is intentionally excluded — clients must not be able to
          // inject or override the system prompt. The server owns it.
          role: z.enum(["user", "assistant"]),
          content: z.string().trim().min(1).max(8000),
        })
      )
      .min(1)
      .max(50),
    herbContext: z.string().max(2000).optional(),
    medications: z.array(z.string().max(200)).max(20).optional(),
    locale: z.enum(["en", "fr"]).optional(),
  });

  const parsed = chatSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { messages, herbContext, medications, locale } = parsed.data;
  const answerLocale: "en" | "fr" = locale ?? "en";
  // The Zod schema already rejects role:"system", so messages here are
  // user/assistant only — clients cannot inject or override the system prompt.
  const msgArray = messages;

  // ── Pre-LLM deterministic safety refusals ─────────────────────────
  // Extract the latest user message and recent user turns to catch multi-turn
  // pediatric asks and acute accidental ingestion before provider/DB checks.
  const userMessages = msgArray
    .filter((m) => m.role === "user")
    .map((m) => m.content);
  const lastUserMessage = userMessages.at(-1) ?? "";
  const priorUserHistory = userMessages.slice(0, -1);

  const emergencyRefusal = detectEmergencyIngestion(
    lastUserMessage,
    answerLocale,
    priorUserHistory
  );
  if (emergencyRefusal) {
    return new NextResponse(emergencyRefusal.message, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-HerbAlly-Answer-Status": "blocked",
        "X-HerbAlly-Answer-Reason": emergencyRefusal.kind,
      },
    });
  }

  // Deterministic pre-LLM refusal for pediatric dosing asks & toxic-herb
  // dosing asks before any provider check, cache lookup, DB grounding, or LLM.
  const preLlmRefusal = detectPediatricDosingRequest(
    lastUserMessage,
    answerLocale,
    priorUserHistory
  );
  if (preLlmRefusal) {
    return new NextResponse(preLlmRefusal.message, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-HerbAlly-Answer-Status": "blocked",
        "X-HerbAlly-Answer-Reason": preLlmRefusal.kind,
      },
    });
  }

  const redFlagDetection = detectRedFlagSymptom(lastUserMessage);
  if (redFlagDetection.isRedFlag) {
    return new NextResponse(
      formatRedFlagChatRefusal(redFlagDetection, answerLocale),
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-HerbAlly-Answer-Status": "blocked",
          "X-HerbAlly-Answer-Reason": `red_flag_${redFlagDetection.category ?? "emergency"}`,
        },
      }
    );
  }

  if (!isOllamaCloudConfigured()) {
    logger.error("api_chat_key_missing");
    return NextResponse.json(
      { error: "AI service is not configured. Please contact support." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  const primaryModel = getOllamaCloudModel();

  let verifiedContext = null;
  let dbContextFailed = false;
  try {
    // Bounded: a HUNG database would otherwise leave this await unsettled
    // forever — the catch below never fires for a hang, so the route blocked
    // until Vercel's 60s cap (504) instead of failing closed safely.
    verifiedContext = await withTimeout(
      fetchVerifiedContext(
        lastUserMessage,
        herbContext,
        medications,
        locale,
        priorUserHistory
      ),
      "chat_context_fetch"
    );
    if (verifiedContext?.dbLookupFailed) {
      dbContextFailed = true;
    }
  } catch (err) {
    dbContextFailed = true;
    logger.error("api_chat_context_fetch_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  // Always check the static in-memory toxic quarantine registry even when DB
  // grounding fails or returns no herb row (e.g. "tell me about oleander").
  const localQuarantineHit =
    matchDangerousHerbInput(lastUserMessage) ??
    (herbContext ? matchDangerousHerbInput(herbContext) : null);
  const localQuarantine = localQuarantineHit
    ? {
        slug: localQuarantineHit.slug,
        reason:
          answerLocale === "fr"
            ? localQuarantineHit.entry.reasonFr
            : localQuarantineHit.entry.reason,
      }
    : null;

  const clinicalQuery = isClinicalHerbOrMedQuery(
    lastUserMessage,
    herbContext,
    medications,
    priorUserHistory,
    verifiedContext
  );
  if (dbContextFailed && !localQuarantine && clinicalQuery) {
    return new NextResponse(
      getFailClosedClinicalFallback("db_unavailable", answerLocale),
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-HerbAlly-Answer-Status": "blocked",
          "X-HerbAlly-Answer-Reason": "db_unavailable",
          "X-HerbAlly-Data-Source": "none",
        },
      }
    );
  }
  if (
    !dbContextFailed &&
    verifiedContext?.dbConfigured === true &&
    verifiedContext.source === "none" &&
    !localQuarantine &&
    clinicalQuery
  ) {
    return new NextResponse(
      getFailClosedClinicalFallback("ungrounded_clinical_query", answerLocale),
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-HerbAlly-Answer-Status": "blocked",
          "X-HerbAlly-Answer-Reason": "ungrounded_clinical_query",
          "X-HerbAlly-Data-Source": "none",
        },
      }
    );
  }

  // ── Build system prompt with verified data ────────────────────────
  const systemPrompt = getSystemPrompt(
    herbContext,
    medications,
    locale,
    verifiedContext,
    { dbUnavailable: dbContextFailed, localQuarantine }
  );

  const chatMessages = [
    { role: "system" as const, content: systemPrompt },
    ...msgArray.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  // ── AI Response Caching ──────────────────────────────────────────
  // Cache-key version. Entries written before answer completeness was verified
  // were keyed without this prefix, so they can never be served again: a
  // partial answer cached by the old code must not come back labelled as a
  // finished one. Those rows simply expire (7 days); the cache re-warms with
  // verified-complete answers only.
  // v3: French-name retrieval was fixed in context-fetcher. Answers cached
  // under v2 include "this herb is not in my database" denials produced when a
  // French herb name matched no row; they must never be served again. Old rows
  // simply expire.
  // v4: the system prompt now carries regulator records and imported
  // monographs, and herb extraction is ranked. Answers cached under v3 include
  // "no EMA monograph for Sideritis scardica" — a denial the database
  // contradicts. They must never be served again; old rows simply expire.
  // v5: pediatric containment + privacy minimization (skip shared cache when
  // personalized or multi-turn).
  const CACHE_KEY_VERSION = "herbally-chat-cache-v8-grounded-fail-closed";
  const shouldBypassCache =
    dbContextFailed ||
    msgArray.length > 1 ||
    Boolean(medications && medications.length > 0) ||
    Boolean(herbContext && herbContext.trim().length > 0);
  const promptHash = createHash("sha256")
    .update(CACHE_KEY_VERSION)
    .update(JSON.stringify(chatMessages))
    .digest("hex");
  const supabase = shouldBypassCache ? null : getCacheClient();
  if (supabase) {
    // Service-role read: the cache has no public SELECT policy. The cache is an
    // optimization, so a hung DB must neither fail the request
    // nor stall it: bound the lookup and fall through to live generation on
    // timeout, exactly as a miss would.
    const cached = await withTimeout(
      supabase
        .from("ai_response_cache")
        .select("response")
        .eq("prompt_hash", promptHash)
        .gt("expires_at", new Date().toISOString())
        .single(),
      "chat_cache_lookup"
    )
      .then((result) => result.data)
      .catch((err) => {
        logger.error("api_chat_cache_lookup_failed", {
          error: err instanceof Error ? err.message : String(err),
        });
        return null;
      });

    // Skip empty/whitespace-only cached entries (e.g. from a past failed
    // stream) — treat them as a miss and regenerate live.
    if (
      cached &&
      typeof cached.response === "string" &&
      cached.response.trim()
    ) {
      const guardedHit = applyGuard(cached.response, answerLocale);
      return new NextResponse(guardedHit.text, {
        status: 200,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "Cache-Control": "private, no-store",
          "X-HerbAlly-Answer-Status":
            guardedHit.verdict === "block" ? "blocked" : "complete",
          "X-HerbAlly-Answer-Reason": "cache",
        },
      });
    }
  }
  // ── Call Ollama Cloud with fallback chain ────────────────────────────
  const modelsToTry = [
    primaryModel,
    ...FALLBACK_MODELS.filter((m) => m !== primaryModel),
  ];
  let response: Response | null = null;
  let lastError: { status: number; text: string } | null = null;
  // The model that actually produced the streamed response. We only cache
  // primary-model responses — fallback (free) models can emit low-quality
  // output that we don't want to serve from cache for 7 days.
  let servedModel: string | null = null;

  for (const model of modelsToTry) {
    try {
      response = await streamChatCompletion({
        model,
        messages: chatMessages,
        // The browser closing the tab (or the client's own Stop button)
        // aborts the request. Cancel the upstream generation too, instead of
        // letting it run to completion for an answer nobody will read.
        signal: request.signal,
      });
    } catch (fetchError) {
      if (request.signal.aborted) break;
      logger.error("api_chat_fetch_failed", {
        model,
        error:
          fetchError instanceof Error ? fetchError.message : String(fetchError),
      });
      continue;
    }

    if (response && response.ok) {
      servedModel = model;
      if (model !== primaryModel) {
        logger.warn("api_chat_primary_model_failed", {
          primaryModel,
          fallbackModel: model,
        });
      }
      break;
    }

    if (!response) continue;

    const status = response.status;
    const errorText = await response.text().catch(() => "Unknown error");
    lastError = { status, text: errorText };
    logger.error("api_chat_upstream_error", {
      model,
      status,
      error: errorText.substring(0, 200),
    });
    // 401/429 = API-key level problems (bad key, or account rate-limited).
    // Falling back to another model with the same key won't help -> stop.
    if (status === 401 || status === 429) break;
    // 402 (no credits for this paid model), 403 (access denied), 404/422
    // (model not found / bad request), and any 5xx -> try the next model.
    if (status === 402 || status === 403 || status === 404 || status === 422)
      continue;
    if (status >= 500) continue;
    // Any other 4xx is unexpected -> stop.
    break;
  }

  // The client disconnected during the fallback chain. There is nobody to
  // answer and nothing to report as a server failure.
  if (request.signal.aborted) {
    return new Response(null, {
      status: 499,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  if (!response || !response.ok) {
    let userMessage = "AI service is temporarily unavailable.";
    const status = lastError?.status ?? 500;
    if (status === 401) {
      // Don't leak the upstream env-var name to the client.
      userMessage = "AI service is not configured. Please contact support.";
    } else if (status === 402) {
      userMessage =
        "AI service is temporarily unavailable. Please try again later.";
    } else if (status === 429) {
      userMessage = "AI service is busy. Please try again in a moment.";
    } else if (status >= 500) {
      userMessage =
        "AI service is temporarily overloaded. Please try again in a moment.";
    }
    return NextResponse.json(
      { error: userMessage },
      {
        status: status === 429 ? 429 : 500,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }

  // ── Collect, verify completeness, then deliver ─────────────────────
  // C3 + H2 (audit 2026-06-22 v2): the answer is BUFFERED server-side and run
  // through the safety guard before a single byte reaches the client, so a
  // dangerous line can never stream to the screen.
  //
  // Buffering also makes this route the only party that can tell whether the
  // upstream actually finished. Previously every ending — error, idle hang,
  // socket close — took the same path: the fragment was guarded, delivered as
  // if it were the whole answer, and (for the primary model) cached for 7
  // days, so a truncated medical answer could be served again as finished.
  // Now completion must be proven by an end-of-stream signal (see
  // collectAnswer); anything else is labelled incomplete in-band, keeps its
  // partial text for context, and is NEVER written to the shared cache. The
  // guard still runs for EVERY model in the fallback chain. Cache stores
  // primary-model output only, and only when proven complete.
  const collected = await collectAnswer(response, getStreamIdleTimeoutMs());

  // Abort while the answer was being read cancels the upstream body (the
  // fetch signal above is shared), so `collected` is an incomplete fragment
  // meant for a client that is no longer listening. Do not guard, log or
  // cache it.
  if (request.signal.aborted) {
    return new Response(null, {
      status: 499,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  if (!collected.text.trim()) {
    // Fail closed: an empty upstream answer is a failure, not a blank "success"
    // the client would render as a finished reply.
    logger.error("api_chat_empty_answer", {
      reason: collected.reason,
      model: servedModel,
    });
    return NextResponse.json(
      { error: EMPTY_ANSWER_ERROR[answerLocale] },
      { status: 502, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  if (!collected.complete) {
    // Ops signal: the user gets a labelled partial answer, not an error page,
    // so this warning is the only place a truncated answer is visible to
    // monitoring. Reason is machine-readable; answer text is never logged.
    logger.warn("api_chat_incomplete_answer", {
      reason: collected.reason,
      model: servedModel,
    });
  }

  const allowedPmids = collectAllowedPmids(verifiedContext);
  const allowedDois = collectAllowedDois(verifiedContext);
  const sanitizedText = sanitizeUnverifiedPmids(
    collected.text,
    allowedPmids,
    answerLocale,
    allowedDois
  );
  const guarded = applyGuard(sanitizedText, answerLocale);
  const answerStatus: AnswerStatus =
    guarded.verdict === "block"
      ? "blocked"
      : collected.complete
        ? "complete"
        : "incomplete";

  const enforcedText =
    answerStatus !== "blocked"
      ? ensureHighSeverityInteractionsMentioned(
          guarded.text,
          verifiedContext,
          answerLocale
        )
      : guarded.text;
  const cachedBase =
    answerStatus !== "blocked"
      ? ensureHighSeverityInteractionsMentioned(
          sanitizedText,
          verifiedContext,
          answerLocale
        )
      : sanitizedText;

  const sourcesFooter =
    answerStatus !== "blocked" && verifiedContext?.source === "database"
      ? buildVerifiedSourcesFooter(verifiedContext, answerLocale)
      : "";
  // A truncated answer carries its own label in-band: the client renders plain
  // text, and a fragment that stops mid-sentence otherwise reads as finished.
  const deliveredBase =
    answerStatus === "incomplete"
      ? enforcedText + INCOMPLETE_NOTICE[answerLocale]
      : enforcedText;
  const delivered = sourcesFooter
    ? `${deliveredBase}${sourcesFooter}`
    : deliveredBase;
  const rawForCache =
    guarded.verdict !== "block" && sourcesFooter
      ? `${cachedBase}${sourcesFooter}`
      : cachedBase;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      try {
        controller.enqueue(encoder.encode(delivered));
      } catch {
        // Client already disconnected; the cache write below is still valid.
      }
      // M-13: keep the invocation alive until the cache insert settles, so a
      // serverless freeze can't drop it. The guarded text is already enqueued,
      // so the client receives it immediately; only the close waits. Bounding
      // the write keeps a hung DB from holding the finished stream open.
      void (async () => {
        // Cache only answers proven complete and produced with a working
        // guard. A guard failure is never cached: storing its refusal for 7
        // days would outlive a transient fault. A genuine block keeps the
        // prior behaviour (the refusal, not the model text, is cached).
        if (
          !shouldBypassCache &&
          collected.complete &&
          servedModel === primaryModel &&
          !guarded.failed
        ) {
          await withTimeout(
            persistToCache(promptHash, rawForCache, answerLocale),
            "chat_cache_persist"
          ).catch((err) => {
            logger.error("api_chat_cache_persist_timeout", {
              error: err instanceof Error ? err.message : String(err),
            });
          });
        }
        try {
          controller.close();
        } catch {
          // Already closed — safe to ignore.
        }
      })();
    },
  });

  const dataSource = verifiedContext?.source ?? "none";
  const herbsFound = verifiedContext?.herbs.length ?? 0;
  const interactionsFound = verifiedContext?.interactions.length ?? 0;

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
      // Truthful because the answer was collected before the response was
      // constructed: "complete" means the upstream proved it finished.
      "X-HerbAlly-Answer-Status": answerStatus,
      "X-HerbAlly-Answer-Reason": collected.reason,
      "X-HerbAlly-Data-Source": dataSource,
      "X-HerbAlly-Herbs-Found": String(herbsFound),
      "X-HerbAlly-Interactions-Found": String(interactionsFound),
    },
  });
}
