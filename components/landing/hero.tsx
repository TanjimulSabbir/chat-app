import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PulseDemo } from "@/components/landing/pulse-demo";

export function Hero() {
  return (
    <section className="relative overflow-hidden global-container">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]" />

      <div className="container relative grid gap-14 py-20 md:grid-cols-2 md:items-center md:py-28">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            <Zap className="h-3 w-3 text-primary" /> Sub-second delivery, every message
          </span>
          <h1 className="mt-5 text-balance font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Every message,{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              felt the instant
            </span>{" "}
            it lands.
          </h1>
          <p className="mt-5 max-w-md text-balance text-base text-muted-foreground sm:text-lg">
            PulseChat is a focused messaging surface for 1:1 and group conversations — instant delivery, clear
            read state, and nothing in the way of the conversation itself.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/login">
                Start chatting <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#how-it-works">See how it works</a>
            </Button>
          </div>
        </div>

        <div className="animate-fade-up [animation-delay:150ms]">
          <PulseDemo />
        </div>
      </div>
    </section>
  );
}
