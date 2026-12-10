import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase/middleware", () => ({
  updateSession: async () => ({
    supabaseResponse: { cookies: { getAll: () => [] } },
    user: null,
    supabase: null,
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: async () => ({ success: true, remaining: 99 }),
  rateLimitLocal: async () => ({ success: true, remaining: 99 }),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
}));

import { detectRedFlagSymptom } from "@/lib/safety/red-flag-symptoms";
import { getSystemPrompt } from "@/lib/ai/system-prompt";
import { clinicalEditSubmissionSchema } from "@/lib/governance/clinical-edits";
import proxy from "@/proxy";

describe("Wave A security, clinical safety, privacy & reliability hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Accentless French & obfuscated red-flag emergency detection", () => {
    it.each([
      ["douleur a la poitrine depuis 20 minutes", "cardiac_respiratory"],
      ["difficulte a respirer apres la prise", "cardiac_respiratory"],
      ["fievre elevee avec raideur de nuque", "sepsis_high_fever"],
      ["oedeme de quincke et levres gonflees", "anaphylaxis"],
      ["evanouissement et faiblesse d'un cote", "neurologic_stroke"],
      ["vomissement de sang et melena", "gi_hemorrhage"],
      ["ictere et insuffisance hepatique aigue", "severe_hepatic_renal"],
      ["signes de pre-eclampsie a 32 semaines", "pregnancy_emergency"],
      ["douleur\u200B a\u00AD la poitrine", "cardiac_respiratory"],
    ])("triggers emergency refusal for %s -> %s", (input, expectedCategory) => {
      const res = detectRedFlagSymptom(input);
      expect(res.isRedFlag).toBe(true);
      expect(res.category).toBe(expectedCategory);
      expect(res.severity).toBe("emergency");
    });
  });

  describe("AI system prompt DB-outage disclosure & local toxic quarantine", () => {
    it("injects permanent toxic quarantine and DB outage notice when verifiedContext is null", () => {
      const prompt = getSystemPrompt(null, [], "en", null, {
        dbUnavailable: true,
        localQuarantine: {
          slug: "nerium-oleander",
          reason: "Contains lethal cardiac glycosides.",
        },
      });
      expect(prompt).toContain("DATABASE LOOKUP STATUS");
      expect(prompt).toContain("temporarily unavailable");
      expect(prompt).toContain("PERMANENT TOXIC QUARANTINE");
      expect(prompt).toContain("nerium-oleander");
    });
  });

  describe("Clinical edit surfaceUrl restriction", () => {
    const basePayload = {
      targetType: "herb" as const,
      herbSlug: "turmeric",
      fieldScope: "dosage_safety" as const,
      summary: "Clarify bile-duct obstruction warning",
      proposedChange:
        "Add gallstone/bile-duct obstruction caution per EMA HMPC monograph.",
      professionalRole: "pharmacist" as const,
      citationsRaw: "PMID:12345678",
      noPhiAttested: true,
    };

    it("accepts internal paths and herbally.app HTTPS URLs while rejecting external hosts", () => {
      const rel = clinicalEditSubmissionSchema.parse({
        ...basePayload,
        surfaceUrl: "/herbs/turmeric",
      });
      expect(rel.surfaceUrl).toBe("/herbs/turmeric");

      const own = clinicalEditSubmissionSchema.parse({
        ...basePayload,
        surfaceUrl: "https://herbally.app/herbs/turmeric",
      });
      expect(own.surfaceUrl).toBe("https://herbally.app/herbs/turmeric");

      const ext = clinicalEditSubmissionSchema.safeParse({
        ...basePayload,
        surfaceUrl: "https://evil.example/phish",
      });
      expect(ext.success).toBe(false);

      const protoRel = clinicalEditSubmissionSchema.safeParse({
        ...basePayload,
        surfaceUrl: "//evil.example/phish",
      });
      expect(protoRel.success).toBe(false);
    });
  });

  describe("Proxy ?code= redirect scoping", () => {
    it("redirects root /?code= to /auth/callback while leaving /fr/auth/callback and content routes untouched", async () => {
      const rootRes = await proxy(
        new NextRequest("https://herbally.app/?code=pkce-123")
      );
      expect(rootRes.status).toBe(307);
      const loc = rootRes.headers.get("location") ?? "";
      expect(loc).toContain("/auth/callback");
      expect(loc).toContain("code=pkce-123");
      expect(loc).toContain("next=%2Freset-password");

      const rootCustomNext = await proxy(
        new NextRequest("https://herbally.app/?code=pkce-123&next=%2Fprofile")
      );
      expect(rootCustomNext.status).toBe(307);
      expect(rootCustomNext.headers.get("location")).toContain(
        "next=%2Fprofile"
      );

      const herbRoute = await proxy(
        new NextRequest("https://herbally.app/herbs/turmeric?code=ref123")
      );
      expect(herbRoute.headers.get("location") ?? "").not.toContain(
        "/auth/callback"
      );

      const frCallback = await proxy(
        new NextRequest("https://herbally.app/fr/auth/callback?code=pkce-123")
      );
      expect(frCallback.headers.get("location") ?? "").not.toContain(
        "next=%2Freset-password"
      );
    });
  });
});
