/**
 * Scrub PII / health data from a Sentry event before it leaves the browser.
 * - Redacts query strings and URL fragments (may contain search terms /
 *   herb/symptom slugs that are health-related).
 * - Removes request bodies, query-string fields, and breadcrumb data that
 *   could echo user health input.
 * Drops the event if it cannot be scrubbed safely.
 */
export type ScrubbableBreadcrumb = {
  data?: Record<string, unknown>;
};

export type ScrubbableEvent = {
  request?: {
    data?: unknown;
    query_string?: unknown;
    headers?: unknown;
    cookies?: unknown;
    env?: unknown;
    url?: string;
  };
  breadcrumbs?: ScrubbableBreadcrumb[];
  contexts?: Record<string, unknown>;
  transaction?: string;
  exception?: {
    values?: Array<{
      type?: string;
      value?: string;
      mechanism?: {
        type?: string;
        handled?: boolean;
      };
      stacktrace?: {
        frames?: Array<{
          function?: string;
          filename?: string;
          module?: string;
        }>;
      } | null;
    }>;
  };
};

/**
 * True when an HTTP client disconnects mid-request on Node.js (`abortIncoming`
 * in `node:_http_server` raising `Error: aborted`, HERBALLY-X). Dropping this
 * benign transport disconnect keeps Sentry focused on actionable defects.
 */
export function isAbortedHttpIncoming(event: ScrubbableEvent): boolean {
  const values = event.exception?.values;
  if (!Array.isArray(values)) return false;
  return values.some((ex) => {
    if (ex?.value !== "aborted") return false;
    const frames = ex.stacktrace?.frames;
    if (!Array.isArray(frames)) return false;
    return frames.some(
      (f) =>
        f?.function === "abortIncoming" ||
        f?.filename === "node:_http_server" ||
        f?.module === "node:_http_server"
    );
  });
}

/**
 * True when an anonymous browser global `onunhandledrejection` handler fires
 * `"invalid origin"` with an empty/missing stack trace (HERBALLY-1W), typically
 * injected by third-party browser extensions, wallets, or password managers.
 * Genuine application errors carrying stack frames are still reported.
 */
export function isUnactionableClientExtensionError(
  event: ScrubbableEvent
): boolean {
  const values = event.exception?.values;
  if (!Array.isArray(values)) return false;
  return values.some((ex) => {
    if (
      typeof ex?.value !== "string" ||
      !/^invalid origin$/i.test(ex.value.trim())
    ) {
      return false;
    }
    if (
      ex.mechanism?.type !== "auto.browser.global_handlers.onunhandledrejection"
    ) {
      return false;
    }
    const frames = ex.stacktrace?.frames;
    return !Array.isArray(frames) || frames.length === 0;
  });
}

const OVERSIZED_BODY_RE =
  /^Body exceeded \d+(?:\.\d+)?\s*(?:MB|KB|B) limit\.?$/i;

function targetsNotFoundRoute(event: ScrubbableEvent): boolean {
  if (
    typeof event.transaction === "string" &&
    event.transaction.includes("/_not-found")
  ) {
    return true;
  }
  const nextjs = event.contexts?.nextjs as Record<string, unknown> | undefined;
  if (
    typeof nextjs?.router_path === "string" &&
    nextjs.router_path.startsWith("/_not-found")
  ) {
    return true;
  }
  if (
    typeof nextjs?.request_path === "string" &&
    /^\/(?:[a-z]{2}\/)?_not-found(?:\/|$)/.test(nextjs.request_path)
  ) {
    return true;
  }
  const rawUrl = event.request?.url;
  if (typeof rawUrl === "string") {
    try {
      const pathname = rawUrl.startsWith("http")
        ? new URL(rawUrl).pathname
        : rawUrl;
      if (/\/_not-found(?:\/page)?\/?$/.test(pathname)) {
        return true;
      }
    } catch {
      // Ignore unparseable request URLs.
    }
  }
  return false;
}

/**
 * True when an automated vulnerability/form scanner POSTs an oversized payload
 * (> 1 MB) to `/_not-found/page`, triggering Next.js `Body exceeded 1 MB limit.`
 * (HERBALLY-1V). Genuine application or API routes hitting body-size limits are
 * preserved for investigation.
 */
export function isNotFoundOversizedBodyScannerError(
  event: ScrubbableEvent
): boolean {
  const values = event.exception?.values;
  if (!Array.isArray(values)) return false;
  const isOversizedBody = values.some(
    (ex) =>
      typeof ex?.value === "string" && OVERSIZED_BODY_RE.test(ex.value.trim())
  );
  if (!isOversizedBody) return false;
  return targetsNotFoundRoute(event);
}

const BOM_JSON_PARSE_RE =
  /^(?:JSON Parse error: Unrecognized token '\uFEFF'|Unexpected token '?\uFEFF'?(?:,.*is not valid JSON| in JSON at position \d+))$/;

function isFlightOrNativeFrame(frame?: { filename?: string }): boolean {
  const filename = frame?.filename;
  if (!filename || filename === "[native code]" || filename === "<anonymous>") {
    return true;
  }
  return (
    /\/_next\/static\/chunks\//.test(filename) ||
    /react-server-dom-(?:turbopack|webpack)/.test(filename)
  );
}

/**
 * True when an external proxy, extension, or transport layer prepends a UTF-8
 * BOM (`\uFEFF`) onto an outlined React Flight chunk, causing WebKit/JSC
 * `JSON.parse()` in Next.js runtime chunks (`HERBALLY-1X`, issue 7913408879)
 * to fail before any application code executes. HTML error pages (`'<'`),
 * truncated streams, and errors containing application source frames remain
 * reported.
 */
export function isCorruptedBomFlightParseError(
  event: ScrubbableEvent
): boolean {
  const values = event.exception?.values;
  if (!Array.isArray(values)) return false;
  return values.some((ex) => {
    if (ex?.type && ex.type !== "SyntaxError") {
      return false;
    }
    if (
      typeof ex?.value !== "string" ||
      !BOM_JSON_PARSE_RE.test(ex.value.trim())
    ) {
      return false;
    }
    const frames = ex.stacktrace?.frames;
    return (
      !Array.isArray(frames) ||
      frames.length === 0 ||
      frames.every((f) => isFlightOrNativeFrame(f))
    );
  });
}

export const CLIENT_IGNORE_ERRORS: (string | RegExp)[] = [
  // Unactionable rejections injected by embedded Chromium (CEF/.NET) clients
  // and browser extensions — e.g.
  // "Object Not Found Matching Id:2, MethodName:update, ParamCount:4".
  // These originate outside our app code (no client-side realtime/supabase),
  // so drop them instead of alerting.
  /Object Not Found Matching Id:/,
  /MethodName:\w+,\s*ParamCount:/,
  // Browser extension messaging error from content/popup scripts when a tab
  // closes mid-flight (HERBALLY-1M).
  /Invalid call to runtime\.sendMessage\(\)/,
  // Browser <head> > <link> stylesheet/preload network blip rejected with raw DOM Event (HERBALLY-S).
  /Event `Event` \(type=error\) captured as promise rejection/,
];

/**
 * Best available non-concrete route: the Next.js router template when present,
 * otherwise a parameterized "[param]" or ":param" template recovered from
 * the transaction name.
 */
function routeTemplate(event: ScrubbableEvent): string | undefined {
  const fromContext = (
    event.contexts?.nextjs as Record<string, unknown> | undefined
  )?.router_path;
  if (typeof fromContext === "string" && fromContext.startsWith("/"))
    return fromContext;
  if (typeof event.transaction === "string") {
    const bracketMatch = event.transaction.match(/(\/\S*\[[^\]]+\]\S*)$/);
    if (bracketMatch) return bracketMatch[1];
    const colonMatch = event.transaction.match(
      /(?:^|\s)(\/(?:(?:[^\s/?#:]+|:[A-Za-z_]\w*)\/)*:[A-Za-z_]\w*(?:\/(?:[^\s/?#:]+|:[A-Za-z_]\w*))*)$/
    );
    if (colonMatch) return colonMatch[1];
  }
  return undefined;
}

export function scrubEvent<T extends ScrubbableEvent>(event: T): T | null {
  try {
    if (event.request) {
      // Bodies, query strings, credentials and IP hints must never leave the app.
      delete event.request.data;
      delete event.request.query_string;
      delete event.request.headers;
      delete event.request.cookies;
      delete event.request.env;

      if (event.request.url) {
        try {
          const u = new URL(event.request.url);
          // The concrete path is health data here (/herbs/[slug],
          // /symptoms/[symptom], /interactions/[herb]/[drug]). Keep only the
          // origin plus the route template.
          const template = routeTemplate(event);
          event.request.url = template
            ? u.origin + template
            : u.origin + "/[redacted-path]";
        } catch {
          event.request.url = "[redacted]";
        }
      }
    }

    // Next.js sets the full concrete path here; keep the template only.
    const nextjsContext = event.contexts?.nextjs as
      Record<string, unknown> | undefined;
    if (nextjsContext && typeof nextjsContext.request_path === "string") {
      nextjsContext.request_path = "[redacted]";
    }
    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map((b) => ({
        ...b,
        data: { redacted: true },
      }));
    }
  } catch {
    // Drop events we cannot safely scrub.
    return null;
  }
  return event;
}
