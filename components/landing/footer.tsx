import { MessageCircle } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-border py-10">
      <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={2.5} />
          </div>
          <span className="font-display font-semibold text-foreground">PulseChat</span>
        </div>
        <p>Built as a take-home submission — not an affiliated or commercial product.</p>
      </div>
    </footer>
  );
}
