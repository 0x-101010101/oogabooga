'use client'

import {
  RainbowKitProvider,
  connectorsForWallets, lightTheme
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
import Close from '@/assets/icons/cross.svg'
import '@rainbow-me/rainbowkit/styles.css'

import { createPublicClient, defineChain, http } from 'viem'
import { WagmiConfig, configureChains, createConfig } from 'wagmi'
import { publicProvider } from 'wagmi/providers/public'

import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import { QueryClientProvider } from '@/components/providers/query-client-provider'
import { SelectTokenModal } from '@/components/modals/SelectTokenModal/SelectTokenModal'
import { HomeMobileMenuModal } from '@/components/modals/HomeMobileMenuModal/HomeMobileMenuModal'
import { RoutesChartModal } from '@/components/modals/RoutesChartModal/RoutesChartModal'

import styles from '@/styles/toast.module.scss'
import Image from 'next/image'
import { Confetti } from '@/components/Confetti/Confetti'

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

export const publicClient = createPublicClient({
  chain: berachainTestnet,
  transport: http()
})

// TODO: Maxim use this to get the gas fees, just pass the same params as to write contract and put this line in Swap.tsx
// publicClient.estimateContractGas()

export default function Providers({ children }: Props) {
  const particle = useMemo(() => new ParticleNetwork({
    projectId: process.env.NEXT_PUBLIC_PARTICLE_PROJECT_ID as string,
    clientKey: process.env.NEXT_PUBLIC_CLIENT_KEY as string,
    appId: process.env.NEXT_PUBLIC_APP_ID as string,

    chainId: 80085,
    wallet: { displayWalletEntry: true }
  }), [])

  const { chains, publicClient, webSocketPublicClient } = configureChains(
    [berachainTestnet],
    [publicProvider()]
  )

  const commonOptions = { chains, projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID as string }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const popularWallets = useMemo(
    () => ({
      groupName: 'Popular',
      wallets: [
        metaMaskWallet(commonOptions),
        walletConnectWallet(commonOptions),
        rainbowWallet(commonOptions),
        coinbaseWallet({ appName: 'RainbowKit demo', ...commonOptions }),
        particleWallet({ chains }),
        injectedWallet(commonOptions),
        particleWallet({ chains, authType: 'google' }),
        particleWallet({ chains, authType: 'facebook' }),
        particleWallet({ chains, authType: 'apple' })
      ]
    }), // eslint-disable-next-line react-hooks/exhaustive-deps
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
  wagmiClient

  return (
    <QueryClientProvider>
      <WagmiConfig config={wagmiClient}>
        <RainbowKitProvider
          chains={chains}
          theme={lightTheme({
            borderRadius: 'small',
            accentColor: '#6E4A1B',
            overlayBlur: 'small'
          })}
        >
          {children}
          {/* Modals */}
          <SelectTokenModal />
          <ToastContainer
            autoClose={3000}
            progressClassName={styles.progress}
            toastClassName={styles.toast}
            closeButton={<Image className={styles.close} src={Close} alt="x" width={16} height={16} />}
          />
          <HomeMobileMenuModal />
          <RoutesChartModal />
          {/*  Confetti */}
          <Confetti />
        </RainbowKitProvider>
      </WagmiConfig>
    </QueryClientProvider>
  )
}
