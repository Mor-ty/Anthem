import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Ecosystem } from "@/features/landing/ecosystem";
import { FeaturedArtists } from "@/features/landing/featured-artists";
import { FinalCta } from "@/features/landing/final-cta";
import { Hero } from "@/features/landing/hero";
import { Why } from "@/features/landing/why";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Ecosystem />
        <FeaturedArtists />
        <Why />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
