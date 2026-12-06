"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Check, Copy, Leaf, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Message } from "./chat-helpers";

type MarkdownComponent = ComponentType<{ children: string }>;
let loadedMarkdown: MarkdownComponent | null = null;
let markdownPromise: Promise<MarkdownComponent> | null = null;

export function preloadChatMarkdown(): Promise<MarkdownComponent> {
  if (!markdownPromise) {
    markdownPromise = import("./markdown-renderer").then((m) => {
      loadedMarkdown = m.ChatMarkdown;
      return m.ChatMarkdown;
    });
  }
  return markdownPromise;
}

function ChatMarkdown({ children }: { children: string }) {
  const [Renderer, setRenderer] = useState<MarkdownComponent | null>(
    () => loadedMarkdown
  );

  useEffect(() => {
    if (Renderer) return;
    let active = true;
    void preloadChatMarkdown().then((Comp) => {
      if (active) setRenderer(() => Comp);
    });
    return () => {
      active = false;
    };
  }, [Renderer]);

  if (Renderer) {
    return <Renderer>{children}</Renderer>;
  }
  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
      {children}
    </p>
  );
}

interface ChatMessageListProps {
  messages: Message[];
  isLoading: boolean;
  streamingContent: string;
  copiedId: string | null;
  followUpQuestions: string[];
  showFollowUps: boolean;
  onRetryFailed: () => void;
  onCopy: (text: string, id: string) => void;
  onFollowUp: (question: string) => void;
}

export function ChatMessageList({
  messages,
  isLoading,
  streamingContent,
  copiedId,
  followUpQuestions,
  showFollowUps,
  onRetryFailed,
  onCopy,
  onFollowUp,
}: ChatMessageListProps) {
  const t = useTranslations();
  const fr = useLocale() === "fr";

  return (
    <div className="mx-auto max-w-2xl space-y-1 px-4 py-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn(
            "flex gap-2 animate-message-in",
            message.role === "user" ? "justify-end" : "justify-start"
          )}
        >
          {message.role === "user" ? (
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary/10 px-4 py-2.5 text-sm leading-relaxed text-foreground">
              {message.content}
            </div>
          ) : (
            <div className="flex gap-2 max-w-[85%]">
              <div
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5"
              >
                <Leaf className="size-3" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                {message.isError ||
                message.content === t("pharmacist.error") ? (
                  <div
                    role="alert"
                    className="rounded-2xl rounded-bl-md border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive"
                  >
                    <div className="flex flex-col gap-2">
                      <p>{message.content}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onRetryFailed}
                        className="min-h-11 w-fit gap-1.5 text-xs sm:min-h-9"
                      >
                        <RotateCcw className="size-3" aria-hidden="true" />
                        {t("pharmacist.retry")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="group rounded-2xl rounded-bl-md glass-card px-4 py-2.5 text-sm leading-relaxed text-foreground">
                    <ChatMarkdown>{message.content}</ChatMarkdown>
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onCopy(message.content, message.id)}
                        className="inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-md px-2.5 py-1 text-xs text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:text-foreground hover:bg-muted/70"
                        aria-label={t("common.copyResponseLabel")}
                      >
                        {copiedId === message.id ? (
                          <>
                            <Check
                              className="size-3 text-emerald-600"
                              aria-hidden="true"
                            />
                            {t("common.copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" aria-hidden="true" />
                            {t("common.copy")}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {isLoading && streamingContent && (
        <div className="flex gap-2 animate-message-in">
          <div
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5"
          >
            <Leaf className="size-3" aria-hidden="true" />
          </div>
          <div className="max-w-[85%] rounded-2xl rounded-bl-md glass-card px-4 py-2.5 text-sm leading-relaxed text-foreground">
            <ChatMarkdown>{streamingContent}</ChatMarkdown>
            <span className="inline-block w-1.5 h-4 ml-0.5 bg-primary/60 animate-pulse rounded-sm align-middle" />
          </div>
        </div>
      )}

      {isLoading && !streamingContent && (
        <div className="flex gap-2 animate-message-in">
          <div
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5"
          >
            <Leaf className="size-3" aria-hidden="true" />
          </div>
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl rounded-bl-md glass-card px-4 py-2.5"
          >
            <span className="sr-only">
              {fr
                ? "L'Herboriste Virtuel prépare sa réponse…"
                : "Generating response…"}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce" />
              <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0.15s]" />
              <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0.3s]" />
            </div>
          </div>
        </div>
      )}

      {showFollowUps && followUpQuestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-2 animate-message-in">
          {followUpQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onFollowUp(q)}
              className="glass-pill min-h-11 rounded-full px-3.5 py-2 text-xs text-muted-foreground hover:text-primary transition-colors sm:min-h-9"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="h-2" />
    </div>
  );
}
