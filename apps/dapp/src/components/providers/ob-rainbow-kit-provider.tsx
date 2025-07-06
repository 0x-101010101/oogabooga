'use client'

import type React from 'react'
import '@rainbow-me/rainbowkit/styles.css'
import { RainbowKitProvider } from '@rainbow-me/rainbowkit'
import WalletAvatar from '@/components/wallet-avatar/wallet-avatar'
import { theme } from '@/style/rainbowkit-theme'
import '@rainbow-me/rainbowkit/styles.css'

const ObRainbowKitProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <RainbowKitProvider theme={theme} modalSize="compact" avatar={WalletAvatar}>
      {children}
    </RainbowKitProvider>
  )
}

export default ObRainbowKitProvider
