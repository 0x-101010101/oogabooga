'use client'

import { type Theme, darkTheme } from '@rainbow-me/rainbowkit'
import { merge } from 'lodash'

export const theme = merge(darkTheme(), {
  colors: {
    accentColor: '#FFD366',
    accentColorForeground: '#4D3B27',
    actionButtonBorder: '#FFD366',
    actionButtonBorderMobile: '#FFD366',
    closeButton: 'white',
    closeButtonBackground: 'transparent',
    modalBackdrop: 'rgba(0, 0, 0, 0.8)',
    modalBackground: '#141414',
    modalBorder: '#141414',
    modalTextSecondary: '#787878',
    profileAction: 'transparent',
    selectedOptionBorder: '#FFD366',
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
