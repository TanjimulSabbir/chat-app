"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { MessageCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api/auth";
import { useAuth } from "@/lib/auth/auth-provider";
import { ApiError } from "@/lib/api/client";

export function LoginForm() {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { signIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const mutation = useMutation({
    mutationFn: () => login({ phone: phone.trim(), name: name.trim() }),
    onSuccess: (res) => {
      signIn(res.token, res.user);
      router.push(searchParams.get("next") ?? "/chat");
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    },
  });

  const isValid = phone.trim().length >= 6 && name.trim().length >= 1;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (isValid) mutation.mutate();
      }}
      className="w-full max-w-sm space-y-6"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_0_0_6px_hsl(var(--primary)/0.12)]">
          <MessageCircle className="h-6 w-6" strokeWidth={2.5} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Welcome to PulseChat</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter your number and name — new numbers are registered automatically.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone number</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+1 555 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!isValid || mutation.isPending}>
        {mutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing you in…
          </>
        ) : (
          "Continue"
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        First time here? Using a new number creates your account automatically — no separate sign-up.
      </p>
    </form>
  );
}
