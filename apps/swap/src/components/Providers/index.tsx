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

import { type Chain, defineChain } from 'viem'
import { WagmiConfig, configureChains, createConfig } from 'wagmi'
// eslint-disable-next-line object-curly-newline
import { mainnet } from 'wagmi/chains'
import { publicProvider } from 'wagmi/providers/public'

type Props = {
  children: React.ReactNode
}

// export const berachain = {
//   id: 80085,
//   name: 'Berachain Artio',
//   nativeCurrency: { name: 'BERA', symbol: 'BERA', decimals: 18 },
//   rpcUrls: {
//     default: { http: ['https://artio.rpc.berachain.com/'] },
//     public: { http: ['https://artio.rpc.berachain.com/'] }
//   },
//   blockExplorers: {
//     default: { name: 'Beratrail', url: 'https://artio.beratrail.io/' }
//   },
//   contracts: {
//     // TODO: replace with beranames
//     ensRegistry: {
//       address: '0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e'
//     },
//     // TODO: replace with beranames
//     ensUniversalResolver: {
//       address: '0xE4Acdd618deED4e6d2f03b9bf62dc6118FC9A4da',
//       blockCreated: 16773775
//     },
//     multicall3: {
//       address: '0x9d1dB8253105b007DDDE65Ce262f701814B91125'
//     }
//   }
// } as const satisfies Chain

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
    () => ({
      groupName: 'Popular',
      wallets: [
        particleWallet({ chains, authType: 'google' }),
        particleWallet({ chains, authType: 'facebook' }),
        particleWallet({ chains, authType: 'apple' }),
        particleWallet({ chains }),
        injectedWallet(commonOptions),
        rainbowWallet(commonOptions),
        coinbaseWallet({ appName: 'RainbowKit demo', ...commonOptions }),
        metaMaskWallet(commonOptions),
        walletConnectWallet(commonOptions)
      ]
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    autoConnect: false,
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
