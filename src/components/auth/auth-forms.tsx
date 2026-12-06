"use client";

import { useActionState, useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  login,
  register,
  forgotPassword,
  resetPassword,
} from "@/lib/actions/auth";
import type { ActionResponse } from "@/lib/types";

const initialState: ActionResponse = { success: false, error: "" };

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  // role="alert" announces server-action errors (e.g. "Invalid login
  // credentials") to screen readers — previously they appeared silently.
  return (
    <p role="alert" className="mt-1 text-xs text-destructive">
      {message}
    </p>
  );
}

function FormCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-panel-hero rounded-2xl p-6 sm:p-7">
      <h1 className="mb-4 font-serif text-xl font-medium tracking-tight">
        {title}
      </h1>
      {children}
    </div>
  );
}

function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  minLength,
  describedBy,
  showLabel,
  hideLabel,
}: {
  id: string;
  name: string;
  autoComplete: string;
  placeholder: string;
  minLength?: number;
  describedBy?: string;
  showLabel: string;
  hideLabel: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className="h-11 pr-11"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-pressed={visible}
        aria-label={visible ? hideLabel : showLabel}
        className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function LoginForm() {
  const t = useTranslations("auth");
  const isFr = /mot de passe|courriel|connexion/i.test(t("login.password"));
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo") || "";
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResponse, fd: FormData) => {
      const res = await login(fd);
      // If login returns (not redirected), refresh to update UI state.
      if (res.success) router.refresh();
      return res;
    },
    initialState
  );

  return (
    <FormCard title={t("login.title")}>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div className="space-y-1.5">
          <Label htmlFor="email">{t("login.email")}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t("login.emailPlaceholder")}
            className="h-11"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{t("login.password")}</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder={t("login.passwordPlaceholder")}
            showLabel={isFr ? "Afficher le mot de passe" : "Show password"}
            hideLabel={isFr ? "Masquer le mot de passe" : "Hide password"}
          />
        </div>
        {!state.success && state.error && <FieldError message={state.error} />}
        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? t("login.submitting") : t("login.submit")}
        </Button>
        <div className="flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
          <Link
            href="/forgot-password"
            className="inline-flex min-h-10 items-center hover:text-foreground"
          >
            {t("login.forgotPassword")}
          </Link>
          <span>
            {t("login.noAccount")}{" "}
            <Link
              href="/register"
              className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:text-primary/80"
            >
              {t("login.register")}
            </Link>
          </span>
        </div>
      </form>
    </FormCard>
  );
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const isFr = /mot de passe|courriel|inscription/i.test(
    t("register.password")
  );
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResponse, fd: FormData) => register(fd),
    initialState
  );

  return (
    <FormCard title={t("register.title")}>
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="full_name">{t("register.fullName")}</Label>
          <Input
            id="full_name"
            name="full_name"
            required
            autoComplete="name"
            placeholder={t("register.fullNamePlaceholder")}
            className="h-11"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-email">{t("register.email")}</Label>
          <Input
            id="reg-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t("login.emailPlaceholder")}
            className="h-11"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-password">{t("register.password")}</Label>
          <PasswordInput
            id="reg-password"
            name="password"
            minLength={12}
            autoComplete="new-password"
            placeholder={t("register.passwordPlaceholder")}
            describedBy="reg-password-hint"
            showLabel={isFr ? "Afficher le mot de passe" : "Show password"}
            hideLabel={isFr ? "Masquer le mot de passe" : "Hide password"}
          />
          <p id="reg-password-hint" className="text-xs text-muted-foreground">
            {isFr ? "Minimum 12 caractères." : "Minimum 12 characters."}
          </p>
        </div>
        {state?.success ? (
          <p
            role="status"
            className="rounded-lg bg-primary/10 p-3 text-sm text-foreground"
          >
            {t("register.checkEmail")}
          </p>
        ) : (
          state?.error && <FieldError message={state.error} />
        )}
        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? t("register.submitting") : t("register.submit")}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {t("register.haveAccount")}{" "}
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:text-primary/80"
          >
            {t("register.signIn")}
          </Link>
        </p>
      </form>
    </FormCard>
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResponse, fd: FormData) => forgotPassword(fd),
    initialState
  );

  return (
    <FormCard title={t("forgot.title")}>
      <p className="mb-4 text-sm text-muted-foreground">
        {t("forgot.subtitle")}
      </p>
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">{t("forgot.email")}</Label>
          <Input
            id="forgot-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t("forgot.emailPlaceholder")}
            className="h-11"
          />
        </div>
        {state?.success ? (
          <p
            role="status"
            className="rounded-lg bg-primary/10 p-3 text-sm text-foreground"
          >
            {t("forgot.checkEmail")}
          </p>
        ) : (
          state?.error && <FieldError message={state.error} />
        )}
        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? t("forgot.submitting") : t("forgot.submit")}
        </Button>
        <p className="text-center text-xs">
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:text-primary/80"
          >
            {t("forgot.back")}
          </Link>
        </p>
      </form>
    </FormCard>
  );
}

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const isFr = /mot de passe|réinitialiser/i.test(t("reset.password"));
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResponse, fd: FormData) => resetPassword(fd),
    initialState
  );

  return (
    <FormCard title={t("reset.title")}>
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="new-password">{t("reset.password")}</Label>
          <PasswordInput
            id="new-password"
            name="password"
            minLength={12}
            autoComplete="new-password"
            placeholder={t("reset.passwordPlaceholder")}
            describedBy="reset-password-hint"
            showLabel={isFr ? "Afficher le mot de passe" : "Show password"}
            hideLabel={isFr ? "Masquer le mot de passe" : "Hide password"}
          />
          <p id="reset-password-hint" className="text-xs text-muted-foreground">
            {isFr ? "Minimum 12 caractères." : "Minimum 12 characters."}
          </p>
        </div>
        {state?.success ? (
          <p
            role="status"
            className="rounded-lg bg-primary/10 p-3 text-sm text-foreground"
          >
            {t("reset.success")}
          </p>
        ) : (
          state?.error && <FieldError message={state.error} />
        )}
        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? t("reset.submitting") : t("reset.submit")}
        </Button>
        <p className="text-center text-xs">
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:text-primary/80"
          >
            {t("reset.back")}
          </Link>
        </p>
      </form>
    </FormCard>
  );
}
