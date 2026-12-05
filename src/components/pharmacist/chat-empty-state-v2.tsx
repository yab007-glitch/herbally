"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface ChatEmptyStateV2Props {
  onSendMessage: (text: string) => void;
}

/**
 * The assistant speaks first.
 *
 * This is the first thing a visitor sees on /herbalist, so it does three jobs
 * in two sentences: say what HerbAlly actually does (checks herbs against the
 * medications you take, with the evidence behind each answer), ask one
 * question, and offer three tappable ways in for people who don't want to type.
 *
 * It is deliberately scripted, not generated. A model call on page load would
 * cost money for every visitor who bounces, arrive behind a spinner, and say
 * something different every time — and the opening line is the one piece of
 * copy that most needs to be exact. The model takes over the moment the person
 * replies.
 *
 * The three chips are not decoration: each one either teaches a capability or
 * starts a real check. Nothing here asks about symptoms — a bot that invites
 * symptom descriptions is inviting people to expect a diagnosis.
 */
export function ChatEmptyStateV2({ onSendMessage }: ChatEmptyStateV2Props) {
  const t = useTranslations();

  // Each chip sends the prompt in the visitor's language. The previous version
  // hardcoded English prompts, so a French visitor tapping a chip started an
  // English conversation.
  const quickReplies = [
    "quickCheckHerb",
    "quickInteractions",
    "quickCapabilities",
  ] as const;

  return (
    <div className="flex flex-col gap-5 py-2 sm:py-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/14 text-primary ring-1 ring-primary/25 shadow-[0_0_16px_-4px_var(--glass-glow)]">
          <Leaf className="size-4" aria-hidden="true" />
        </div>
        <div className="glass-card max-w-[88%] rounded-2xl rounded-tl-sm px-4 py-3.5 text-sm leading-relaxed text-foreground">
          <p>{t("herbalistPage.greeting.intro")}</p>
          <p className="mt-2 font-medium text-foreground">
            {t("herbalistPage.greeting.question")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pl-12">
        {quickReplies.map((key) => (
          <Button
            key={key}
            variant="outline"
            size="sm"
            onClick={() =>
              onSendMessage(t(`herbalistPage.greeting.${key}Prompt`))
            }
            className="glass-pill h-auto min-h-11 max-w-full shrink whitespace-normal rounded-full px-4 py-2 text-left text-xs font-medium leading-snug text-foreground hover:text-primary"
          >
            {t(`herbalistPage.greeting.${key}`)}
          </Button>
        ))}
      </div>

      <p className="pl-12 text-xs text-muted-foreground">
        <Link
          href="/herbs"
          className="underline underline-offset-4 hover:text-primary"
        >
          {t("herbalistPage.browseHerbs")}
        </Link>
        {" · "}
        <Link
          href="/calculator"
          className="underline underline-offset-4 hover:text-primary"
        >
          {t("nav.calculator")}
        </Link>
        {" · "}
        <Link
          href="/herb-drug-interactions"
          className="underline underline-offset-4 hover:text-primary"
        >
          {t("herbalistPage.learnInteractions")}
        </Link>
      </p>
    </div>
  );
}
