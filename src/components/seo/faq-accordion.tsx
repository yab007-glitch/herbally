import { ChevronDown } from "lucide-react";
import { FAQSchema } from "./faq-schema";

export interface FaqAccordionItem {
  question: string;
  answer: string;
}

interface FaqSectionWithSchemaProps {
  items: readonly FaqAccordionItem[];
  locale: string;
  headingId: string;
  heading?: string;
  className?: string;
}

/**
 * Visible FAQ accordion paired with matching `FAQPage` JSON-LD so structured
 * data and on-page text stay 1:1 synchronized across guides, tools, and hubs.
 */
export function FaqSectionWithSchema({
  items,
  locale,
  headingId,
  heading,
  className = "pt-2 no-print",
}: FaqSectionWithSchemaProps) {
  if (items.length === 0) return null;
  const resolvedHeading =
    heading ??
    (locale === "fr" ? "Questions fréquentes" : "Frequently asked questions");

  return (
    <section aria-labelledby={headingId} className={className}>
      <FAQSchema items={[...items]} />
      <h2
        id={headingId}
        className="mb-3 font-serif text-xl font-medium text-foreground"
      >
        {resolvedHeading}
      </h2>
      <div className="herbarium-card divide-y divide-border/70">
        {items.map((faq) => (
          <details key={faq.question} className="group px-5 py-3.5">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <ChevronDown
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
