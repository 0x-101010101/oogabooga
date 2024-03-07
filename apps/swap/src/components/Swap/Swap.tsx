'use client'

import HoneyIcon from '@/assets/icons/honey.svg'
import SwapIcon from '@/assets/icons/swap.svg'
import WberaIcon from '@/assets/icons/wbera.svg'
import { Input } from '@/components/Input/Input'
import { Router } from '@/components/Router/Router'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useState } from 'react'

import { useTrade as useApiTrade } from '@sushiswap/react-query'
import { Amount, ChainId, Token } from 'sushi'
import styles from './Swap.module.scss'

export function Swap() {
  const [isRotating, setIsRotating] = useState(false)

  const fromToken = new Token({
    chainId: ChainId.BERACHAIN,
    address: '0x1E7a2161fBFcBb4d8ed9CF9B2Aef8873fB83Dd4E',
    decimals: 18
  })

  const toToken = new Token({
    chainId: ChainId.BERACHAIN,
    address: '0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B',
    decimals: 18
  })

  const amountToken = new Token({
    chainId: ChainId.BERACHAIN,
    address: '0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B',
    decimals: 18
  })

  const { data } = useApiTrade({
    chainId: ChainId.BERACHAIN,
    fromToken,
    toToken,
    amount: Amount.fromRawAmount<Token>(amountToken, '1000000000000000000000'),
    recipient: '0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B',
    slippagePercentage: '10',
    enabled: true,
    carbonOffset: false,
    onError: () => {
      console.error('xswap src swap api error')
    }
  })

  console.log('data:', data)

  const [swapperData, setSwapperData] = useState({
    transfer: {
      currency: 'HONEY',
      icon: HoneyIcon
    },
    receive: {
      currency: 'WBERA',
      icon: WberaIcon
    }
  })

  const handleSwapClick = () => {
    setIsRotating(true)
    setSwapperData((prevState) => ({
      transfer: prevState.receive,
      receive: prevState.transfer
    }))
    setTimeout(() => setIsRotating(false), 400)
  }

  return (
    <div className={styles.root}>
      <div className={styles.titleContainer}>
        <span className={styles.title}>Swap</span>
        <span className={styles.underTitle}>
          Ooga Booga Crypto Index Exchange
        </span>
        <div className={styles.inputsContainer}>
          <Input type={SwapperTypes.Transfer} {...swapperData.transfer} />
          <div
            className={styles.swapContainer}
            onClick={handleSwapClick}
          >
            <Image
              src={SwapIcon}
              height={24}
              width={24}
              alt="swap"
              className={
                isRotating
                  ? `${styles.swapIcon} ${styles.rotating}`
                  : styles.swapIcon
              }
            />
          </div>
          <Input type={SwapperTypes.Receive} {...swapperData.receive} />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Spillage tolerance</span>
                <span className={styles.value}>1.00%</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span className={styles.value}>$43.67</span>
              </div>
            </div>
            <div className={styles.swapButton}>
              <span className={styles.swapButtonText}>Swap HONEY</span>
            </div>
            <Router />
            <div className={styles.routeInfo}>
              Best price route costs - $0.69 in gas. This route optimizes your
              total output by considering
              split routes, multiple hops, and the
              gas cost of each step.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
