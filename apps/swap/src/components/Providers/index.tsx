'use client'

import {
  RainbowKitProvider,
  getDefaultConfig,
  lightTheme,
} from '@rainbow-me/rainbowkit'

import Close from '@/assets/icons/cross.svg'
import '@rainbow-me/rainbowkit/styles.css'

import { http } from 'viem'
import { WagmiProvider } from 'wagmi'

import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import { QueryClientProvider } from '@/components/Providers/query-client-provider'
import { HomeMobileMenuModal } from '@/components/modals/HomeMobileMenuModal/HomeMobileMenuModal'
import { RoutesChartModal } from '@/components/modals/RoutesChartModal/RoutesChartModal'
import { SelectTokenModal } from '@/components/modals/SelectTokenModal/SelectTokenModal'

import { Confetti } from '@/components/Confetti/Confetti'
import styles from '@/styles/toast.module.scss'
import Image from 'next/image'
import { berachainTestnet } from 'viem/chains'

type Props = {
  children: React.ReactNode
}

export default function Providers({ children }: Props) {
  const wagmiClient = getDefaultConfig({
    appName: 'Ooga Booga',
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!,
    chains: [berachainTestnet],
    ssr: true,
    transports: {
      [berachainTestnet.id]: http(),
    },
  })

  return (
    <WagmiProvider config={wagmiClient}>
      <QueryClientProvider>
        <RainbowKitProvider
          theme={lightTheme({
            borderRadius: 'small',
            accentColor: '#6E4A1B',
            overlayBlur: 'small',
          })}
        >
          {children}
          {/* Modals */}
          <SelectTokenModal />
          <ToastContainer
            autoClose={3000}
            progressClassName={styles.progress}
            toastClassName={styles.toast}
            closeButton={
              <Image
                className={styles.close}
                src={Close}
                alt="x"
                width={16}
                height={16}
              />
            }
          />
          <HomeMobileMenuModal />
          <RoutesChartModal />
          {/*  Confetti */}
          <Confetti />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
