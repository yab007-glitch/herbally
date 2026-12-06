import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { LucideIcon } from "lucide-react";
import {
  ApothecaryEmptyIllustration,
  type EmptyIllustrationVariant,
} from "@/components/graphics/apothecary-empty-illustration";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  variant?: EmptyIllustrationVariant;
  headingLevel?: "h2" | "h3";
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  className?: string;
}

export function EmptyState({
  icon: CustomIcon,
  title,
  description,
  variant = "default",
  headingLevel = "h2",
  action,
  className,
}: EmptyStateProps) {
  const Heading = headingLevel;

  return (
    <div
      className={cn(
        "herbarium-card flex flex-col items-center justify-center border-dashed border-[var(--glass-border-outer)] px-6 py-12 text-center",
        className
      )}
    >
      {CustomIcon ? (
        <div
          aria-hidden="true"
          className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25 shadow-[0_0_24px_-6px_var(--glass-glow)]"
        >
          <CustomIcon className="size-7" aria-hidden="true" />
        </div>
      ) : (
        <ApothecaryEmptyIllustration variant={variant} className="mb-4" />
      )}

      <Heading className="font-serif text-xl font-medium text-foreground">
        {title}
      </Heading>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>

      {action &&
        (action.href ? (
          <Link
            href={action.href}
            className={cn(
              buttonVariants({ size: "sm" }),
              "mt-5 min-h-11 rounded-full px-5"
            )}
          >
            {action.label}
          </Link>
        ) : (
          <Button
            onClick={action.onClick}
            className="mt-5 min-h-11 rounded-full px-5"
            size="sm"
          >
            {action.label}
          </Button>
        ))}
    </div>
  );
}
