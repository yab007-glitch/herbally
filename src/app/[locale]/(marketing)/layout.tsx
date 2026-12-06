import { UnifiedNavbar } from "@/components/layout/unified-navbar";
import { AmbientGlassCanvas } from "@/components/layout/ambient-glass-canvas";
import { FDADisclaimerBanner } from "@/components/layout/fda-disclaimer-banner";
import { UnifiedMobileBar } from "@/components/layout/unified-mobile-bar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { DeferredFloatingChat } from "@/components/layout/deferred-floating-chat";
import { AdConsent } from "@/components/ads/ad-consent";
import { BackToTop } from "@/components/shared/back-to-top";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col pb-bottom-nav">
      <AmbientGlassCanvas />
      <FDADisclaimerBanner />
      <UnifiedNavbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <MarketingFooter />
      <AdConsent />
      <UnifiedMobileBar />
      <DeferredFloatingChat />
      <BackToTop />
    </div>
  );
}
