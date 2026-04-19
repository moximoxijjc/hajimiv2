import LandingHeader from "@/components/home/LandingHeader";
import HeroSection from "@/components/home/HeroSection";
import { FeaturesSection, StatsSection, UseCasesSection, TestimonialsSection, CTASection } from "@/components/home/ContentSections";
import FAQSection from "@/components/home/FAQSection";

export const runtime = "edge";
export default function LandingPage() {
  return (
    <div className="relative bg-background">
      <LandingHeader />
      <HeroSection />
      <StatsSection />
      <FeaturesSection />
      <UseCasesSection />
      <TestimonialsSection />
      <FAQSection />
      <CTASection />
    </div>
  );
}
