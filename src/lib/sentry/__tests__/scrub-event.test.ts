import { describe, it, expect } from "vitest";
import {
  CLIENT_IGNORE_ERRORS,
  isCorruptedBomFlightParseError,
  isNotFoundOversizedBodyScannerError,
  isUnactionableClientExtensionError,
  scrubEvent,
  type ScrubbableEvent,
} from "../scrub-event";

describe("scrubEvent", () => {
  it("strips request secrets and redacts concrete herb paths using contexts.nextjs.router_path", () => {
    const event: ScrubbableEvent = {
      request: {
        url: "https://herbally.app/herbs/turmeric?search=insomnia#dosage",
        data: { password: "secret" },
        query_string: "search=insomnia",
        headers: { cookie: "sb=123" },
        cookies: { sb: "123" },
        env: { SECRET: "x" },
      },
      contexts: {
        nextjs: {
          router_path: "/herbs/[slug]",
          request_path: "/herbs/turmeric",
        },
      },
      breadcrumbs: [{ data: { query: "ashwagandha anxiety" } }],
    };

    const scrubbed = scrubEvent(event);
    expect(scrubbed).not.toBeNull();
    expect(scrubbed?.request?.data).toBeUndefined();
    expect(scrubbed?.request?.query_string).toBeUndefined();
    expect(scrubbed?.request?.headers).toBeUndefined();
    expect(scrubbed?.request?.cookies).toBeUndefined();
    expect(scrubbed?.request?.env).toBeUndefined();
    expect(scrubbed?.request?.url).toBe("https://herbally.app/herbs/[slug]");
    expect(
      (scrubbed?.contexts?.nextjs as Record<string, unknown>).request_path
    ).toBe("[redacted]");
    expect(scrubbed?.breadcrumbs?.[0]?.data).toEqual({ redacted: true });
  });

  it("falls back to transaction route template or /[redacted-path]", () => {
    const fromTx = scrubEvent({
      transaction: "GET /interactions/[herb]/[drug]",
      request: { url: "https://herbally.app/interactions/ginger/warfarin" },
    });
    expect(fromTx?.request?.url).toBe(
      "https://herbally.app/interactions/[herb]/[drug]"
    );

    const noTemplate = scrubEvent({
      request: { url: "https://herbally.app/symptoms/insomnia" },
    });
    expect(noTemplate?.request?.url).toBe(
      "https://herbally.app/[redacted-path]"
    );

    const badUrl = scrubEvent({
      request: { url: "not a valid url" },
    });
    expect(badUrl?.request?.url).toBe("[redacted]");

    const colonTemplate = scrubEvent({
      transaction: "/:locale/herbs/:slug",
      request: { url: "https://herbally.app/fr/herbs/turmeric" },
    });
    expect(colonTemplate?.request?.url).toBe(
      "https://herbally.app/:locale/herbs/:slug"
    );

    const concretePathWithoutParams = scrubEvent({
      transaction: "/herbs/turmeric",
      request: { url: "https://herbally.app/herbs/turmeric" },
    });
    expect(concretePathWithoutParams?.request?.url).toBe(
      "https://herbally.app/[redacted-path]"
    );
  });

  it("drops stackless extension global unhandledrejection 'invalid origin' (HERBALLY-1W) while preserving traced errors", () => {
    const stacklessEvent: ScrubbableEvent = {
      transaction: "/:locale/herbs/:slug",
      exception: {
        values: [
          {
            value: "invalid origin",
            mechanism: {
              type: "auto.browser.global_handlers.onunhandledrejection",
              handled: false,
            },
            stacktrace: null,
          },
        ],
      },
    };
    expect(isUnactionableClientExtensionError(stacklessEvent)).toBe(true);

    const appTracedEvent: ScrubbableEvent = {
      exception: {
        values: [
          {
            value: "invalid origin",
            mechanism: {
              type: "auto.browser.global_handlers.onunhandledrejection",
              handled: false,
            },
            stacktrace: {
              frames: [{ filename: "app:///chunks/herb.js", function: "fn" }],
            },
          },
        ],
      },
    };
    expect(isUnactionableClientExtensionError(appTracedEvent)).toBe(false);
    expect(
      CLIENT_IGNORE_ERRORS.some(
        (re) =>
          re instanceof RegExp &&
          re.test("Invalid call to runtime.sendMessage(). Tab not found.")
      )
    ).toBe(true);
  });

  it("fails closed (returns null) if scrubbing throws", () => {
    const poisoned = {
      get request() {
        throw new Error("getter boom");
      },
    } as unknown as ScrubbableEvent;
    expect(scrubEvent(poisoned)).toBeNull();
  });

  it("identifies POST /_not-found/page oversized body scanner probes (HERBALLY-1V) while sparing real routes", () => {
    expect(
      isNotFoundOversizedBodyScannerError({
        transaction: "POST /_not-found/page",
        request: { url: "https://herbally.app/_not-found/page" },
        exception: { values: [{ value: "Body exceeded 1 MB limit." }] },
      })
    ).toBe(true);

    expect(
      isNotFoundOversizedBodyScannerError({
        contexts: { nextjs: { router_path: "/_not-found/page" } },
        exception: { values: [{ value: "Body exceeded 1 MB limit." }] },
      })
    ).toBe(true);

    expect(
      isNotFoundOversizedBodyScannerError({
        transaction: "POST /api/herbalist",
        request: { url: "https://herbally.app/api/herbalist" },
        contexts: { nextjs: { router_path: "/api/herbalist" } },
        exception: { values: [{ value: "Body exceeded 1 MB limit." }] },
      })
    ).toBe(false);
  });

  it("drops corrupted BOM React Flight SyntaxError events (HERBALLY-1X) while sparing HTML errors and app frames", () => {
    expect(
      isCorruptedBomFlightParseError({
        transaction: "/:locale/herbs/:slug",
        exception: {
          values: [
            {
              type: "SyntaxError",
              value: "JSON Parse error: Unrecognized token '\uFEFF'",
              stacktrace: {
                frames: [
                  {
                    filename: "[native code]",
                    function: "promiseResolveThenableJob",
                  },
                  {
                    filename: "app:///_next/static/chunks/0ryd9-g1onx9i.js",
                    function: "e_",
                  },
                  { filename: "[native code]", function: "parse" },
                ],
              },
            },
          ],
        },
      })
    ).toBe(true);

    expect(
      isCorruptedBomFlightParseError({
        exception: {
          values: [
            {
              type: "SyntaxError",
              value:
                "Unexpected token '\uFEFF', \"\uFEFF...\" is not valid JSON",
              stacktrace: {
                frames: [
                  {
                    filename:
                      "node_modules/next/dist/compiled/react-server-dom-turbopack/cjs/react-server-dom-turbopack-client.browser.production.js",
                    function: "parseModel",
                  },
                ],
              },
            },
          ],
        },
      })
    ).toBe(true);

    expect(
      isCorruptedBomFlightParseError({
        exception: {
          values: [
            {
              type: "SyntaxError",
              value: "JSON Parse error: Unrecognized token '<'",
              stacktrace: {
                frames: [
                  {
                    filename: "app:///_next/static/chunks/0ryd9-g1onx9i.js",
                    function: "e_",
                  },
                ],
              },
            },
          ],
        },
      })
    ).toBe(false);

    expect(
      isCorruptedBomFlightParseError({
        exception: {
          values: [
            {
              type: "SyntaxError",
              value: "JSON Parse error: Unexpected EOF",
              stacktrace: {
                frames: [
                  {
                    filename: "app:///_next/static/chunks/0ryd9-g1onx9i.js",
                    function: "e_",
                  },
                ],
              },
            },
          ],
        },
      })
    ).toBe(false);

    expect(
      isCorruptedBomFlightParseError({
        exception: {
          values: [
            {
              type: "TypeError",
              value: "JSON Parse error: Unrecognized token '\uFEFF'",
              stacktrace: {
                frames: [
                  {
                    filename: "app:///_next/static/chunks/0ryd9-g1onx9i.js",
                    function: "e_",
                  },
                ],
              },
            },
          ],
        },
      })
    ).toBe(false);

    expect(
      isCorruptedBomFlightParseError({
        exception: {
          values: [
            {
              type: "SyntaxError",
              value: "JSON Parse error: Unrecognized token '\uFEFF'",
              stacktrace: {
                frames: [
                  {
                    filename: "src/components/interactions/stack-checker.tsx",
                    function: "loadSaved",
                  },
                ],
              },
            },
          ],
        },
      })
    ).toBe(false);
  });
});
