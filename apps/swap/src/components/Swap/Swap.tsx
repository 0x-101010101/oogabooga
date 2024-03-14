'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { Input } from '@/components/Input/Input'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { useAccount, useContractWrite } from 'wagmi'
import { useTrade as useApiTrade } from '@sushiswap/react-query'
import {
  Amount, ChainId, Native, Token
} from 'sushi'
import { abi } from '@/utils/abi/routerAbi'
import { useUnit } from 'effector-react'
import {
  $swapperValue, swap
} from '@/store/swap/model'
import useTokenPrices from '@/hooks/useTokenPrices'
import useTokenBalances from '@/hooks/useBalance'
import { convertToDisplayFormat } from '@/utils/number'
import { clsx } from 'clsx'
import { setIsRoutesChartModalOpen } from '@/store/modals/model'
import { setRoutesChartValue } from '@/store/routes-chart/model'
import styles from './Swap.module.scss'

export function Swap() {
  const [isRotating, setIsRotating] = useState(false)
  const { address } = useAccount()
  const [amountIn, setAmountIn] = useState('0')
  const swapperValue = useUnit($swapperValue)

  const {
    write
  } = useContractWrite({
    address: '0xdCbA37c7fbBbc08ED35104bB54e89C37f5E53F74', // contract abi address
    abi,
    functionName: 'processRoute'
  })

  const fromToken = useMemo(() => {
    if (swapperValue?.fromToken.isNative || !swapperValue?.fromToken.address) return Native.onChain(ChainId.BERACHAIN)

    return new Token({
      chainId: ChainId.BERACHAIN,
      address: swapperValue?.fromToken.address as string,
      symbol: swapperValue?.fromToken.symbol,
      decimals: 18
    })
  }, [swapperValue?.fromToken.address])

  const toToken = useMemo(() => new Token({
    chainId: ChainId.BERACHAIN,
    address: swapperValue?.toToken.address || '0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B',
    symbol: swapperValue?.toToken.symbol || 'HONEY',
    decimals: 18
  }), [swapperValue?.toToken.address])

  const { data: apiTradeData } = useApiTrade({
    chainId: ChainId.BERACHAIN,
    fromToken,
    toToken,
    amount: Amount.fromRawAmount<Token | Native>(fromToken, Number(amountIn) * 10 ** 18 || 0),
    recipient: address, // berachain address
    slippagePercentage: '10',
    enabled: true,
    carbonOffset: false,
    onError: () => {
      console.error('xswap src swap api error')
    }
  })

  useEffect(() => {
    setRoutesChartValue(apiTradeData)
  }, [apiTradeData])

  const setIsRoutesChartModalOpenEvt = useUnit(setIsRoutesChartModalOpen)

  const amountOut = useMemo(() => parseFloat(convertToDisplayFormat(Number(apiTradeData?.amountOut?.numerator) / Number(apiTradeData?.amountOut?.scale))), [apiTradeData?.amountOut?.numerator, apiTradeData?.amountOut?.scale])
  const [priceIn, priceOut] = useTokenPrices(fromToken, amountIn, toToken, amountOut)
  const [balanceIn, balanceOut] = useTokenBalances(fromToken, toToken)
  console.log(balanceIn, balanceOut)

  const handleSwapClick = () => {
    setIsRotating(true)
    swap()
    setAmountIn(`${amountOut}`)
    setTimeout(() => setIsRotating(false), 400)
  }

  // TODO: Export to a component this and the JSX
  /* const tokens = new Map<string, number>()
  * const legs = apiTradeData?.route?.legs
  * const sankeyData = [
  *   ['From', 'To', 'Weight'],
  *   ...(legs?.map(({ tokenTo, tokenFrom, absolutePortion }) => {
  *     const fromShare = tokens.get(tokenFrom.symbol) || 1
  *     const normalizedShare = fromShare * absolutePortion
  *     tokens.set(tokenTo.symbol, (tokens.get(tokenTo.symbol) || 0) + normalizedShare)
  *     return [tokenFrom.symbol, tokenTo.symbol, normalizedShare]
  *   }) || [])]
   */
  return (
    <div className={styles.root}>
      {/* {sankeyData && <Chart
        chartType="Sankey"
        width="100%"
        height="400px"
        data={sankeyData}
                       options={{
                         sankey: {
                           node: {
                             nodePadding: 10,
                           }
                         }
        }}
      />}
 */}
      {/* <div className={styles.titleContainer}> */}

      {/* <span className={styles.underTitle}> */}
      {/*   Ooga Booga Crypto Index Exchange */}
      {/* </span> */}
      {/* </div> */}
      <div className={styles.swapper}>
        <span className={styles.title}>Swap</span>
        <div className={styles.inputsContainer}>
          <Input
            type={SwapperTypes.Transfer}
            token={swapperValue.fromToken}
            amount={parseFloat(amountIn) || 0}
              // FIXME
            balance={balanceIn as string}
            amountInDollars={priceIn}
            onChange={(e) => {
              setAmountIn(e.target.value)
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
            // FIXME
            balance={balanceOut as string}
            amount={amountOut}
            amountInDollars={priceOut}
          />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Slippage tolerance</span>
                <span className={styles.value}>1.00%</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span
                  className={styles.value}
                >
                  {apiTradeData?.gasSpentUsd !== undefined ? `$${apiTradeData.gasSpentUsd}` : '-'}
                </span>
              </div>
              <div className={clsx(styles.detail, styles.routeDetail)}>
                <span className={styles.key}>Route</span>
                <span onClick={() => setIsRoutesChartModalOpenEvt(true)} className={clsx(styles.value, styles.button)}>View</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Min amount out</span>
                <span className={styles.value}>
                  {apiTradeData?.minAmountOut !== undefined ? `${convertToDisplayFormat(Number(apiTradeData?.minAmountOut?.numerator) / Number(apiTradeData?.minAmountOut?.scale))} ${toToken.symbol}` : '-'}
                </span>
              </div>

            </div>
            <button
              className={styles.swapButton}
              onClick={() => write({
                args: [...apiTradeData?.writeArgs?.map((e) => e) || []],
                value: apiTradeData?.value
              })}
            >
              <span className={styles.swapButtonText}>
                Swap&nbsp;
                {swapperValue.fromToken.name}
              </span>
            </button>
            {/* <Router /> */}
            <div className={styles.routeInfo}>
              {/* TODO: change hardcoded proce */}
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
