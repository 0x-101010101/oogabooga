"use client";

import React from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { theme } from "@/style/rainbowkit-theme";
import WalletAvatar from "@/components/wallet-avatar/wallet-avatar";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";

const ObRainbowKitProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <RainbowKitProvider theme={theme} modalSize="compact" avatar={WalletAvatar}>
      {children}
    </RainbowKitProvider>
  );
};

export default ObRainbowKitProvider;
