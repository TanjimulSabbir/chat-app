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

export default function LandingPage() {
  return (
    <main className="bg-background mx-auto max-w-screen-2xl px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 flex min-h-screen w-full flex-col">
      <LandingNav />
      <Hero />
      <Workflow />
      <FeatureGrid />
      <Cta />
      <LandingFooter />
    </main>
  );
}
