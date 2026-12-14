"use client";

import { useState, type RefObject } from "react";
import { AlertCircle, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

interface ChatComposerProps {
  input: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isLoading: boolean;
  isRestoring: boolean;
  isDeleting: boolean;
  hasSentMessage: boolean;
  messageCount: number;
  saveStatus: "idle" | "saving" | "saved" | "failed";
  deleteError: boolean;
  isAuthenticated?: boolean;
  saveChatOptIn?: boolean;
  onToggleSaveChat?: () => void;
  onInputChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSubmit: (e: React.FormEvent) => void;
  onStop: () => void;
  onClear: () => void;
  onRetrySave: () => void;
}

export function ChatComposer({
  input,
  inputRef,
  isLoading,
  isRestoring,
  isDeleting,
  hasSentMessage,
  messageCount,
  saveStatus,
  deleteError,
  isAuthenticated = false,
  saveChatOptIn = false,
  onToggleSaveChat,
  onInputChange,
  onKeyDown,
  onSubmit,
  onStop,
  onClear,
  onRetrySave,
}: ChatComposerProps) {
  const t = useTranslations();
  const fr = useLocale() === "fr";
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <>
      <div className="shrink-0 border-t border-border/60 bg-secondary/30 px-4 py-2 text-center">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <AlertCircle
            className="mr-1 -mt-0.5 inline size-3 text-primary"
            aria-hidden="true"
          />
          {t("pharmacist.disclaimer")} {t("common.citationsDisclaimer")} ·{" "}
          {fr
            ? "Ne saisissez aucun identifiant personnel (transmis sans nom ni courriel à Ollama Cloud)."
            : "Do not enter personal identifiers (relayed without name/email to Ollama Cloud)."}
        </p>
      </div>

      <div className="shrink-0 border-t border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-3.5">
        <form
          onSubmit={onSubmit}
          className="mx-auto flex max-w-2xl items-end gap-2.5"
        >
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={t("pharmacist.placeholder")}
              className="scrollbar-hide block min-h-11 w-full resize-none overflow-y-auto rounded-xl border border-input bg-background px-4 py-2.5 text-sm leading-6 text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              rows={1}
              disabled={isLoading || isRestoring || isDeleting}
              aria-label={t("common.chatInputlabel")}
            />
          </div>
          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive transition-colors hover:bg-destructive/25"
              aria-label={t("common.stopGeneratingLabel")}
            >
              <div className="size-3 rounded-sm bg-destructive" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || isRestoring || isDeleting}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-45"
              aria-label={t("common.sendMessageLabel")}
            >
              <Send className="size-4" aria-hidden="true" />
            </button>
          )}
        </form>

        {hasSentMessage && (
          <div className="mt-2 mx-auto max-w-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (messageCount > 0 && !confirmClear) {
                      setConfirmClear(true);
                      return;
                    }
                    setConfirmClear(false);
                    onClear();
                  }}
                  disabled={isDeleting || isRestoring}
                  className="inline-flex min-h-11 items-center rounded-md px-2 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 sm:min-h-9"
                >
                  {isDeleting
                    ? t("common.clearing")
                    : confirmClear && messageCount > 0
                      ? fr
                        ? "Confirmer l'effacement ?"
                        : "Confirm clear?"
                      : t("common.clearConversation")}
                </button>
                {confirmClear && messageCount > 0 && !isDeleting && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="inline-flex min-h-11 items-center rounded-md px-2 text-xs text-muted-foreground hover:text-foreground sm:min-h-9"
                  >
                    {fr ? "Annuler" : "Cancel"}
                  </button>
                )}
              </div>
              <span
                role="status"
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                {saveStatus === "saving" ? (
                  t("common.saving")
                ) : saveStatus === "saved" ? (
                  t("common.saved")
                ) : saveStatus === "failed" ? (
                  <button
                    type="button"
                    onClick={onRetrySave}
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    {t("common.saveFailed")}
                  </button>
                ) : (
                  ""
                )}
              </span>
            </div>
            {deleteError && (
              <p
                role="alert"
                className="mt-1 text-[10px] text-destructive text-right"
              >
                {t("common.deleteFailed")}
              </p>
            )}
          </div>
        )}
        {!isAuthenticated && onToggleSaveChat && (
          <div className="mx-auto mt-2 flex max-w-2xl flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <button
              type="button"
              role="switch"
              aria-checked={saveChatOptIn}
              onClick={onToggleSaveChat}
              className={
                saveChatOptIn
                  ? "inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 font-medium text-foreground transition-colors hover:bg-primary/15"
                  : "glass-pill inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-muted-foreground transition-colors hover:text-foreground"
              }
            >
              <span>
                {fr
                  ? saveChatOptIn
                    ? "Enregistrer la discussion (30 j) : Activé"
                    : "Enregistrer la discussion (30 j) : Désactivé"
                  : saveChatOptIn
                    ? "Save chat history (30d): On"
                    : "Save chat history (30d): Off"}
              </span>
            </button>
            <span>
              {saveChatOptIn
                ? fr
                  ? "Historique invité purgé après 30 jours."
                  : "Guest history auto-purged after 30 days."
                : fr
                  ? "Mode éphémère par défaut (rien n'est conservé en base)."
                  : "Private by default (not saved to database)."}
            </span>
          </div>
        )}
        <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
          {t("pharmacist.privacyNotice")}
        </p>
      </div>

      {messageCount >= 3 && (
        <div className="shrink-0 border-t border-primary/10 bg-primary/5 px-4 py-1.5 text-center">
          <p className="text-[10px] text-muted-foreground">
            {t("donate.promptAfterUse")}{" "}
            <Link
              href="/donate"
              className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
            >
              {t("donate.promptLink")}
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
