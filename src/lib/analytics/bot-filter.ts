/**
 * Shared bot and crawler User-Agent detector for non-critical analytics endpoints
 * (`/api/herbs/view`, `/api/analytics/vitals`). Keeping crawlers, headless harnesses,
 * and AI fetchers out of view/vitals writes keeps Free-tier metrics focused on humans.
 */
const KNOWN_BOT_UA_RE =
  /\b(?:Googlebot|Google-Extended|AdsBot-Google|Mediapartners-Google|APIs-Google|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|Sogou|Exabot|facebot|ia_archiver|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-Web|anthropic-ai|PerplexityBot|Perplexity-User|Applebot|AhrefsBot|SemrushBot|MJ12bot|DotBot|PetalBot|Bytespider|Amazonbot|meta-externalagent|HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|curl|wget|python-requests|python-urllib|httpx|aiohttp|Go-http-client|node-fetch|undici)\b/i;

const GENERIC_BOT_RE =
  /(?:bot|spider|crawl|slurp|scraper|lighthouse|pagespeed)/i;

export function isKnownBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  const trimmed = ua.trim();
  if (!trimmed) return false;
  return KNOWN_BOT_UA_RE.test(trimmed) || GENERIC_BOT_RE.test(trimmed);
}
