import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/features/landing/hero";
import { HowItWorks } from "@/features/landing/how-it-works";
import { Audiences } from "@/features/landing/audiences";
import { GigRescue } from "@/features/landing/gig-rescue";
import { CtaBand } from "@/features/landing/cta-band";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Audiences />
        <GigRescue />
        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
