import { MessageCircle } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-border py-10">
      <div className="global-container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={2.5} />
          </div>

          <span className="font-display font-semibold text-foreground">
            PulseChat
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 sm:items-end">
          <p>
            Designed & developed by{" "}
            <span className="font-medium text-foreground">
              Tanjimul Islam Sabbir
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}