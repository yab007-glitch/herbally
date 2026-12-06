"use client";

import { useSearchParams } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface DonateStatusBannerProps {
  thankYouTitle: string;
  thankYouDesc: string;
  canceledTitle: string;
  canceledDesc: string;
}

export function DonateStatusBanner({
  thankYouTitle,
  thankYouDesc,
  canceledTitle,
  canceledDesc,
}: DonateStatusBannerProps) {
  const searchParams = useSearchParams();
  const success = searchParams.get("success") === "true";
  const canceled = searchParams.get("canceled") === "true";

  if (!success && !canceled) return null;

  return (
    <>
      {success && (
        <Card className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20">
          <CardContent className="flex items-center gap-4 py-6">
            <CheckCircle
              className="size-8 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100">
                {thankYouTitle}
              </h2>
              <p className="text-sm text-emerald-700 dark:text-emerald-300">
                {thankYouDesc}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      {canceled && (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20">
          <CardContent className="flex items-center gap-4 py-6">
            <XCircle
              className="size-8 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-lg font-semibold text-amber-900 dark:text-amber-100">
                {canceledTitle}
              </h2>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                {canceledDesc}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
