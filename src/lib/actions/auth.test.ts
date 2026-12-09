import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { login, register, forgotPassword, resetPassword, logout } from "./auth";

// ─── mocks ──────────────────────────────────────────────────────────
const signInMock = vi.fn();
const signUpMock = vi.fn();
const resetPasswordMock = vi.fn();
const updateUserMock = vi.fn();
const signOutMock = vi.fn();
const getUserMock = vi.fn();

const redirectMock = vi.fn();

vi.mock("next/navigation", () => ({
  // redirect() throws a special error in Next.js to interrupt control flow.
  // The mock must replicate this so tests can assert it was called.
  redirect: (...args: string[]) => {
    redirectMock(...args);
    throw new Error("NEXT_REDIRECT");
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      signInWithPassword: signInMock,
      signUp: signUpMock,
      resetPasswordForEmail: resetPasswordMock,
      updateUser: updateUserMock,
      signOut: signOutMock,
      getUser: getUserMock,
    },
  }),
}));

import enCore from "@/lib/i18n/dictionaries/en/core.json";
import frCore from "@/lib/i18n/dictionaries/fr/core.json";

let mockedLocale: "en" | "fr" = "en";

vi.mock("@/lib/i18n/server-locale", () => ({
  getLocaleFromRequest: async () => mockedLocale,
}));

// The in-memory limiter is per-process and shared by every register() call in
// this file, so a suite that grows past five cases would start testing the
// limiter instead of the action. Allow everything here.
vi.mock("@/lib/rate-limit", () => ({
  rateLimit: async () => ({ success: true, remaining: 99 }),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async ({
    locale = "en",
    namespace,
  }: { locale?: string; namespace?: string } = {}) => {
    const dict = (locale === "fr" ? frCore : enCore) as Record<string, unknown>;
    const root = namespace
      ? ((dict[namespace] as Record<string, unknown>) ?? {})
      : dict;
    return (key: string) => {
      const val = key
        .split(".")
        .reduce<unknown>(
          (acc, part) =>
            acc && typeof acc === "object"
              ? (acc as Record<string, unknown>)[part]
              : undefined,
          root
        );
      return typeof val === "string" ? val : key;
    };
  },
}));

describe("auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedLocale = "en";
    process.env.NEXT_PUBLIC_APP_URL = "https://herbally.app";
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("login", () => {
    it("redirects to home when credentials are valid", async () => {
      signInMock.mockResolvedValueOnce({ error: null });
      const formData = new FormData();
      formData.set("email", "user@example.com");
      formData.set("password", "secret123");

      // redirect() throws NEXT_REDIRECT — catch it so we can assert.
      await expect(login(formData)).rejects.toThrow("NEXT_REDIRECT");
      expect(signInMock).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "secret123",
      });
      expect(redirectMock).toHaveBeenCalledWith("/?welcome=login");
    });

    it("appends welcome=login cleanly with ? or & depending on returnTo", async () => {
      signInMock.mockResolvedValue({ error: null });

      const fd1 = new FormData();
      fd1.set("email", "user@example.com");
      fd1.set("password", "secret123456");
      fd1.set("returnTo", "/profile");
      await expect(login(fd1)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenLastCalledWith("/profile?welcome=login");

      const fd2 = new FormData();
      fd2.set("email", "user@example.com");
      fd2.set("password", "secret123456");
      fd2.set("returnTo", "/profile?tab=garden");
      await expect(login(fd2)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenLastCalledWith(
        "/profile?tab=garden&welcome=login"
      );

      const fd3 = new FormData();
      fd3.set("email", "user@example.com");
      fd3.set("password", "secret123456");
      fd3.set("returnTo", "/profile#notes");
      await expect(login(fd3)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenLastCalledWith(
        "/profile?welcome=login#notes"
      );
    });

    it("returns error when sign-in fails", async () => {
      signInMock.mockResolvedValueOnce({
        error: { message: "Invalid login credentials" },
      });
      const formData = new FormData();
      formData.set("email", "bad@example.com");
      formData.set("password", "wrong");

      const result = await login(formData);
      expect(result.success).toBe(false);
      expect(!result.success && result.error).toBe("Invalid login credentials");
    });
  });

  describe("register", () => {
    it("redirects when registration returns a session", async () => {
      signUpMock.mockResolvedValueOnce({
        data: { session: { access_token: "x" }, user: { id: "u1" } },
        error: null,
      });
      const formData = new FormData();
      formData.set("email", "new@example.com");
      formData.set("password", "securepass");
      formData.set("full_name", "Jane Doe");

      await expect(register(formData)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenCalledWith("/?welcome=register");
    });

    it("returns success when email confirmation is required", async () => {
      signUpMock.mockResolvedValueOnce({
        data: { session: null, user: { id: "u1" } },
        error: null,
      });
      // signInWithPassword fails with "not confirmed" for a new unconfirmed user
      signInMock.mockResolvedValueOnce({
        data: { session: null, user: null },
        error: { message: "Email not confirmed" },
      });
      const formData = new FormData();
      formData.set("email", "new@example.com");
      formData.set("password", "securepass");
      formData.set("full_name", "Jane Doe");

      const result = await register(formData);
      expect(result.success).toBe(true);
    });

    it("auto-logins when email already exists with correct password", async () => {
      signUpMock.mockResolvedValueOnce({
        data: { session: null, user: { id: "u1" } },
        error: null,
      });
      // signInWithPassword succeeds — the user already existed
      signInMock.mockResolvedValueOnce({
        data: { session: { access_token: "x" }, user: { id: "u1" } },
        error: null,
      });
      const formData = new FormData();
      formData.set("email", "existing@example.com");
      formData.set("password", "securepass");
      formData.set("full_name", "Jane Doe");

      await expect(register(formData)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenCalledWith("/?welcome=login");
    });

    it("answers a duplicate email like a new sign-up and sends a reset mail", async () => {
      signUpMock.mockResolvedValueOnce({
        data: { session: null, user: { id: "u1" } },
        error: null,
      });
      // signInWithPassword fails with invalid credentials
      signInMock.mockResolvedValueOnce({
        data: { session: null, user: null },
        error: { message: "Invalid login credentials" },
      });
      resetPasswordMock.mockResolvedValueOnce({ error: null });
      const formData = new FormData();
      formData.set("email", "existing@example.com");
      formData.set("password", "wrongpass");
      formData.set("full_name", "Jane Doe");

      // The response must be indistinguishable from a fresh sign-up — no
      // "account exists" hint (M-1: account-existence oracle).
      const result = await register(formData);
      expect(result.success).toBe(true);
      expect(resetPasswordMock).toHaveBeenCalledWith("existing@example.com", {
        redirectTo: "https://herbally.app/auth/callback?next=/reset-password",
      });
    });

    it("answers GoTrue's duplicate-email error the same way", async () => {
      signUpMock.mockResolvedValueOnce({
        error: { message: "Email already registered" },
      });
      resetPasswordMock.mockResolvedValueOnce({ error: null });
      const formData = new FormData();
      formData.set("email", "taken@example.com");
      formData.set("password", "x");
      formData.set("full_name", "X");

      const result = await register(formData);
      expect(result.success).toBe(true);
      expect(resetPasswordMock).toHaveBeenCalled();
    });

    it("returns error when registration fails", async () => {
      signUpMock.mockResolvedValueOnce({
        error: { message: "Password should be at least 12 characters" },
      });
      const formData = new FormData();
      formData.set("email", "new@example.com");
      formData.set("password", "x");
      formData.set("full_name", "X");

      const result = await register(formData);
      expect(result.success).toBe(false);
      expect(!result.success && result.error).toBe(
        "Password should be at least 12 characters"
      );
    });
  });

  describe("forgotPassword", () => {
    it("returns success when reset email is sent", async () => {
      resetPasswordMock.mockResolvedValueOnce({ error: null });
      const formData = new FormData();
      formData.set("email", "user@example.com");

      const result = await forgotPassword(formData);
      expect(result.success).toBe(true);
      expect(resetPasswordMock).toHaveBeenCalledWith("user@example.com", {
        redirectTo: "https://herbally.app/auth/callback?next=/reset-password",
      });
    });

    it("returns error when reset fails", async () => {
      resetPasswordMock.mockResolvedValueOnce({
        error: { message: "User not found" },
      });
      const formData = new FormData();
      formData.set("email", "unknown@example.com");

      const result = await forgotPassword(formData);
      expect(result.success).toBe(false);
      expect(!result.success && result.error).not.toContain("User not found");
    });
  });

  describe("resetPassword", () => {
    it("returns success when password is updated", async () => {
      updateUserMock.mockResolvedValueOnce({ error: null });
      const formData = new FormData();
      formData.set("password", "newpassword123");

      const result = await resetPassword(formData);
      expect(result.success).toBe(true);
      expect(updateUserMock).toHaveBeenCalledWith({
        password: "newpassword123",
      });
    });

    it("returns error when update fails", async () => {
      updateUserMock.mockResolvedValueOnce({
        error: { message: "Password too weak" },
      });
      const formData = new FormData();
      formData.set("password", "123");

      const result = await resetPassword(formData);
      expect(result.success).toBe(false);
      expect(!result.success && result.error).toBe("Password too weak");
    });
  });

  describe("logout", () => {
    it("calls signOut and redirects to home", async () => {
      signOutMock.mockResolvedValueOnce({ error: null });
      await expect(logout()).rejects.toThrow("NEXT_REDIRECT");
      expect(signOutMock).toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalledWith("/");
    });

    it("preserves /fr locale on logout redirect", async () => {
      mockedLocale = "fr";
      signOutMock.mockResolvedValueOnce({ error: null });
      await expect(logout()).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenCalledWith("/fr");
    });
  });

  describe("French locale preservation & localized errors", () => {
    it("preserves /fr prefix on login, register, and forgotPassword redirects", async () => {
      mockedLocale = "fr";
      signInMock.mockResolvedValueOnce({ error: null });
      const loginFd = new FormData();
      loginFd.set("email", "user@example.com");
      loginFd.set("password", "secret123456");
      await expect(login(loginFd)).rejects.toThrow("NEXT_REDIRECT");
      expect(redirectMock).toHaveBeenLastCalledWith("/fr?welcome=login");

      signUpMock.mockResolvedValueOnce({
        data: { session: { access_token: "x" }, user: { id: "u1" } },
        error: null,
      });
      const regFd = new FormData();
      regFd.set("email", "new@example.com");
      regFd.set("password", "secret123456");
      regFd.set("full_name", "Marie Curie");
      await expect(register(regFd)).rejects.toThrow("NEXT_REDIRECT");
      expect(signUpMock).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            emailRedirectTo: "https://herbally.app/auth/callback?next=/fr",
          }),
        })
      );
      expect(redirectMock).toHaveBeenLastCalledWith("/fr?welcome=register");

      resetPasswordMock.mockResolvedValueOnce({ error: null });
      const forgotFd = new FormData();
      forgotFd.set("email", "user@example.com");
      const forgotRes = await forgotPassword(forgotFd);
      expect(forgotRes.success).toBe(true);
      expect(resetPasswordMock).toHaveBeenCalledWith("user@example.com", {
        redirectTo:
          "https://herbally.app/auth/callback?next=/fr/reset-password",
      });
    });

    it("localizes validation and sanitized auth errors for French requests", async () => {
      mockedLocale = "fr";
      signInMock.mockResolvedValueOnce({
        error: { message: "Invalid login credentials" },
      });
      const badLogin = new FormData();
      badLogin.set("email", "bad@example.com");
      badLogin.set("password", "wrong");
      const loginRes = await login(badLogin);
      expect(loginRes.success).toBe(false);
      expect(!loginRes.success && loginRes.error).toBe(
        "Identifiants de connexion invalides"
      );

      const badForgot = new FormData();
      badForgot.set("email", "not-an-email");
      const forgotRes = await forgotPassword(badForgot);
      expect(forgotRes.success).toBe(false);
      expect(!forgotRes.success && forgotRes.error).toContain("courriel");
    });
  });
});
