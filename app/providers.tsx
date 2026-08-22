"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/lib/auth/auth-provider";
import { SocketProvider } from "@/lib/socket/socket-provider";
import { RealtimeBridge } from "@/lib/socket/realtime-bridge";

function SocketBridge({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  return (
    <SocketProvider token={token}>
      {token && <RealtimeBridge />}
      {children}
    </SocketProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            // Realtime + the explicit reconnect resync in RealtimeBridge keep
            // things fresh, so retries only need to cover transient network
            // blips — never retry a 4xx (auth/validation), it won't resolve itself.
            retry: (failureCount, error) => {
              const status = (error as { status?: number } | undefined)?.status;
              if (status !== undefined && status >= 400 && status < 500) return false;
              return failureCount < 2;
            },
          },
          mutations: {
            retry: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketBridge>
          {children}
          <Toaster theme="dark" position="top-center" richColors closeButton />
        </SocketBridge>
      </AuthProvider>
    </QueryClientProvider>
  );
}
