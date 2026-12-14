/**
 * Content-Security-Policy helpers shared by the proxy (per-request headers)
 * and next.config.ts (static-asset headers).
 *
 * The advertising origins are the one part of the CSP that is *conditional*.
 * They may appear only when BOTH:
 *   - the hard launch gate is on, and
 *   - the request is an ad-eligible public herb document.
 *
 * Every other response — chat, interaction checker, calculator, garden,
 * profile, auth, API — must ship a policy with no ad origin at all. That is
 * defence in depth: even if a component mistakenly rendered an ad slot or a
 * stale bundle injected the provider script, the browser would refuse the
 * request.
 */

import { AD_PROVIDER_HOSTS, isAdEligiblePath } from "./policy";

/**
 * The origin of the configured Supabase API.
 *
 * `*.supabase.co` covers Supabase Cloud, but a self-hosted or custom-domain
 * backend (for example `https://api.herbally.app`) is a *different origin*
 * from the site itself: `'self'` does not cover it, so every browser-side
 * auth, session refresh and REST call would be blocked by CSP the moment the
 * backend moves off `*.supabase.co`. Returns `""` when the variable is unset
 * or unparseable, in which case the policy is unchanged.
 */
export function supabaseApiOrigin(): string {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!raw) return "";
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.origin === "null") return "";
    const isLoopback =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";
    if (url.protocol === "http:" && !isLoopback) {
      return `https://${url.host}`;
    }
    return url.origin;
  } catch {
    return "";
  }
}

/** Ad origins for this request, or an empty list when ads are not allowed. */
export function adsCspHosts(
  gate: boolean,
  pathname: string
): readonly string[] {
  return gate && isAdEligiblePath(pathname) ? AD_PROVIDER_HOSTS : [];
}

export function buildContentSecurityPolicy(options: {
  adHosts?: readonly string[];
  frameable?: boolean;
  dev?: boolean;
}): string {
  const ads = (options.adHosts ?? []).join(" ");
  const adsSuffix = ads ? ` ${ads}` : "";
  // A custom/self-hosted Supabase API domain is not covered by `'self'`.
  const apiOrigin = supabaseApiOrigin();
  const apiSuffix = apiOrigin ? ` ${apiOrigin}` : "";
  const directives = [
    "default-src 'self'",
    // Cloudflare Web Analytics is injected by the Cloudflare zone in front of
    // the origin. Without these two hosts every page logged a CSP violation
    // and the beacon never reported, so the analytics dashboard stayed empty.
    `script-src 'self' 'unsafe-inline'${options.dev ? " 'unsafe-eval'" : ""} *.stripe.com https://static.cloudflareinsights.com${adsSuffix}`,
    `connect-src 'self'${apiSuffix} *.stripe.com https://cloudflareinsights.com${adsSuffix}`,
    // Scope img-src to the remote image hosts actually used plus the ad
    // creative hosts when (and only when) ads are on.
    `img-src 'self' data: blob: https://*.googleusercontent.com${adsSuffix}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `frame-src 'self' *.stripe.com${adsSuffix}`,
    // PDF and other blob-backed workers need an explicit worker-src; the
    // browser does not fall back to script-src for them.
    "worker-src 'self' blob:",
    `frame-ancestors ${options.frameable ? "*" : "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ];
  return directives.join("; ");
}
