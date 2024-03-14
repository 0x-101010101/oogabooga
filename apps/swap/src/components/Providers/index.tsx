'use client'

import {
  RainbowKitProvider,
  connectorsForWallets
} from '@rainbow-me/rainbowkit'
import {
  argentWallet,
  coinbaseWallet,
  imTokenWallet,
  injectedWallet,
  ledgerWallet,
  metaMaskWallet,
  omniWallet,
  rainbowWallet,
  trustWallet,
  walletConnectWallet
} from '@rainbow-me/rainbowkit/wallets'
import { useMemo } from 'react'

import { ParticleNetwork } from '@particle-network/auth'
import { particleWallet } from '@particle-network/rainbowkit-ext'

import '@rainbow-me/rainbowkit/styles.css'
// import './App.css'

import { defineChain } from 'viem'
import { WagmiConfig, configureChains, createConfig } from 'wagmi'
// eslint-disable-next-line object-curly-newline
import { publicProvider } from 'wagmi/providers/public'
<<<<<<< HEAD:apps/swap/src/components/Providers/index.tsx
=======
import { QueryClientProvider } from '@/components/providers/query-client-provider'
import { SelectTokenModal } from '@/components/modals/SelectTokenModal/SelectTokenModal'
import { HomeMobileMenuModal } from '@/components/modals/HomeMobileMenuModal/HomeMobileMenuModal'
import { isMobile } from '@/utils/isMobile'
>>>>>>> 42660e3e2 (remove metamask on mobile):apps/swap/src/components/providers/index.tsx

type Props = {
  children: React.ReactNode
}

export const berachainTestnet = /* #__PURE__ */ defineChain({
  id: 80085,
  name: 'Berachain Artio',
  nativeCurrency: {
    decimals: 18,
    name: 'BERA',
    symbol: 'BERA'
  },
  rpcUrls: {
    default: { http: ['https://artio.rpc.berachain.com'] },
    public: { http: ['https://artio.rpc.berachain.com'] }
  },
  blockExplorers: {
    default: {
      name: 'Berachain',
      url: 'https://artio.beratrail.io'
    }
  },
  contracts: {
    // TODO: replace with beranames
    // ensRegistry: {
    //   address: ''
    // },
    // TODO: replace with beranames
    // ensUniversalResolver: {
    //   address: '',
    //   blockCreated: 16773775
    // },
    multicall3: {
      address: '0x9d1dB8253105b007DDDE65Ce262f701814B91125'
    }
  },
  testnet: true,
  network: 'Berachain'
})

export default function Providers({ children }: Props) {
  const particle = useMemo(
    () =>
      new ParticleNetwork({
        projectId: process.env.NEXT_PUBLIC_PARTICLE_PROJECT_ID as string,
        clientKey: process.env.NEXT_PUBLIC_CLIENT_KEY as string,
        appId: process.env.NEXT_PUBLIC_APP_ID as string,
        chainId: 80085,
        wallet: { displayWalletEntry: true }
      }),
    []
  )

  const { chains, publicClient, webSocketPublicClient } = configureChains(
    [berachainTestnet],
    [publicProvider()]
  )

  const commonOptions = {
    chains,
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID as string
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const popularWallets = useMemo(
    () => {
      const wallets = [
        particleWallet({ chains, authType: 'google' }),
        particleWallet({ chains, authType: 'facebook' }),
        particleWallet({ chains, authType: 'apple' }),
        particleWallet({ chains }),
        injectedWallet(commonOptions),
        rainbowWallet(commonOptions),
        coinbaseWallet({ appName: 'RainbowKit demo', ...commonOptions }),
        walletConnectWallet(commonOptions)
      ]
<<<<<<< HEAD:apps/swap/src/components/Providers/index.tsx
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
=======

      if (!isMobile()) wallets.push(metaMaskWallet(commonOptions))

      return {
        groupName: 'Popular',
        wallets
      }
    }, // eslint-disable-next-line react-hooks/exhaustive-deps
>>>>>>> 42660e3e2 (remove metamask on mobile):apps/swap/src/components/providers/index.tsx
    [particle]
  )

  const connectors = connectorsForWallets([
    popularWallets,
    {
      groupName: 'Other',
      wallets: [
        argentWallet(commonOptions),
        trustWallet(commonOptions),
        omniWallet(commonOptions),
        imTokenWallet(commonOptions),
        ledgerWallet(commonOptions)
      ]
    }
  ])

  const wagmiClient = createConfig({
    autoConnect: true,
    connectors,
    publicClient,
    webSocketPublicClient
  })

  return (
    <WagmiConfig config={wagmiClient}>
      <RainbowKitProvider chains={chains}>{children}</RainbowKitProvider>
    </WagmiConfig>
  )
}
