'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { SwapInput } from '@/components/SwapInput/SwapInput'
import useTokenBalances from '@/hooks/useBalance'
import useBeraPrice from '@/hooks/useBeraPrice'
import useTokenPrices from '@/hooks/useTokenPrices'
import { setRoutesChartValue } from '@/store/routes-chart/model'
import { $swapperValue, swap } from '@/store/swap/model'
import { SwapGate } from '@/store/token-list/model'
import { SwapperTypes } from '@/types/swapper'
import { abi } from '@/utils/abi/routerAbi'
import { convertToDisplayFormat, getDynamicPrecision } from '@/utils/number'
import { useDebounce } from '@sushiswap/hooks'
import { UseTradeReturn, useTrade as useApiTrade } from '@sushiswap/react-query'
import { useGate, useUnit } from 'effector-react'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Amount, ChainId, Native, Token } from 'sushi'
import { PublicClient } from 'viem'
import { useAccount, useGasPrice, usePublicClient } from 'wagmi'
import { RoutesChart } from '../RoutesChart/RoutesChart'
import styles from './Swap.module.scss'

export function Swap() {
  useGate(SwapGate)
  const [isRotating, setIsRotating] = useState(false)
  const account = useAccount()
  const [amountIn, setAmountIn] = useState('100000')
  const amountInDebounced = useDebounce(amountIn, 500)
  const swapperValue = useUnit($swapperValue)
  const [slippage] = useState('0.5')
  const [, setGasForTransaction] = useState('0')
  // Just fetches bera price
  const beraPrice = useBeraPrice()
  const { data: gasPrice } = useGasPrice()
  const inputFromRef = useRef<HTMLInputElement>(null)
  const publicClient = usePublicClient()

  const fromToken = useMemo(() => {
    if (swapperValue?.fromToken.isNative || !swapperValue?.fromToken.address)
      return Native.onChain(ChainId.BERACHAIN)

    return new Token({
      chainId: ChainId.BERACHAIN,
      address: swapperValue?.fromToken.address,
      symbol: swapperValue?.fromToken.symbol,
      decimals: 18,
    })
  }, [swapperValue?.fromToken])

  const toToken = useMemo(() => {
    if (swapperValue?.toToken.isNative || !swapperValue?.toToken.address)
      return Native.onChain(ChainId.BERACHAIN)

    return new Token({
      chainId: ChainId.BERACHAIN,
      address: swapperValue?.toToken.address,
      symbol: swapperValue?.toToken.symbol,
      decimals: 18,
    })
  }, [swapperValue?.toToken])

  const { data: apiTradeData } = useApiTrade({
    chainId: ChainId.BERACHAIN,
    fromToken,
    toToken,
    amount: Amount.fromRawAmount<Token | Native>(
      fromToken,
      Number(amountInDebounced) * 10 ** 18 || 0,
    ),
    recipient: account.address, // berachain address
    slippagePercentage: slippage,
    gasPrice,
    enabled: true,
    carbonOffset: false,
  })

  const amountOut = useMemo(
    () =>
      convertToDisplayFormat(
        apiTradeData?.amountOut?.numerator,
        apiTradeData?.amountOut?.currency?.decimals,
      ),
    [
      apiTradeData?.amountOut?.currency?.decimals,
      apiTradeData?.amountOut?.numerator,
    ],
  )
  const [priceIn, priceOut] = useTokenPrices(
    fromToken,
    amountIn,
    toToken,
    amountOut,
  )
  const [balanceIn, balanceOut] = useTokenBalances(fromToken, toToken)

  const handleSwitch = () => {
    setIsRotating(true)
    swap()
    setAmountIn(amountOut.toString())
    setTimeout(() => setIsRotating(false), 400)
  }

  useEffect(() => {
    const estimateGas = async (
      tradeData: UseTradeReturn,
      client: PublicClient,
      gasPrice: bigint,
      beraPrice: bigint,
    ) => {
      // TODO: ENUM
      if (tradeData?.route?.status !== 'NoWay') {
        const data = await client.estimateContractGas({
          address:
            (tradeData?.route?.routeProcessorAddr as `0x${string}`) || '0x',
          abi,
          functionName: 'processRoute',
          account: account.address as `0x${string}`,
          args: tradeData?.writeArgs,
          value: tradeData?.value,
        })

        if (data) {
          console.log(gasPrice, gasPrice, data, 'gasPrice')
          const gas = convertToDisplayFormat(data * gasPrice * beraPrice)
          console.log(gas)
          setGasForTransaction(gas)
        }
      }
    }

    if (!apiTradeData) {
      return
    }
    publicClient &&
      gasPrice &&
      beraPrice &&
      estimateGas(apiTradeData, publicClient, gasPrice, BigInt(beraPrice))
    setRoutesChartValue(apiTradeData)
  }, [apiTradeData, publicClient, gasPrice, beraPrice, account.address])

  useEffect(() => {
    if (inputFromRef.current) {
      inputFromRef.current.focus()
    }
  }, [])

  const minAmountOutDisplayValue = useMemo(() => {
    if (!apiTradeData?.minAmountOut) {
      return
    }

    const displayValue = convertToDisplayFormat(
      apiTradeData?.minAmountOut?.numerator,
      apiTradeData?.minAmountOut?.currency?.decimals,
    )

    const decimals = getDynamicPrecision(displayValue)

    return decimals ? Number(displayValue)?.toFixed(decimals) : displayValue
  }, [apiTradeData])

  const priceImpact = useMemo(() => {
    const result = Number(apiTradeData?.priceImpact?.toFixed()) * -1

    return Number.isNaN(result) ? '' : result
  }, [apiTradeData?.priceImpact])

  return (
    <div className={styles.root}>
      <div className={styles.swapper}>
        <div className={styles.titleContainer}>
          <span className={styles.title}>Swap</span>
        </div>
        <div className={styles.inputsContainer}>
          <SwapInput
            type={SwapperTypes.Transfer}
            token={swapperValue.fromToken}
            amount={amountIn}
            balance={balanceIn !== null ? parseFloat(balanceIn) : 0}
            amountInDollars={parseFloat(priceIn)}
            onChange={(value) => {
              setAmountIn(value)
            }}
            ref={inputFromRef}
          />
          <div
            className={styles.swapContainer}
            onKeyUp={handleSwitch}
            onClick={handleSwitch}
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
          <SwapInput
            type={SwapperTypes.Receive}
            token={swapperValue.toToken}
            balance={balanceOut !== null ? parseFloat(balanceOut) : 0}
            amount={amountOut.toString()}
            amountInDollars={parseFloat(priceOut)}
          />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Price Impact</span>
                <span className={styles.value}>
                  {priceImpact && priceImpact > 0
                    ? `+${priceImpact}`
                    : priceImpact}
                  %
                </span>
              </div>

              <div className={styles.detail}>
                <span className={styles.key}>Min. amount out2</span>
                <span className={styles.value}>
                  {apiTradeData?.minAmountOut !== undefined
                    ? `${minAmountOutDisplayValue} ${toToken.symbol}`
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.routeschart}>
        <RoutesChart />
      </div>
    </div>
  )
}
