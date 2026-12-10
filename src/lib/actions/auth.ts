"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { clientIPFromHeaders } from "@/lib/utils/client-ip";
import { rateLimit, rateLimitKey } from "@/lib/rate-limit";
import { migrateGuestData } from "@/lib/actions/guest-migration";
import { getLocaleFromRequest } from "@/lib/i18n/server-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import type { Locale } from "@/lib/i18n/config";
import { getTranslations } from "next-intl/server";
import { safeNextPath } from "@/lib/utils/safe-redirect";
import { siteUrl } from "@/lib/seo/site-url";
import type { ActionResponse } from "@/lib/types";

/**
 * Redirect target after login. Defaults to "/" (home page). When a `returnTo`
 * query param is present on the login page, the client passes it as a hidden
 * field so the server action can redirect back to the original page.
 *
 * Validation is delegated to safeNextPath (src/lib/utils/safe-redirect.ts),
 * which also backs the auth callback's `next` param. Centralizing keeps the
 * open-redirect defense rules in one place — see the helper for details on
 * the protocol-relative / backslash / percent-encoded bypasses it rejects.
 */
function safeReturnTo(fd: FormData): string {
  return safeNextPath(fd.get("returnTo") as string | null);
}

function localizeRedirectPath(path: string, locale: Locale): string {
  if (locale === "en") return path;
  const url = new URL(path, "https://herbally.local");
  const localizedPathname = addLocalePrefix(url.pathname, locale);
  return `${localizedPathname}${url.search}${url.hash}`;
}

function appendWelcomeParam(path: string, value: string): string {
  const url = new URL(path, "https://herbally.local");
  url.searchParams.set("welcome", value);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Per-IP cap on the credential endpoints. Without one, `login` can be
 * brute-forced at request speed and `forgotPassword` can be used to mail-bomb
 * an inbox. The shared Upstash limiter is the production backend; per-route
 * keys keep these counters out of the API routes' buckets.
 */
async function isRateLimited(route: string, limit: number): Promise<boolean> {
  let ip = "unknown";
  try {
    ip = clientIPFromHeaders(await headers());
  } catch {
    // Called outside a request scope (unit tests): a shared bucket is fine.
  }
  const { success } = await rateLimit(rateLimitKey(route, ip), limit, 60_000);
  return !success;
}

async function rateLimitedError(): Promise<ActionResponse> {
  const locale = await getLocaleFromRequest();
  const t = await getTranslations({ locale, namespace: "auth" });
  return { success: false, error: t("rateLimited") };
}

const emailSchema = z.string().trim().email().max(254);
const passwordInputSchema = z.string().min(1).max(256);
const fullNameSchema = z.string().trim().max(100);

type AuthErrorMessages = {
  invalidCredentials: string;
  emailNotConfirmed: string;
  passwordMinLength: string;
  passwordTooWeak: string;
  passwordSameAsOld: string;
  sessionMissing: string;
  rateLimited: string;
  invalidRegistration: string;
  invalidEmail: string;
  genericFailure: string;
};

async function getAuthErrorMessages(
  locale: Locale
): Promise<AuthErrorMessages> {
  const t = await getTranslations({ locale, namespace: "auth" });
  return {
    invalidCredentials: t("errors.invalidCredentials"),
    emailNotConfirmed: t("errors.emailNotConfirmed"),
    passwordMinLength: t("errors.passwordMinLength"),
    passwordTooWeak: t("errors.passwordTooWeak"),
    passwordSameAsOld: t("errors.passwordSameAsOld"),
    sessionMissing: t("errors.sessionMissing"),
    rateLimited: t("rateLimited"),
    invalidRegistration: t("errors.invalidRegistration"),
    invalidEmail: t("errors.invalidEmail"),
    genericFailure: t("errors.genericFailure"),
  };
}

function sanitizeAuthError(
  message: string,
  errors: AuthErrorMessages,
  locale: Locale
): string {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return errors.invalidCredentials;
  }
  if (lower.includes("email not confirmed")) {
    return errors.emailNotConfirmed;
  }
  if (lower.includes("password should be at least")) {
    return locale === "fr" ? errors.passwordMinLength : trimmed;
  }
  if (lower.includes("password too weak")) {
    return errors.passwordTooWeak;
  }
  if (lower.includes("new password should be different")) {
    return errors.passwordSameAsOld;
  }
  if (lower.includes("auth session missing")) {
    return errors.sessionMissing;
  }
  if (lower.includes("rate limit")) {
    return errors.rateLimited;
  }
  return errors.genericFailure;
}

export async function login(formData: FormData): Promise<ActionResponse> {
  if (await isRateLimited("auth-login", 10)) return rateLimitedError();
  const locale = await getLocaleFromRequest();
  const errors = await getAuthErrorMessages(locale);
  const supabase = await createClient();

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  const parsedPassword = passwordInputSchema.safeParse(
    formData.get("password")
  );
  if (!parsedEmail.success || !parsedPassword.success) {
    return { success: false, error: errors.invalidCredentials };
  }
  const email = parsedEmail.data;
  const password = parsedPassword.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      success: false,
      error: sanitizeAuthError(error.message, errors, locale),
    };
  }

  // FUNC-8: claim the guest's anonymous garden + chat history into the
  // now-authenticated account. Best-effort — never blocks login. See
  // guest-migration.ts; idempotent and cookie-cleared on success.
  await migrateGuestData();

  // Redirect to the return URL (or home). redirect() throws a special
  // error that Next.js intercepts — the browser navigates automatically.
  redirect(
    appendWelcomeParam(
      localizeRedirectPath(safeReturnTo(formData), locale),
      "login"
    )
  );
}

export async function register(formData: FormData): Promise<ActionResponse> {
  if (await isRateLimited("auth-register", 5)) return rateLimitedError();
  const locale = await getLocaleFromRequest();
  const errors = await getAuthErrorMessages(locale);
  const supabase = await createClient();

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  const parsedPassword = passwordInputSchema.safeParse(
    formData.get("password")
  );
  const parsedName = fullNameSchema.safeParse(formData.get("full_name") ?? "");
  if (!parsedEmail.success || !parsedPassword.success || !parsedName.success) {
    return {
      success: false,
      error: errors.invalidRegistration,
    };
  }
  const email = parsedEmail.data;
  const password = parsedPassword.data;
  const fullName = parsedName.data;
  const localizedHome = addLocalePrefix("/", locale);
  const localizedReset = addLocalePrefix("/reset-password", locale);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteUrl()}/auth/callback?next=${localizedHome}`,
    },
  });

  if (error) {
    // GoTrue says "Email already registered" / "User already registered" in
    // some configurations. Echoing that confirms whether an address has an
    // account (M-1 in the 2026-11-15 audit), so answer like a fresh sign-up
    // and let the owner recover through the reset mail instead.
    const msg = error.message.toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrl()}/auth/callback?next=${localizedReset}`,
      });
      return { success: true };
    }
    return {
      success: false,
      error: sanitizeAuthError(error.message, errors, locale),
    };
  }

  // Scenario 1: New user with email confirmation DISABLED.
  // signUp returns a session immediately — the user is logged in.
  if (data.session) {
    await migrateGuestData();
    redirect(appendWelcomeParam(localizedHome, "register"));
  }

  // Scenario 2: Email confirmation ENABLED — no session, user needs to
  // confirm via email. Show the "check email" message.
  // BUT: Supabase also returns { user, session: null, error: null } when
  // the email ALREADY EXISTS (for security reasons it doesn't reveal this).
  // In that case, no confirmation email is sent either. We detect this by
  // trying to sign in with the provided credentials — if it succeeds, the
  // user already had an account and is now logged in.
  if (data.user && !data.session) {
    // Try signing in — this distinguishes between:
    // - New user with email confirmation enabled (sign-in fails with "not confirmed")
    // - Existing user with correct password (sign-in succeeds → auto-login)
    // - Existing user with wrong password (sign-in fails with "invalid credentials")
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({ email, password });

    if (!signInError && signInData.session) {
      // The user already had an account with this email + password.
      // They're now logged in — redirect to home.
      await migrateGuestData();
      redirect(appendWelcomeParam(localizedHome, "login"));
    }

    if (signInError) {
      const errMsg = signInError.message.toLowerCase();
      // If the error is about email not being confirmed, this is a genuinely
      // new user who needs to confirm their email — show the "check email" message.
      if (
        errMsg.includes("not confirmed") ||
        errMsg.includes("email not verified")
      ) {
        return { success: true };
      }
      // Any other sign-in error means the address is already registered
      // with a different password. Saying so would make this form an
      // account-existence oracle (M-1), so answer exactly like a new sign-up
      // and send a password-reset mail: the real owner can get back in, and an
      // attacker learns nothing from the response.
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrl()}/auth/callback?next=${localizedReset}`,
      });
      return { success: true };
    }
  }

  // Email confirmation required — tell the user to check their inbox.
  return { success: true };
}

export async function forgotPassword(
  formData: FormData
): Promise<ActionResponse> {
  if (await isRateLimited("auth-forgot", 5)) return rateLimitedError();
  const locale = await getLocaleFromRequest();
  const errors = await getAuthErrorMessages(locale);
  const supabase = await createClient();

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  if (!parsedEmail.success) {
    return { success: false, error: errors.invalidEmail };
  }
  const localizedReset = addLocalePrefix("/reset-password", locale);

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsedEmail.data,
    {
      redirectTo: `${siteUrl()}/auth/callback?next=${localizedReset}`,
    }
  );

  if (error) {
    return {
      success: false,
      error: sanitizeAuthError(error.message, errors, locale),
    };
  }

  return { success: true };
}

export async function resetPassword(
  formData: FormData
): Promise<ActionResponse> {
  if (await isRateLimited("auth-reset", 5)) return rateLimitedError();
  const locale = await getLocaleFromRequest();
  const errors = await getAuthErrorMessages(locale);
  const supabase = await createClient();

  const parsedPassword = passwordInputSchema.safeParse(
    formData.get("password")
  );
  if (!parsedPassword.success) {
    return {
      success: false,
      error: errors.passwordMinLength,
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsedPassword.data,
  });

  if (error) {
    return {
      success: false,
      error: sanitizeAuthError(error.message, errors, locale),
    };
  }

  return { success: true };
}

export async function logout(): Promise<void> {
  const locale = await getLocaleFromRequest();
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(addLocalePrefix("/", locale));
}

/**
 * Returns the currently signed-in user (id + email) or null.
 * Used by the client AccountMenu to render login/logout without exposing the
 * full session. Safe to call from client components (server action).
 */
export async function currentUser(): Promise<{
  id: string;
  email?: string | null;
  isAdmin?: boolean;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Check admin status
  let isAdmin = false;
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    isAdmin = profile?.role === "admin";
  } catch {
    // If profile lookup fails, default to non-admin
  }

  return { id: user.id, email: user.email, isAdmin };
}
