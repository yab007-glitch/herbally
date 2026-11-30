/**
 * Validate a user-supplied redirect target so it can only be a same-origin
 * in-app path. Use this anywhere a query param or form field (e.g. `next`,
 * `returnTo`) is reflected into a Location header.
 *
 * Defends against the open-redirect pattern where an attacker crafts a
 * link like `/auth/callback?next=/%5Cevil.com` and browsers normalize the
 * backslash to a slash, treating the result as a protocol-relative URL
 * `//evil.com` and navigating to an attacker-controlled origin.
 *
 * Rules (in order):
 *   1. Reject null / undefined / empty.
 *   2. URL-decode the input (malformed encoding → "/").
 *   3. Reject any backslash (raw or decoded) — browsers treat \ as / in
 *      the path component, so a backslash is a path-traversal-equivalent
 *      escape hatch for protocol-relative URLs.
 *   4. Require a single leading "/" and reject "//" / "\\" — the
 *      protocol-relative prefix.
 *   5. Reject any explicit scheme prefix (javascript:, data:, http(s):,
 *      vbscript:, etc.) after optional leading whitespace.
 *   6. Fall back to "/" on any failure.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  // Reject ASCII control characters (tabs, newlines, NUL) in raw input before decode.
  if (/[\x00-\x1f\x7f]/.test(raw)) return "/";

  let decoded = raw;
  for (let pass = 0; pass < 3; pass++) {
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return "/";
    }
    if (next === decoded) break;
    decoded = next;
  }

  if (/[\x00-\x1f\x7f]/.test(decoded)) return "/";
  if (decoded.includes("\\")) return "/";
  if (!decoded.startsWith("/") || decoded.startsWith("//")) return "/";
  // Reject percent-encoded backslashes and slashes at any encoding depth.
  if (/%(5[cC]|2[fF])/i.test(raw) || /%(5[cC]|2[fF])/i.test(decoded)) {
    return "/";
  }
  // Reject an explicit scheme (javascript:, data:, http(s):, vbscript:, etc.)
  // appearing anywhere in the path.
  const pathPart = decoded.slice(1);
  if (/^\s*[a-z][a-z0-9+.-]*:/i.test(pathPart)) return "/";

  // Normalize with WHATWG URL against a synthetic dummy origin to guarantee
  // browsers cannot reinterpret the returned path as cross-origin.
  try {
    const parsed = new URL(decoded, "https://herbally.local");
    if (
      parsed.origin !== "https://herbally.local" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return "/";
    }
  } catch {
    return "/";
  }

  return decoded;
}
