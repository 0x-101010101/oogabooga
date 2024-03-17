'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { useAccount, useFeeData, usePrepareContractWrite } from 'wagmi'
import { waitForTransaction, writeContract } from 'wagmi/actions'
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
import SuccessSound from '@/assets/sounds/success.mp3'
import { convertToDisplayFormat } from '@/utils/number'
import { clsx } from 'clsx'
import { setIsConfettiShown, setIsRoutesChartModalOpen } from '@/store/modals/model'
import { toast } from 'react-toastify'
import useGasPrice from '@/hooks/useGasPrice'
import { SlippageInput } from '@/components/SlippageInput/SlippageInput'
import { Spinner } from '@/components/Spinner/Spinner'
import { SwapInput } from '@/components/SwapInput/SwapInput'
import styles from './Swap.module.scss'
import Toast from '../Toast/Toast'

export function Swap() {

  const [isRotating, setIsRotating] = useState(false)
  const { address } = useAccount()
  const [amountIn, setAmountIn] = useState(0)
  const swapperValue = useUnit($swapperValue)
  const [slippage, setSlippage] = useState('0.5')
  const [isPending, setIsPending] = useState(false)
  const { data: feeData } = useFeeData()
  console.log(feeData)
  const gasPrice = useGasPrice()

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
    slippagePercentage: slippage,
    gasPrice,
    enabled: true,
    carbonOffset: false,
    onError: () => {
      console.error('xswap src swap api error')
    }
  })

  const prepData = usePrepareContractWrite({
    address: '0xdCbA37c7fbBbc08ED35104bB54e89C37f5E53F74',
    abi,
    functionName: 'processRoute',
    args: [...apiTradeData?.writeArgs?.map((e) => e) || []],
    value: apiTradeData?.value,
    chainId: ChainId.BERACHAIN
  })
  console.log(prepData)

  const [setIsRoutesChartModalOpenEvt, setIsConfettiShownEvt] = useUnit([setIsRoutesChartModalOpen, setIsConfettiShown])

  const amountOut = useMemo(() => parseFloat(convertToDisplayFormat(apiTradeData?.amountOut?.numerator, apiTradeData?.amountOut?.currency?.decimals)), [apiTradeData?.amountOut?.numerator, apiTradeData?.amountOut?.scale])
  const [priceIn, priceOut] = useTokenPrices(fromToken, amountIn.toString(), toToken, amountOut)
  const [balanceIn, balanceOut] = useTokenBalances(fromToken, toToken)

  const handleSwitch = () => {
    setIsRotating(true)
    swap()
    setAmountIn(amountOut)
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
        address: '0xdCbA37c7fbBbc08ED35104bB54e89C37f5E53F74', // contract abi address
        abi,
        functionName: 'processRoute',
        args: [...apiTradeData?.writeArgs?.map((e) => e) || []],
        value: apiTradeData?.value
      })

      if (hash) {
        const waitPromise = waitForTransaction({ hash })
        waitPromise.then(() => {
          playSuccessSound()
          setTimeout(() => setIsConfettiShownEvt(true), 700)
        })

        await toast.promise(
          waitPromise,
          {
            pending: { render: <Toast link={{ link: `https://artio.beratrail.io/tx/${hash}`, text: 'View on explorer' }} text="Transaction pending" /> },
            success: { render: <Toast link={{ link: `https://artio.beratrail.io/tx/${hash}`, text: 'View on explorer' }} text="Transaction successful!" />, autoClose: 30000 },
            error: { render: <Toast link={{ link: `https://artio.beratrail.io/tx/${hash}`, text: 'View on explorer' }} text="Transaction rejected" /> }
          }
        ).finally(() => setIsPending(false))
      } else {
        setIsPending(false)
      }
    } catch (error) {
      setIsPending(false)
      console.log(error)
    }
  }

  const [lastNotificationTime, setLastNotificationTime] = useState(0)
  useEffect(() => {
    if (amountIn > parseFloat(balanceIn !== null ? balanceIn : '0')) {
      const currentTime = Date.now()
      if (currentTime - lastNotificationTime > 3000) {
        setLastNotificationTime(currentTime)
        toast(<Toast text="insufficient balance" />)
      }
    }
  }, [amountIn, balanceIn, lastNotificationTime])

  return (
    <div className={styles.root}>
      <div className={styles.swapper}>
        <span className={styles.title}>Swap</span>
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
          />
          <div
            className={styles.swapContainer}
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
            amount={amountOut}
            amountInDollars={parseFloat(priceOut)}
          />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Slippage tolerance</span>
                {/* TODO: Make this prettier and look like an actual input */}
                <SlippageInput value={slippage} onChange={(value) => setSlippage(value)} />
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span
                  className={styles.value}
                >
                  {gasPrice !== undefined ? gasPrice.toString() : '-'}
                </span>
              </div>
              <div className={clsx(styles.detail, styles.routeDetail)}>
                <span className={styles.key}>Route</span>
                <span
                  onClick={() => {
                    if (amountIn === 0 || slippage === '0') return
                    setIsRoutesChartModalOpenEvt(true)
                  }}
                  className={clsx(styles.value, styles.button, (amountIn === 0 || slippage === '0') && styles.isDisabled)}
                >
                  View
                </span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Min. amount out</span>
                <span className={styles.value}>
                  {apiTradeData?.minAmountOut !== undefined ? `${convertToDisplayFormat(apiTradeData?.minAmountOut?.numerator, apiTradeData?.minAmountOut?.currency?.decimals)} ${toToken.symbol}` : '-'}
                </span>
              </div>

            </div>
            <button
              disabled={isPending || amountIn === 0 || slippage === '0' || amountIn > parseFloat(balanceIn !== null ? balanceIn : '0')}
              className={clsx(styles.swapButton, (isPending || amountIn === 0) && styles.disabled)}
              onClick={handleSwap}
            >
              <span className={styles.swapButtonText}>
                Swap&nbsp;
                {swapperValue.fromToken.name}
                <Spinner isLoading={isPending} />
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
