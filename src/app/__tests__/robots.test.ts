import { describe, expect, it } from "vitest";
import robots from "../robots";

function extractRules() {
  const result = robots();
  return Array.isArray(result.rules) ? result.rules : [result.rules];
}

describe("robots.txt crawl budget directives", () => {
  it("disallows non-canonical query-string facet URLs including pregnancy, tab, mode, and ref", () => {
    const rules = extractRules();
    const defaultRule = rules.find((r) => r.userAgent === "*");
    expect(defaultRule).toBeDefined();

    const disallowed = Array.isArray(defaultRule?.disallow)
      ? defaultRule.disallow
      : defaultRule?.disallow
        ? [defaultRule.disallow]
        : [];

    for (const pattern of [
      "/*?herb=",
      "/*?q=",
      "/*?medications=",
      "/*?pregnancy=",
      "/*?tab=",
      "/*?mode=",
      "/*?ref=",
    ]) {
      expect(disallowed, `Expected ${pattern} in robots disallow`).toContain(
        pattern
      );
    }
  });
});
