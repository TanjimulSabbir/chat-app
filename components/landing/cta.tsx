import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Cta() {
  return (
    <section className="global-container py-20 md:py-28">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface to-surface-2 px-8 py-16 text-center sm:px-16">
        <div className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/20 blur-[100px]" />
        <h2 className="relative text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Your next conversation is one tap away
        </h2>
        <p className="relative mx-auto mt-3 max-w-md text-muted-foreground">
          No downloads, no waiting on approval — sign in with your number and start talking.
        </p>
        <Button asChild size="lg" className="relative mt-8">
          <Link href="/login">
            Open PulseChat <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
