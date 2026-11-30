import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "./src/lib/sentry/scrub-event";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  // Tag by deployment, not by NODE_ENV: a local production build would
  // otherwise be reported as environment=production.
  environment:
    process.env.SENTRY_ENVIRONMENT ?? process.env.VERCEL_ENV ?? "local",
  // Health app: never send default PII.
  sendDefaultPii: false,
  // Hobby Fluid CPU is a hard limit: 5% of transactions still gives us
  // latency distributions without paying tracing overhead on every request.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.05,
  enabled: !!process.env.SENTRY_DSN,
  enableLogs: true,
  beforeSend: scrubEvent,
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
