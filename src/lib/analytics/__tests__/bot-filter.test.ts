import { describe, expect, it } from "vitest";
import { isKnownBotUserAgent } from "../bot-filter";

describe("isKnownBotUserAgent", () => {
  it("flags major search, AI, SEO, headless, and CLI user agents", () => {
    const bots = [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); GPTBot/1.2",
      "ClaudeBot/1.0; +claudebot@anthropic.com",
      "PerplexityBot/1.0",
      "AhrefsBot/7.0",
      "SemrushBot/7~bl",
      "Bytespider",
      "HeadlessChrome/131.0.0.0",
      "curl/8.7.1",
      "python-requests/2.32.3",
      "Chrome-Lighthouse",
    ];
    for (const ua of bots) {
      expect(isKnownBotUserAgent(ua)).toBe(true);
    }
  });

  it("allows real desktop and mobile browser user agents and empty headers fail-safe", () => {
    const humans = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    ];
    for (const ua of humans) {
      expect(isKnownBotUserAgent(ua)).toBe(false);
    }
    expect(isKnownBotUserAgent(null)).toBe(false);
    expect(isKnownBotUserAgent("")).toBe(false);
  });
});
