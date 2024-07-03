'use client'

import ErrorIcon from '@/assets/icons/error.svg'
import SwapIcon from '@/assets/icons/swap.svg'
import SuccessSound from '@/assets/sounds/success.mp3'
import { SlippageInput } from '@/components/SlippageInput/SlippageInput'
import { Spinner } from '@/components/Spinner/Spinner'
import { SwapInput } from '@/components/SwapInput/SwapInput'
import { TooHighPrice } from '@/components/TooHighPrice/TooHighPrice'
import { type UseTradeReturn, useTrade as useApiTrade } from '@/hooks/trade'
import useAllowance from '@/hooks/useAllowance'
import useTokenBalances from '@/hooks/useBalance'
import useBeraPrice from '@/hooks/useBeraPrice'
import { useDebounce } from '@/hooks/useDebounce'
import useTokenPrices from '@/hooks/useTokenPrices'
import {
  setIsConfettiShown,
  setIsRoutesChartModalOpen,
} from '@/store/modals/model'
import { setRoutesChartValue } from '@/store/routes-chart/model'
import { $swapperValue, swap } from '@/store/swap/model'
import { SwapGate } from '@/store/token-list/model'
import { SwapperTypes } from '@/types/swapper'
import { abi } from '@/utils/abi/routerAbi'
import { convertToDisplayFormat, getDynamicPrecision } from '@/utils/number'
import { clsx } from 'clsx'
import { useGate, useUnit } from 'effector-react'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { ChainId } from 'sushi/chain'
import { Amount } from 'sushi/currency'
import { Native } from 'sushi/currency'
import { Token } from 'sushi/currency'
import { RouteStatus } from 'sushi/tines'
import type { PublicClient } from 'viem'
import {
  useAccount,
  useGasPrice,
  usePublicClient,
  useWriteContract,
} from 'wagmi'
import Toast from '../Toast/Toast'
import styles from './Swap.module.scss'

export function Swap() {
  useGate(SwapGate)
  const [isRotating, setIsRotating] = useState(false)
  const account = useAccount()
  const [amountIn, setAmountIn] = useState('0')
  const amountInDebounced = useDebounce(amountIn, 500)
  const swapperValue = useUnit($swapperValue)
  const [slippage, setSlippage] = useState('0.5')
  const [isPending, setIsPending] = useState(false)
  const [isPriceImpaceChecked, setIsPriceImpaceChecked] = useState(false)
  const [gasForTransaction, setGasForTransaction] = useState('0')
  const [isInsufficientBalance, setIsInsufficientBalance] = useState(false)
  // Just fetches bera price
  const beraPrice = useBeraPrice()
  const { data: gasPrice } = useGasPrice()
  const inputFromRef = useRef<HTMLInputElement>(null)
  const publicClient = usePublicClient()

  const fromToken = useMemo(() => {
    if (swapperValue?.fromToken.isNative || !swapperValue?.fromToken.address)
      return Native.onChain(ChainId.BERACHAIN_ARTIO)

    return new Token({
      chainId: ChainId.BERACHAIN_ARTIO,
      address: swapperValue?.fromToken.address,
      symbol: swapperValue?.fromToken.symbol,
      decimals: swapperValue?.fromToken.decimals,
    })
  }, [swapperValue?.fromToken])

  const toToken = useMemo(() => {
    if (swapperValue?.toToken.isNative || !swapperValue?.toToken.address)
      return Native.onChain(ChainId.BERACHAIN_ARTIO)

    return new Token({
      chainId: ChainId.BERACHAIN_ARTIO,
      address: swapperValue?.toToken.address,
      symbol: swapperValue?.toToken.symbol,
      decimals: swapperValue?.toToken.decimals,
    })
  }, [swapperValue?.toToken])

  const { data: apiTradeData, isLoading: isApiTradeDataLoading } = useApiTrade({
    chainId: ChainId.BERACHAIN_ARTIO,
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

  const { write: setAllowance, isSufficient } = useAllowance(
    fromToken,
    apiTradeData?.amountIn?.numerator || 0n,
    (apiTradeData?.route?.routeProcessorAddr as `0x${string}`) || '0x',
  )

  const [setIsRoutesChartModalOpenEvt, setIsConfettiShownEvt] = useUnit([
    setIsRoutesChartModalOpen,
    setIsConfettiShown,
  ])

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

  const playSuccessSound = () => {
    const audio = new Audio(SuccessSound)
    audio.volume = 0.25
    audio.play()
  }

  const { writeContractAsync } = useWriteContract()

  async function handleSwap(client: PublicClient) {
    setIsPending(true)

    try {
      const hash = await writeContractAsync({
        address:
          (apiTradeData?.route?.routeProcessorAddr as `0x${string}`) || '0x',
        abi,
        functionName: 'processRoute',
        args: apiTradeData?.writeArgs || [],
        value: apiTradeData?.value,
      })

      if (hash) {
        const waitPromise = client
          .waitForTransactionReceipt({
            hash,
          })
          .then(() => {
            playSuccessSound()
            setTimeout(() => setIsConfettiShownEvt(true), 700)
          })

        await toast
          .promise(waitPromise, {
            pending: {
              render: (
                <Toast
                  link={{
                    link: `https://artio.beratrail.io/tx/${hash}`,
                    text: 'View on explorer',
                  }}
                  text="Transaction pending"
                />
              ),
            },
            success: {
              render: (
                <Toast
                  link={{
                    link: `https://artio.beratrail.io/tx/${hash}`,
                    text: 'View on explorer',
                  }}
                  text="Transaction successful!"
                />
              ),
              autoClose: 30000,
            },
            error: {
              render: (
                <Toast
                  link={{
                    link: `https://artio.beratrail.io/tx/${hash}`,
                    text: 'View on explorer',
                  }}
                  text="Transaction rejected"
                />
              ),
            },
          })
          .finally(() => setIsPending(false))
      } else {
        setIsPending(false)
      }
    } catch (error) {
      setIsPending(false)
      console.log(error)
    }
  }

  const swapBtnText = useMemo(() => {
    if (isInsufficientBalance) {
      return 'Insufficient Balance'
    }

    return isSufficient ? `Swap ${swapperValue.fromToken.name}` : 'Approve'
  }, [isInsufficientBalance, isSufficient, swapperValue.fromToken.name])

  const isSwapButtonDisabled =
    isPending ||
    amountIn === '0' ||
    slippage === '0' ||
    !publicClient ||
    Number.parseFloat(amountIn) >
      Number.parseFloat(balanceIn !== null ? balanceIn : '0') ||
    isApiTradeDataLoading

  const isSwapButtonLoading = isPending || isApiTradeDataLoading

  useEffect(() => {
    setIsInsufficientBalance(
      Number.parseFloat(amountIn) >
        Number.parseFloat(balanceIn !== null ? balanceIn : '0'),
    )
  }, [amountIn, balanceIn])

  useEffect(() => {
    const estimateGas = async (
      tradeData: UseTradeReturn,
      client: PublicClient,
      gasPrice: bigint,
      beraPrice: bigint,
    ) => {
      // TODO: ENUM
      if (tradeData?.route?.status !== RouteStatus.NoWay) {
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setIsPriceImpaceChecked(false)
  }, [toToken, fromToken])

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
            balance={balanceIn !== null ? Number.parseFloat(balanceIn) : 0}
            amountInDollars={priceIn}
            onChange={(value) => {
              setAmountIn(value)
            }}
            hasError={isInsufficientBalance}
            ref={inputFromRef}
            label={
              <div
                className={clsx(
                  styles.balance,
                  isInsufficientBalance && styles.isShown,
                )}
              >
                <Image src={ErrorIcon} alt="!" width={14} height={14} />
                <span>Insufficient balance</span>
              </div>
            }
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
            balance={balanceOut !== null ? Number.parseFloat(balanceOut) : 0}
            amount={amountOut.toString()}
            amountInDollars={priceOut}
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
                <span className={styles.key}>Slippage tolerance</span>
                {/* TODO: Make this prettier and look like an actual input */}
                <SlippageInput value={slippage} onChange={setSlippage} />
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span className={styles.value}>
                  {gasForTransaction !== undefined
                    ? `${gasForTransaction}$`
                    : '-'}
                </span>
              </div>
              <div className={clsx(styles.detail, styles.routeDetail)}>
                <span className={styles.key}>Route</span>
                <span
                  onKeyDown={() => {
                    if (amountIn === '0' || slippage === '0') return
                    setIsRoutesChartModalOpenEvt(true)
                  }}
                  onClick={() => {
                    if (amountIn === '0' || slippage === '0') return
                    setIsRoutesChartModalOpenEvt(true)
                  }}
                  className={clsx(
                    styles.value,
                    styles.button,
                    (amountIn === '0' || slippage === '0') && styles.isDisabled,
                  )}
                >
                  View
                </span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Min. amount out</span>
                <span className={styles.value}>
                  {apiTradeData?.minAmountOut !== undefined
                    ? `${minAmountOutDisplayValue} ${toToken.symbol}`
                    : '-'}
                </span>
              </div>
            </div>
            {Number(apiTradeData?.priceImpact?.toFixed()) < -50 &&
            !isPriceImpaceChecked ? (
              <TooHighPrice
                onCheck={setIsPriceImpaceChecked}
                checked={isPriceImpaceChecked}
              />
            ) : (
              <button
                type="button"
                disabled={isSwapButtonDisabled}
                className={clsx(
                  styles.swapButton,
                  isSwapButtonDisabled && styles.disabled,
                )}
                onKeyUp={() =>
                  isSufficient
                    ? publicClient && handleSwap(publicClient)
                    : setAllowance()
                }
                onClick={() =>
                  isSufficient
                    ? publicClient && handleSwap(publicClient)
                    : setAllowance()
                }
              >
                <span className={styles.swapButtonText}>
                  {swapBtnText}
                  <Spinner isLoading={isSwapButtonLoading} />
                </span>
              </button>
            )}

            <div className={styles.routeInfo}>
              Best price route costs - ${gasForTransaction} in gas. This route
              optimizes your total output by considering split routes, multiple
              hops, and the gas cost of each step.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
