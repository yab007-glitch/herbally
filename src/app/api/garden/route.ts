import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/utils/logger";
import { rateLimit, rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { z } from "zod";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { getGuestId, readGuestId } from "@/lib/actions/guest-id";
import { readJsonBodyWithLimit } from "@/lib/http/read-json-body";
import { assertSameOrigin } from "@/lib/http/same-origin";

const SAFE_SLUG_RE = /^[a-z0-9-]+$/;

const herbSchema = z.object({
  slug: z.string().min(1).max(200).regex(SAFE_SLUG_RE),
  name: z.string().min(1).max(200),
  scientific_name: z.string().min(1).max(200),
  image_url: z
    .string()
    .url()
    .max(500)
    .refine((u) => u.startsWith("https://"), "HTTPS URL required")
    .nullable()
    .optional(),
  note: z.string().max(500).optional(),
});

const bodySchema = z.object({
  herbs: z.array(herbSchema).max(100),
  // `guestId` from the body is intentionally IGNORED — the guest identity is
  // derived from the HttpOnly server cookie so a client cannot read another
  // guest's garden by sending a different id (SEC-9).
});

const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };

function jsonNoStore(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: { ...NO_STORE_HEADERS, ...(init?.headers ?? {}) },
  });
}

async function rateLimited(request: NextRequest) {
  const { success } = await rateLimitLocal(
    rateLimitKey("garden", getClientIP(request)),
    30,
    60_000
  );
  if (!success) {
    return jsonNoStore(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  return null;
}

/**
 * POST /api/garden — sync local garden to the server.
 *
 * Authenticated users go through the Supabase server client (anon key + the
 * user's JWT cookie) so RLS enforces `auth.uid() = user_id`. Guests (no
 * session) are identified by the HttpOnly `herbally-guest-id` cookie minted and
 * read server-side — never by a client-supplied value. Guest writes still use
 * the service role (no auth identity for RLS), but scoped to that trusted id.
 */
export async function POST(request: NextRequest) {
  const originBlocked = assertSameOrigin(request);
  if (originBlocked) return originBlocked;

  const limited = await rateLimited(request);
  if (limited) return limited;

  const bodyResult = await readJsonBodyWithLimit(request, 100 * 1024);
  if (!bodyResult.ok) {
    return jsonNoStore(
      {
        error:
          bodyResult.reason === "too_large"
            ? "Request body too large"
            : "Invalid request body",
      },
      { status: bodyResult.reason === "too_large" ? 413 : 400 }
    );
  }

  try {
    const parsed = bodySchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonNoStore({ error: "Invalid request body" }, { status: 400 });
    }
    // Deduplicate by slug (last entry wins) and reject quarantined toxic botanicals.
    const uniqueBySlug = new Map<string, (typeof parsed.data.herbs)[number]>();
    for (const h of parsed.data.herbs) {
      if (isDangerousHerb(h.slug)) {
        return jsonNoStore(
          {
            error: "Quarantined toxic botanicals cannot be saved to My Garden",
          },
          { status: 400 }
        );
      }
      uniqueBySlug.set(h.slug, h);
    }
    const herbs = Array.from(uniqueBySlug.values());

    if (herbs.length === 0) {
      return jsonNoStore({ saved: 0, savedSlugs: [], errors: [] });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      // Authenticated: single batched RLS-scoped upsert.
      const rows = herbs.map((herb) => ({
        user_id: user.id,
        herb_slug: herb.slug,
        herb_name: herb.name,
        scientific_name: herb.scientific_name,
        image_url: herb.image_url ?? null,
        note: herb.note ?? null,
      }));
      const { error } = await supabase.from("garden_herbs").upsert(rows, {
        onConflict: "user_id,herb_slug",
        ignoreDuplicates: false,
      });
      if (error) {
        logger.error("garden_sync_user_error", { error: error.message });
        return jsonNoStore(
          {
            saved: 0,
            savedSlugs: [],
            errors: herbs.map((h) => h.slug),
            error: "Failed to sync garden",
          },
          { status: 500 }
        );
      }
      return jsonNoStore({
        saved: herbs.length,
        savedSlugs: herbs.map((h) => h.slug),
        errors: [],
      });
    }

    // Guest writes use service-role scoped to the HttpOnly cookie; cap tighter per IP.
    const guestLimit = await rateLimit(
      rateLimitKey("garden-guest-post", getClientIP(request)),
      10,
      60_000
    );
    if (!guestLimit.success) {
      return jsonNoStore(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const guestId = await getGuestId();
    const adminClient = createAdminClient();
    const rows = herbs.map((herb) => ({
      guest_id: guestId,
      herb_slug: herb.slug,
      herb_name: herb.name,
      scientific_name: herb.scientific_name,
      image_url: herb.image_url ?? null,
      note: herb.note ?? null,
    }));
    const { error } = await adminClient.from("garden_herbs").upsert(rows, {
      onConflict: "guest_id,herb_slug",
      ignoreDuplicates: false,
    });
    if (error) {
      logger.error("garden_sync_guest_error", { error: error.message });
      return jsonNoStore(
        {
          saved: 0,
          savedSlugs: [],
          errors: herbs.map((h) => h.slug),
          error: "Failed to sync garden",
        },
        { status: 500 }
      );
    }

    return jsonNoStore({
      saved: herbs.length,
      savedSlugs: herbs.map((h) => h.slug),
      errors: [],
    });
  } catch (err) {
    logger.error("garden_sync_error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return jsonNoStore({ error: "Failed to sync garden" }, { status: 500 });
  }
}

/**
 * Row shape stored in the `garden_herbs` table (snake_case DB columns).
 */
interface GardenHerbRow {
  id?: string | number | null;
  herb_slug: string;
  herb_name: string;
  scientific_name?: string | null;
  image_url?: string | null;
  note?: string | null;
  created_at?: string | null;
}

/**
 * Normalize a DB row to the client `GardenHerb` shape (camelCase `slug` /
 * `name` / `savedAt`). The client renders nothing for rows without `slug`,
 * so the API must never leak raw snake_case rows — a previous version
 * returned them verbatim, which made /garden count saved herbs in its stats
 * while rendering an empty collection grid.
 */
function toGardenHerb(row: GardenHerbRow) {
  return {
    id: String(row.id ?? row.herb_slug),
    slug: row.herb_slug,
    name: row.herb_name,
    scientific_name: row.scientific_name ?? "",
    image_url: row.image_url ?? null,
    savedAt: row.created_at ?? new Date().toISOString(),
    note: row.note ?? undefined,
  };
}
export async function GET(request: NextRequest) {
  const limited = await rateLimited(request);
  if (limited) return limited;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data, error } = await supabase
        .from("garden_herbs")
        .select(
          "id,herb_slug,herb_name,scientific_name,image_url,note,created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return jsonNoStore({
        herbs: ((data ?? []) as GardenHerbRow[]).map(toGardenHerb),
      });
    }

    // Guest: read existing cookie only — never mint a 1-year cookie on an anonymous GET.
    const guestId = await readGuestId();
    if (!guestId) {
      return jsonNoStore({ herbs: [] });
    }
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from("garden_herbs")
      .select(
        "id,herb_slug,herb_name,scientific_name,image_url,note,created_at"
      )
      .eq("guest_id", guestId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return jsonNoStore({
      herbs: ((data ?? []) as GardenHerbRow[]).map(toGardenHerb),
    });
  } catch (err) {
    logger.error("garden_fetch_error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return jsonNoStore({ error: "Failed to fetch garden" }, { status: 500 });
  }
}

/**
 * DELETE /api/garden — remove a herb from server garden. Query: ?slug=ginger
 */
export async function DELETE(request: NextRequest) {
  const originBlocked = assertSameOrigin(request);
  if (originBlocked) return originBlocked;

  const limited = await rateLimited(request);
  if (limited) return limited;

  try {
    const url = new URL(request.url);
    const slugSchema = z.string().min(1).max(200).regex(SAFE_SLUG_RE);
    const slugRaw = url.searchParams.get("slug");
    const parsedSlug = slugSchema.safeParse(slugRaw);
    if (!parsedSlug.success) {
      return jsonNoStore({ error: "slug is required" }, { status: 400 });
    }
    const slug = parsedSlug.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase
        .from("garden_herbs")
        .delete()
        .eq("user_id", user.id)
        .eq("herb_slug", slug);
      if (error) {
        logger.error("garden_delete_user_error", {
          slug,
          error: error.message,
        });
        return jsonNoStore({ error: "Failed to remove herb" }, { status: 500 });
      }
      return jsonNoStore({ removed: true, slug });
    }

    const guestId = await readGuestId();
    if (!guestId) {
      return jsonNoStore({ removed: false, slug });
    }
    const adminClient = createAdminClient();
    const { error } = await adminClient
      .from("garden_herbs")
      .delete()
      .eq("guest_id", guestId)
      .eq("herb_slug", slug);
    if (error) {
      logger.error("garden_delete_guest_error", { slug, error: error.message });
      return jsonNoStore({ error: "Failed to remove herb" }, { status: 500 });
    }
    return jsonNoStore({ removed: true, slug });
  } catch (err) {
    logger.error("garden_delete_error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return jsonNoStore({ error: "Failed to remove herb" }, { status: 500 });
  }
}
