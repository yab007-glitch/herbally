import { cn } from "@/lib/utils";

export type EmptyIllustrationVariant =
  | "herbs"
  | "search"
  | "chat"
  | "medications"
  | "calculator"
  | "surgery"
  | "not-found"
  | "default";

interface ApothecaryEmptyIllustrationProps {
  variant?: EmptyIllustrationVariant;
  className?: string;
}

/**
 * Custom botanical-glass vector illustration for empty states, dose placeholder
 * cards, surgical washout empty views, and 404 recovery screens. Strictly
 * decorative (`aria-hidden`) and zero-CLS with fixed aspect viewBox.
 */
export function ApothecaryEmptyIllustration({
  variant = "default",
  className,
}: ApothecaryEmptyIllustrationProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative mx-auto flex size-24 items-center justify-center",
        className
      )}
    >
      <span className="aura-breathe absolute inset-2 rounded-full bg-primary/14 blur-md dark:bg-primary/22" />
      <svg
        viewBox="0 0 120 100"
        fill="none"
        className="relative size-full text-primary"
      >
        {/* Frosted glass plate rings */}
        <circle
          cx="60"
          cy="50"
          r="38"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <circle
          cx="60"
          cy="50"
          r="29"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {variant === "calculator" ? (
          <>
            {/* Graduated apothecary vessel */}
            <path
              d="M49 26H71M53 26V40L40 65C38.5 68 40.7 72 44.2 72H75.8C79.3 72 81.5 68 80 65L67 40V26"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="svg-draw"
            />
            <path
              d="M45 58C52 54 68 62 75 58"
              stroke="currentColor"
              strokeOpacity="0.7"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <circle cx="54" cy="49" r="1.75" fill="currentColor" />
            <circle cx="63" cy="64" r="2" fill="currentColor" />
          </>
        ) : variant === "surgery" ? (
          <>
            {/* Surgical clipboard + botanical leaf mark */}
            <rect
              x="40"
              y="26"
              width="40"
              height="50"
              rx="6"
              stroke="currentColor"
              strokeWidth="2"
              className="svg-draw"
            />
            <path
              d="M52 26V23C52 21.3 53.3 20 55 20H65C66.7 20 68 21.3 68 23V26"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M50 43H70M50 53H66M50 63H60"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M66 64C67.5 57.5 72 53.5 77 52C75.5 58.5 71 62.5 66 64Z"
              fill="currentColor"
              fillOpacity="0.2"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </>
        ) : variant === "not-found" ? (
          <>
            {/* Botanical compass + drifting leaf */}
            <circle
              cx="60"
              cy="50"
              r="21"
              stroke="currentColor"
              strokeWidth="2"
              className="svg-draw"
            />
            <path
              d="M60 29V34M60 66V71M39 50H44M76 50H81"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d="M53 57L57 44L70 40L66 53L53 57Z"
              fill="currentColor"
              fillOpacity="0.18"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </>
        ) : variant === "search" ? (
          <>
            <circle
              cx="56"
              cy="46"
              r="16"
              stroke="currentColor"
              strokeWidth="2.1"
              className="svg-draw"
            />
            <path
              d="M68 58L79 69"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M50 52C51.5 45.5 55.5 41.5 62 40C60.5 46.5 56.5 50.5 50 52Z"
              fill="currentColor"
              fillOpacity="0.18"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </>
        ) : variant === "medications" ? (
          <>
            <rect
              x="41"
              y="42"
              width="38"
              height="16"
              rx="8"
              transform="rotate(-32 60 50)"
              stroke="currentColor"
              strokeWidth="2.1"
              className="svg-draw"
            />
            <path
              d="M55 43L65 57"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Pressed botanical leaf specimen */}
            <path
              d="M44 68C46 50 56 36 76 30C72 50 62 62 44 68Z"
              fill="currentColor"
              fillOpacity="0.16"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="svg-draw"
            />
            <path
              d="M44 68C54 57 64 45 76 30"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path
              d="M56 55L66 53M61 48L59 38"
              stroke="currentColor"
              strokeOpacity="0.7"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Refined orbital leaf emblem for the Virtual Herbalist header.
 */
export function BotanicalAiEmblem({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/14 text-primary ring-1 ring-primary/25 shadow-[0_0_24px_-4px_var(--glass-glow)]",
        className
      )}
    >
      <span className="aura-breathe absolute inset-0 rounded-2xl bg-primary/20 blur-sm" />
      <svg viewBox="0 0 36 36" fill="none" className="relative size-7">
        <circle
          cx="18"
          cy="18"
          r="14"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="3 4"
        />
        <path
          d="M11 24C12.5 16.5 17 12 24.5 10.5C23 18 18.5 22.5 11 24Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 24C15.5 19.5 19.5 15.5 24.5 10.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="25.5" cy="9.5" r="2" fill="currentColor" />
      </svg>
    </div>
  );
}
