"use client";

import { RouteErrorBoundary } from "@/components/shared/route-error-boundary";

export default function MarketingErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorBoundary
      titleKey="500.title"
      messageKey="500.message"
      error={error}
      reset={reset}
    />
  );
}
