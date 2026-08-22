import type { Metadata } from "next";
import { LandingNav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { Workflow } from "@/components/landing/workflow";
import { Cta } from "@/components/landing/cta";
import { LandingFooter } from "@/components/landing/footer";

export const metadata: Metadata = {
  title: "PulseChat — real-time messaging, done right",
  description:
    "PulseChat is a fast, focused 1:1 and group messaging app: instant delivery, clear read state, and zero clutter.",
};

// Fully static server component — no client JS required to render the
// above-the-fold content, only the small PulseDemo island hydrates.
export default function LandingPage() {
  return (
    <main className="bg-background">
      <LandingNav />
      <Hero />
      <Workflow />
      <FeatureGrid />
      <Cta />
      <LandingFooter />
    </main>
  );
}
