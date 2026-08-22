"use client";

import { useEffect, useState } from "react";
import { Check, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const SCRIPT: { from: "them" | "me"; text: string }[] = [
  { from: "them", text: "Hey — are we still on for the 4pm sync?" },
  { from: "me", text: "Yep, pulling up the notes now." },
  { from: "them", text: "Perfect, sending the deck over 📎" },
  { from: "me", text: "Got it, thanks!" },
];

const BAR_HEIGHTS = [40, 70, 30, 90, 55, 80, 35, 65, 45, 75, 50, 25];

export function PulseDemo() {
  const [visibleCount, setVisibleCount] = useState(1);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      while (!cancelled) {
        for (let i = 1; i < SCRIPT.length; i++) {
          await wait(1400);
          if (cancelled) return;
          setTyping(true);
          await wait(1100);
          if (cancelled) return;
          setTyping(false);
          setVisibleCount(i + 1);
        }
        await wait(2200);
        if (cancelled) return;
        setVisibleCount(1);
        await wait(600);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative">
      {/* Signature element: a live waveform standing in for the socket's message:new pulse */}
      <div className="mb-5 flex h-16 items-end justify-center gap-1.5" aria-hidden>
        {BAR_HEIGHTS.map((h, i) => (
          <span
            key={i}
            className="w-1.5 rounded-full bg-gradient-to-t from-primary/40 to-accent animate-pulse-bar"
            style={{ height: `${h}%`, animationDelay: `${i * 90}ms`, animationDuration: `${900 + (i % 4) * 140}ms` }}
          />
        ))}
      </div>

      <div className="mx-auto w-full max-w-sm rounded-2xl border border-border bg-surface/90 p-4 shadow-2xl shadow-black/40 backdrop-blur">
        <div className="mb-3 flex items-center gap-2 border-b border-border pb-3">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-accent" />
          <div>
            <p className="text-sm font-semibold">Design Sync</p>
            <p className="text-[11px] text-mint">● Online</p>
          </div>
        </div>

        <div className="flex min-h-[168px] flex-col justify-end gap-2">
          {SCRIPT.slice(0, visibleCount).map((m, i) => (
            <div key={i} className={cn("flex animate-fade-up", m.from === "me" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3 py-1.5 text-[13px] leading-snug",
                  m.from === "me" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-surface-2"
                )}
              >
                {m.text}
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-surface-2 px-3 py-2.5">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
          {visibleCount >= SCRIPT.length && !typing ? (
            <>
              Delivered <CheckCheck className="h-3 w-3 text-mint" />
            </>
          ) : (
            <>
              Sent <Check className="h-3 w-3" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
