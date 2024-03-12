'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { Input } from '@/components/Input/Input'
import { Router } from '@/components/Router/Router'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { useContractWrite } from 'wagmi'
import { useTrade as useApiTrade } from '@sushiswap/react-query'
import {
  Amount, ChainId, Native, Token
} from 'sushi'
import { abi } from '@/utils/routerAbi'
import { useUnit } from 'effector-react'

import {
  $swapperValue, fromInputChanged, swap
} from '@/store/swap/model'
import axios from 'axios'
import styles from './Swap.module.scss'

export function Swap() {
  const [isRotating, setIsRotating] = useState(false)
  const [amount, setAmount] = useState(0)
  const [dollarRate, setDollarRate] = useState(0)
  const swapperValue = useUnit($swapperValue)

  const {
    data: contractData,
    isLoading,
    isSuccess,
    write
  } = useContractWrite({
    address: '0xdCbA37c7fbBbc08ED35104bB54e89C37f5E53F74', // contract abi address
    abi,
    functionName: 'processRoute'
  })

  // const fromToken = Native.onChain(80085) // BERA

  const fromToken = new Token({
    chainId: ChainId.BERACHAIN,
    address: swapperValue.fromToken.address,
    decimals: 18
  })

  const toToken = new Token({
    chainId: ChainId.BERACHAIN,
    // address: '0x1E7a2161fBFcBb4d8ed9CF9B2Aef8873fB83Dd4E', // KODIAK
    address: swapperValue.toToken.address, // KODIAK
    decimals: 18
  })

  const { data: apiTradeData } = useApiTrade({
    chainId: ChainId.BERACHAIN,
    fromToken,
    toToken,
    amount: Amount.fromRawAmount<Token>(fromToken, !Number.isNaN(amount * 10 ** 18) ? BigInt(amount * 10 ** 18) : 0),
    recipient: '0x8675a1C67BD6e644155fC88a8E83Ee84A4a8a8f2', // berachain address
    slippagePercentage: '10',
    enabled: true,
    carbonOffset: false,
    onError: () => {
      console.error('xswap src swap api error')
    }
  })

  const handleSwapClick = () => {
    setIsRotating(true)
    swap()
    setAmount(Number(apiTradeData?.amountOut?.numerator / apiTradeData?.amountOut?.scale))
    setTimeout(() => setIsRotating(false), 400)
  }

  let args: any

  if (apiTradeData !== undefined && apiTradeData.writeArgs !== undefined) {
    args = [...apiTradeData.writeArgs.map((e) => e)]
  }

  useEffect(() => {
    axios.get(`https://router-production-c60d.up.railway.app/price/v1/80085/${fromToken.address}`)
      .then((response) => {
        setDollarRate(Number(response.data))
      })
      .catch((error) => {
        console.error(error)
      })
  }, [amount])

  useEffect(() => {
    console.log('dollarRate: ', dollarRate)
  }, [dollarRate])

  const amountIn = amount
  const amountOut = Number(apiTradeData?.amountOut?.numerator / apiTradeData?.amountOut?.scale)

  const amountInDollarsIn = Number((amount * dollarRate).toFixed(2))
  const amountInDollarsOut = Number((Number(apiTradeData?.amountOut?.numerator / apiTradeData?.amountOut?.scale) * dollarRate).toFixed(2))

  return (
    <div className={styles.root}>
      <div className={styles.titleContainer}>
        <span className={styles.title}>Swap</span>
        {/* <span className={styles.underTitle}> */}
        {/*   Ooga Booga Crypto Index Exchange */}
        {/* </span> */}
      </div>
      <div className={styles.swapper}>

        <div className={styles.inputsContainer}>
          <Input
            type={SwapperTypes.Transfer}
            token={swapperValue.fromToken}
            amount={Number.isNaN(amount) ? 0 : amount}
            amountInDollars={Number.isNaN(amountInDollarsIn) ? 0 : amountInDollarsIn}
            onChange={(e) => {
              setAmount(parseInt(e.target.value, 10))
            }}
          />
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
          <Input
            type={SwapperTypes.Receive}
            token={swapperValue.toToken}
            amount={Number.isNaN(amountOut) ? 0 : amountOut}
            amountInDollars={Number.isNaN(amountInDollarsOut) ? 0 : amountInDollarsOut}
          />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Slippage tolerance</span>
                <span className={styles.value}>1.00%</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span className={styles.value}>{apiTradeData?.gasSpentUsd !== undefined ? `$${apiTradeData.gasSpentUsd}` : '-'}</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Min amount out</span>
                <span className={styles.value}>
                  {apiTradeData?.minAmountOut !== undefined ? `$ ${Number(apiTradeData?.minAmountOut?.numerator / apiTradeData?.minAmountOut?.scale)}` : '-'}
                </span>
              </div>

            </div>
            <button
              className={styles.swapButton}
              onClick={() => write({
                args,
                value: apiTradeData?.value
              })}
            >
              <span className={styles.swapButtonText}>
                Swap&nbsp;
                {swapperValue.fromToken.name}
              </span>
            </button>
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
