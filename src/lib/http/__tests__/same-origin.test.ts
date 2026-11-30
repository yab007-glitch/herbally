import { describe, expect, it } from "vitest";
import { assertSameOrigin } from "../same-origin";

describe("assertSameOrigin", () => {
  it("allows same-origin requests and non-browser requests without Origin", () => {
    expect(
      assertSameOrigin(
        new Request("https://herbally.app/api/garden", { method: "POST" })
      )
    ).toBeNull();

    expect(
      assertSameOrigin(
        new Request("https://herbally.app/api/garden", {
          method: "POST",
          headers: {
            Origin: "https://herbally.app",
            "Sec-Fetch-Site": "same-origin",
          },
        })
      )
    ).toBeNull();
  });

  it("rejects cross-site Sec-Fetch-Site and untrusted Origin headers with 403 no-store", () => {
    const crossSite = assertSameOrigin(
      new Request("https://herbally.app/api/garden", {
        method: "POST",
        headers: { "Sec-Fetch-Site": "cross-site" },
      })
    );
    expect(crossSite?.status).toBe(403);
    expect(crossSite?.headers.get("cache-control")).toBe("private, no-store");

    const badOrigin = assertSameOrigin(
      new Request("https://herbally.app/api/chat", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      })
    );
    expect(badOrigin?.status).toBe(403);
    expect(badOrigin?.headers.get("cache-control")).toBe("private, no-store");
  });
});
