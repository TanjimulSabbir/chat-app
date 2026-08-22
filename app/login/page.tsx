import { Suspense } from "react";
import { LoginForm } from "@/components/login/login-form";

export const metadata = { title: "Sign in — PulseChat" };

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
