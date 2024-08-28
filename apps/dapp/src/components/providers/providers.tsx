"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { PostHogProvider } from "posthog-js/react";
import posthog from "posthog-js";
import AppDataFetcher from "@/components/app-data-fetcher/app-data-fetcher";
import { CONFIG, POSTHOG_KEY, WALLET_CONNECT_PROJECT_ID } from "@/config/env";
import { SwapFormProvider } from "@/components/providers/swap-form-provider";
import ObRainbowKitProvider from "@/components/providers/ob-rainbow-kit-provider";
import { berachainTestnetbArtio } from "viem/chains";

export const config = getDefaultConfig({
  appName: "Ooga Booga",
  projectId: WALLET_CONNECT_PROJECT_ID || "",
  chains: [berachainTestnetbArtio],
  ssr: true,
});

const queryClient = new QueryClient();

if (typeof window !== "undefined") {
  posthog.init(POSTHOG_KEY, {
    person_profiles: "identified_only",
    api_host: "/ingest",
    ui_host: CONFIG.POSTHOG_HOST,
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AppDataFetcher>
          <PostHogProvider client={posthog}>
            <ObRainbowKitProvider>
              <SwapFormProvider>{children}</SwapFormProvider>
            </ObRainbowKitProvider>
          </PostHogProvider>
        </AppDataFetcher>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
