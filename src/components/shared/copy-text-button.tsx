"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyTextButtonProps {
  text?: string;
  /** Split local/domain email parts assembled client-side so Cloudflare Scrape Shield never rewrites SSR DOM nodes. */
  emailParts?: readonly [string, string];
  label: string;
  copiedLabel: string;
  className?: string;
  size?: "sm" | "default";
}

export function CopyTextButton({
  text,
  emailParts,
  label,
  copiedLabel,
  className,
  size = "sm",
}: CopyTextButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const value = emailParts
      ? `${emailParts[0]}@${emailParts[1]}`
      : (text ?? "");
    if (!value) return;

    let succeeded = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        succeeded = true;
      }
    } catch {
      succeeded = false;
    }

    if (!succeeded) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = value;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        succeeded = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        succeeded = false;
      }
    }

    if (succeeded) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          "glass-pill inline-flex items-center gap-1.5 rounded-full font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          size === "sm"
            ? "min-h-11 px-3.5 py-1.5 text-xs sm:min-h-9"
            : "min-h-11 px-4 py-2 text-sm",
          className
        )}
      >
        {copied ? (
          <Check
            className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
        ) : (
          <Copy
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <span>{copied ? copiedLabel : label}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </span>
  );
}
