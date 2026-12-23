import * as Sentry from "@sentry/nextjs";
import {
  isAbortedHttpIncoming,
  isNotFoundOversizedBodyScannerError,
  scrubEvent,
  type ScrubbableEvent,
} from "./src/lib/sentry/scrub-event";

function beforeSendServer<T extends ScrubbableEvent>(event: T): T | null {
  if (
    isAbortedHttpIncoming(event) ||
    isNotFoundOversizedBodyScannerError(event)
  ) {
    return null;
  }
  return scrubEvent(event);
}

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  // Tag by deployment, not by NODE_ENV. A local `next build && next start`
  // runs with NODE_ENV=production, so relying on the default made dev-server
  // test runs land in the production environment and mask real incidents.
  environment:
    process.env.SENTRY_ENVIRONMENT ?? process.env.VERCEL_ENV ?? "local",
  // Health app: never send default PII (IP, cookies, user body).
  sendDefaultPii: false,
  // Hobby Fluid CPU is a hard limit: 5% of transactions still gives us
  // latency distributions without paying tracing overhead on every request.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.05,
  enabled: !!process.env.SENTRY_DSN,
  // H-5 (audit 2026-06-22): local-variable capture would send user health
  // data (chat messages, medications, herb/symptom context) held in server
  // stack frames to Sentry on an exception — defeating sendDefaultPii:false
  // for a health app. The scrubEvent hook cannot reach into frame vars, so
  // disable local-variable capture at the source.
  includeLocalVariables: false,
  enableLogs: true,
  beforeSend: beforeSendServer,
  // Sampled transactions do NOT run beforeSend; scrub them with the same hook.
  beforeSendTransaction: scrubEvent,
  ignoreErrors: [
    // Unactionable rejections injected by embedded Chromium (CEF/.NET)
    // clients and browser extensions — e.g.
    // "Object Not Found Matching Id:2, MethodName:update, ParamCount:4".
    /Object Not Found Matching Id:/,
    /MethodName:\w+,\s*ParamCount:/,
    /Event `Event` \(type=error\) captured as promise rejection/,
  ],
});
