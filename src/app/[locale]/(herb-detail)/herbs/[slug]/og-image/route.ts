import type { NextRequest } from "next/server";
import HerbOpengraphImage from "../opengraph-image";

/**
 * Stable unhashed endpoint for per-herb social preview cards.
 *
 * Next.js 16 appends a route-group hash suffix to file-convention
 * `opengraph-image.tsx` inside `(herb-detail)` (e.g. `opengraph-image-yam10i`),
 * causing explicit `/herbs/[slug]/opengraph-image` metadata URLs to 404.
 * This Route Handler serves the exact same PNG generator at a deterministic,
 * unhashed `/herbs/[slug]/og-image` (and `/fr/herbs/[slug]/og-image`) URL.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ locale: string; slug: string }> }
) {
  return HerbOpengraphImage({ params: context.params });
}
