'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { erc20ABI, useAccount, useContractWrite, useFeeData } from 'wagmi'
import { waitForTransaction, writeContract } from 'wagmi/actions'
import { useTrade as useApiTrade } from '@sushiswap/react-query'
import { Amount, ChainId, Native, Token } from 'sushi'
import { useGate, useUnit } from 'effector-react'
import { $swapperValue, swap } from '@/store/swap/model'
import useTokenPrices from '@/hooks/useTokenPrices'
import useTokenBalances from '@/hooks/useBalance'
import SuccessSound from '@/assets/sounds/success.mp3'
import { convertToDisplayFormat, getDynamicPrecision } from '@/utils/number'
import { clsx } from 'clsx'
import {
  setIsConfettiShown,
  setIsRoutesChartModalOpen,
} from '@/store/modals/model'
import { toast } from 'react-toastify'
import useGasPrice from '@/hooks/useGasPrice'
import { SlippageInput } from '@/components/SlippageInput/SlippageInput'
import { Spinner } from '@/components/Spinner/Spinner'
import { SwapInput } from '@/components/SwapInput/SwapInput'
import ErrorIcon from '@/assets/icons/error.svg'
import { useDebounce } from '@sushiswap/hooks'
import { setRoutesChartValue } from '@/store/routes-chart/model'
import { abi } from '@/utils/abi/routerAbi'
import { publicClient } from '@/components/Providers'
import { TooHighPrice } from '@/components/TooHighPrice/TooHighPrice'
import { SwapGate } from '@/store/token-list/model'
import useAllowance from '@/hooks/useAllowance'
import { RouteStatus } from 'sushi/tines'
import styles from './Swap.module.scss'
import Toast from '../Toast/Toast'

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
  const { data: feeData } = useFeeData()
  const [gasForTransaction, setGasForTransaction] = useState('0')
  const [isInsufficientBalance, setIsInsufficientBalance] = useState(false)
  // Just fetches bera price
  const gasPrice = useGasPrice()
  const inputFromRef = useRef<HTMLInputElement>(null)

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

  const { data: apiTradeData, isLoading: isApiTradeDataLoading } = useApiTrade({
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
    onError: () => {
      console.error('xswap src swap api error')
    },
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

  async function handleSwap() {
    setIsPending(true)

    try {
      const { hash } = await writeContract({
        address:
          (apiTradeData?.route?.routeProcessorAddr as `0x${string}`) || '0x',
        abi,
        functionName: 'processRoute',
        args: [...(apiTradeData?.writeArgs || [])],
        value: apiTradeData?.value,
      })

      if (hash) {
        const waitPromise = waitForTransaction({ hash })
        waitPromise.then(() => {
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
    parseFloat(amountIn) > parseFloat(balanceIn !== null ? balanceIn : '0') ||
    isApiTradeDataLoading

  const isSwapButtonLoading = isPending || isApiTradeDataLoading

  useEffect(() => {
    setIsInsufficientBalance(
      parseFloat(amountIn) > parseFloat(balanceIn !== null ? balanceIn : '0'),
    )
  }, [amountIn, balanceIn])

  async function estimateGas() {
    // TODO: ENUM
    if (apiTradeData?.route?.status !== RouteStatus.NoWay) {
      const data = await publicClient.estimateContractGas({
        address:
          (apiTradeData?.route?.routeProcessorAddr as `0x${string}`) || '0x',
        abi,
        functionName: 'processRoute',
        account: account.address as `0x${string}`,
        args: [...(apiTradeData?.writeArgs || [])],
        value: apiTradeData?.value,
      })

      if (data) {
        const gas = convertToDisplayFormat(
          (feeData?.gasPrice || 0n) * data * (gasPrice || 0n),
        )
        setGasForTransaction(gas)
      }
    }
  }

  useEffect(() => {
    if (apiTradeData) {
      setRoutesChartValue(apiTradeData)
      estimateGas()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiTradeData])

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
    const result = Math.abs(Number(apiTradeData?.priceImpact?.toFixed()))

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
          <div className={styles.swapContainer} onClick={handleSwitch}>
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
                <span className={styles.value}>{priceImpact}</span>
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
            {Math.abs(Number(apiTradeData?.priceImpact?.toFixed())) > 50 &&
            !isPriceImpaceChecked ? (
              <TooHighPrice
                onCheck={setIsPriceImpaceChecked}
                checked={isPriceImpaceChecked}
              />
            ) : (
              <button
                disabled={isSwapButtonDisabled}
                className={clsx(
                  styles.swapButton,
                  isSwapButtonDisabled && styles.disabled,
                )}
                onClick={() => (isSufficient ? handleSwap() : setAllowance())}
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
