import { NextResponse, type NextRequest } from "next/server";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";
import { rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { logger } from "@/lib/utils/logger";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const { success } = await rateLimitLocal(
    rateLimitKey("herbs-random", getClientIP(request)),
    20,
    60_000
  );
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": "60", ...NO_STORE } }
    );
  }

  try {
    const supabase = getAnonClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Service temporarily unavailable" },
        { status: 503, headers: NO_STORE }
      );
    }

    const blockedSlugsList = `(${Array.from(DANGEROUS_HERB_SLUGS)
      .map((s) => `"${s}"`)
      .join(",")})`;

    // Get count first (published only, excluding toxic quarantine)
    const { count, error: countError } = await supabase
      .from("herbs")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true)
      .not("slug", "in", blockedSlugsList);

    if (countError) {
      logger.error("herbs_random_count_failed", { error: countError.message });
      return NextResponse.json(
        { error: "Service temporarily unavailable" },
        { status: 503, headers: NO_STORE }
      );
    }

    if (!count || count === 0) {
      return NextResponse.json(
        { error: "No herbs found" },
        { status: 404, headers: NO_STORE }
      );
    }

    // Get a random offset
    const randomOffset = Math.floor(Math.random() * count);

    // Fetch one herb at that offset (published only, excluding toxic quarantine)
    const { data, error } = await supabase
      .from("herbs")
      .select("slug")
      .eq("is_published", true)
      .not("slug", "in", blockedSlugsList)
      .order("id", { ascending: true })
      .range(randomOffset, randomOffset)
      .limit(1)
      .single();

    if (error || !data) {
      if (error) {
        logger.error("herbs_random_fetch_failed", { error: error.message });
      }
      return NextResponse.json(
        { error: "Failed to get random herb" },
        { status: 503, headers: NO_STORE }
      );
    }

    return NextResponse.json({ slug: data.slug }, { headers: NO_STORE });
  } catch (error) {
    logger.error("herbs_random_exception", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Service temporarily unavailable" },
      { status: 503, headers: NO_STORE }
    );
  }
}
