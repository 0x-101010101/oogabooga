'use client'

import { darkTheme, type Theme } from '@rainbow-me/rainbowkit'
import { merge } from 'lodash'
import { berachain } from 'viem/chains'
import { DEFAULT_CHAIN_ID } from '@/config/env'

const isBeraChain = (chainId: number) => chainId === berachain.id

export const theme = merge(darkTheme(), {
  colors: {
    accentColor: isBeraChain(DEFAULT_CHAIN_ID) ? '#FFD366' : '#0c9f88',
    accentColorForeground: isBeraChain(DEFAULT_CHAIN_ID)
      ? '#4D3B27'
      : '#ffffff',
    actionButtonBorder: isBeraChain(DEFAULT_CHAIN_ID) ? '#FFD366' : '#0c9f88',
    actionButtonBorderMobile: isBeraChain(DEFAULT_CHAIN_ID)
      ? '#FFD366'
      : '#0c9f88',
    closeButton: 'white',
    closeButtonBackground: 'transparent',
    modalBackdrop: 'rgba(0, 0, 0, 0.8)',
    modalBackground: '#141414',
    modalBorder: '#141414',
    modalTextSecondary: '#787878',
    profileAction: 'transparent',
    selectedOptionBorder: isBeraChain(DEFAULT_CHAIN_ID) ? '#FFD366' : '#0c9f88',
  },
  radii: {
    actionButton: '8px',
    connectButton: '8px',
    menuButton: '8px',
    modal: '8px',
    modalMobile: '8px',
  },
  fonts: {
    body: 'Rubik, sans-serif',
  },
} as Theme)
