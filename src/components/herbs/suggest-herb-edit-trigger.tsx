"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const LazySuggestHerbEditSheet = dynamic(
  () =>
    import("./suggest-herb-edit-sheet").then((mod) => mod.SuggestHerbEditSheet),
  { ssr: false }
);

function getSuggestEditServerSnapshot(): boolean {
  return false;
}

function getSuggestEditSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("suggestEdit") === "1";
}

function subscribePopstate(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

/**
 * Lightweight client trigger for the SuggestHerbEditSheet drawer so `@base-ui/react/dialog`,
 * form controls, and LinkedIn SSO state stay off `/herbs/[slug]` initial JS until clicked
 * (or until `?suggestEdit=1` is present in the URL after OAuth redirect).
 */
export function SuggestHerbEditTrigger({
  herbSlug,
  herbName,
}: {
  herbSlug: string;
  herbName: string;
}) {
  const fr = useLocale() === "fr";
  const [clicked, setClicked] = useState(false);
  const urlRequestedOpen = useSyncExternalStore(
    subscribePopstate,
    getSuggestEditSnapshot,
    getSuggestEditServerSnapshot
  );

  if (clicked || urlRequestedOpen) {
    return (
      <LazySuggestHerbEditSheet
        herbSlug={herbSlug}
        herbName={herbName}
        initialOpen={clicked}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setClicked(true)}
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "min-h-10 rounded-full px-4"
      )}
    >
      <Pencil className="mr-1.5 size-3.5" aria-hidden="true" />
      {fr ? "Suggérer une modification" : "Suggest an edit"}
    </button>
  );
}
