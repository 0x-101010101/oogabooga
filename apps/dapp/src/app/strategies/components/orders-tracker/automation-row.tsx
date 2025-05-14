import type { Token } from '@/api/ob-api/types'
import FieldValue from '@/app/strategies/components/orders-tracker/field-value'
import {
  OB_EXECUTOR_ADDRESSES,
  ORDER_TABLE_TABS,
} from '@/app/strategies/lib/constants'
import { formatDate, formatDuration } from '@/app/strategies/lib/utils'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import FilledPercent from '@/components/filled-percent/filled-percent'
import Message from '@/components/message/message'
import TokenInfo from '@/components/token-info/token-info'
import { Button } from '@/components/ui/button'
import { useFetchTwapTradeHistory } from '@/hooks/twap/get-orders/use-fetch-twap-trade-history'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import {
  formatBigIntTokenAmount,
  formatTinyAmount,
  formatUsd,
} from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import type { AutomationSubscription } from 'brahma-console-kit'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import {
  type Address,
  type Hex,
  decodeEventLog,
  erc20Abi,
  formatUnits,
  getAddress,
} from 'viem'
import { OBROUTER_ABI } from '../../lib/ob-abi'
import type {
  OrderStatusKey,
  TwapMetadata,
  TwapTradeTransactionData,
} from '../../lib/types'
import {
  GreenDot,
  calculateExpiry,
  calculateFilledPercentage,
} from './orders-table'

type AutomationRowProps = {
  automation: AutomationSubscription<TwapMetadata>
  isExpanded: boolean
  toggleExpand: (id: string) => void
  cancelTwap: (subAccountAddress: Address, idx: number) => void
  index: number
  isPending: boolean
  cancellationIndex: number | null
  currentTab: string
}

interface TradeDetail {
  token: Token
  amount: string
  fee: number
}

const getTradeDetails = (
  trade: {
    metadata: TwapTradeTransactionData['metadata']
    id: string
    subaccount_address: Address
    chain_id: number
    message: string
    sub_id: string
    createdAt: string
    outputTxHash: string
  },
  sellToken: Token,
  buyToken: Token,
) => {
  return trade.metadata.receipt.logs
    .filter((l) => {
      const logAddress = getAddress(l.address)
      return (
        logAddress === getAddress(buyToken.address) ||
        logAddress === getAddress(sellToken.address)
      )
    })
    .map((l) => {
      try {
        const { args, eventName } = decodeEventLog({
          abi: erc20Abi,
          data: l.data,
          topics: l.topics,
        })
        if (eventName !== 'Transfer') return null
        const token =
          getAddress(l.address) === getAddress(buyToken.address)
            ? buyToken
            : sellToken
        const amount = Number(
          formatUnits(args.value, token.decimals),
        ).toPrecision(3)
        return { token, amount, fee: 0 }
      } catch (_error) {
        return null
      }
    })
    .filter((item): item is TradeDetail => item !== null)
}

const AutomationRow = ({
  automation,
  isExpanded,
  toggleExpand,
  cancelTwap,
  index,
  isPending,
  cancellationIndex,
  currentTab,
}: AutomationRowProps) => {
  const { isMobile } = usePageSize()
  const { chainId, address } = useObConfig()
  const tokenList = useOBStore.use.tokenList()
  const isUsd = useOBPersistedStore.use.isUsd()

  const sellToken = useMemo(() => {
    return tokenList.find(
      (t) =>
        getAddress(t.address) === getAddress(automation.metadata.sellToken),
    )
  }, [automation, tokenList])

  const buyToken = useMemo(() => {
    return tokenList.find(
      (t) => getAddress(t.address) === getAddress(automation.metadata.buyToken),
    )
  }, [automation, tokenList])

  const { prices: usdPrices } = useTokenUsdPrices([buyToken!, sellToken!])

  const { id: subscriptionId, status } = automation
  const { data: trades } = useFetchTwapTradeHistory(subscriptionId, isExpanded)

  const filledStatus = calculateFilledPercentage(
    automation,
    trades?.trades ?? [],
  )
  const itemStatus = status === 2 && currentTab === 'history' ? 3 : status
  const isActiveOrdersTab = currentTab === ORDER_TABLE_TABS[0].value
  const [isAnimating, setIsAnimating] = useState(isExpanded)

  const totalOrderValue = useMemo(() => {
    try {
      const totalAmount = formatBigIntTokenAmount(
        BigInt(automation.metadata.totalAmountIn),
        sellToken?.decimals ?? 18,
        undefined,
        undefined,
        3,
      )
      return isUsd
        ? formatUsd(String(Number(totalAmount) * (usdPrices?.[1] ?? 1)), 2)
        : totalAmount
    } catch (_e) {
      return 0
    }
  }, [sellToken, automation, isUsd, usdPrices])

  const amountPerOrder = useMemo(() => {
    const amount = formatBigIntTokenAmount(
      BigInt(automation.metadata.perIterationAmountMax),
      sellToken?.decimals ?? 18,
      undefined,
      undefined,
      4,
    )
    return isUsd
      ? formatUsd(String(Number(amount) * (usdPrices?.[1] ?? 1)), 2)
      : amount
  }, [automation, sellToken, usdPrices, isUsd])

  useEffect(() => {
    if (isExpanded) {
      setIsAnimating(true)
    } else {
      const timeout = setTimeout(() => {
        setIsAnimating(false)
      }, 400)
      return () => clearTimeout(timeout)
    }
  }, [isExpanded])

  const firstExecuteStrategyIndex = useMemo(() => {
    const index = trades?.trades.findIndex(
      (trade) => trade.message === 'executed strategy',
    )
    return index !== undefined && index >= 0 ? index : -1
  }, [trades])

  return (
    <div key={automation.createdAt}>
      <div
        className={`border-b pb-2 text-[14px] flex flex-row items-center justify-between mt-4 cursor-pointer rounded-sm transition-colors duration-200`}
        onClick={() => toggleExpand(subscriptionId)}
      >
        <div className="flex-2 flex flex-row gap-x-1.5 items-center  py-1">
          <TokenInfo
            address={automation.metadata.sellToken as Address}
            hideName
            imageSize={18}
            fontSize={12}
            textClasses="font-normal"
            containerClasses="gap-1"
            isCutTokenSymbol
          />
          <Image
            src="/icons/gold-arrow-right.svg"
            alt="to"
            width={10}
            height={10}
          />
          <TokenInfo
            address={automation.metadata.buyToken as Address}
            hideName
            imageSize={18}
            fontSize={12}
            textClasses="font-normal"
            containerClasses="gap-1"
            isCutTokenSymbol
          />
        </div>
        <div className="flex-1 text-right flex flex-row gap-1 justify-end">
          <p className="text-[13px] font-normal">{totalOrderValue} </p>{' '}
          <TokenInfo
            address={automation.metadata.sellToken as Address}
            hideName
            hideSymbol
            imageSize={18}
            fontSize={13}
            textClasses="font-normal"
            containerClasses="gap-1"
          />
        </div>

        <div
          className={`${isMobile ? '' : isActiveOrdersTab ? 'w-[130px]' : 'w-[150px] flex flex-row items-center'}`}
        >
          {isActiveOrdersTab ? (
            isMobile ? null : (
              <div className="flex flex-col items-end">
                <p className="text-[13px] text-[#787878]">
                  {calculateExpiry(automation)}
                </p>
              </div>
            )
          ) : (
            <GreenDot status={itemStatus as OrderStatusKey} />
          )}
        </div>

        {isActiveOrdersTab && (
          <div className="w-[75px] text-right">
            {automation.status === 2 && filledStatus !== 100 && (
              <Button
                variant="secondary"
                size="sm"
                loaderSize={14}
                className="min-w-[60px] text-[10px] font-normal px-3 h-[30px] leading-[30px] rounded-md"
                isLoading={cancellationIndex === index && isPending}
                onClick={(e) => {
                  e.stopPropagation()
                  cancelTwap(automation.subAccountAddress, index)
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        )}
        <div className="w-[25px] ml-1">
          <Image
            src="/icons/accordion-row.svg"
            alt={isExpanded ? 'Collapse' : 'Expand'}
            width={20}
            height={20}
            className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
          />
        </div>
      </div>
      <div
        className={`
          bg-[#404040]
          rounded-lg
          transition-all
          duration-400
          ease-in-out
          overflow-hidden
          ${isExpanded ? 'max-h-[200px] opacity-100 overflow-y-auto sankey-scrollbar' : 'max-h-0 opacity-0'}
        `}
      >
        {isAnimating && (
          <div
            className={`p-3 ${!isExpanded ? 'invisible' : ''}`}
            style={{ display: isAnimating ? 'block' : 'none' }}
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-row justify-between border-b border-[#4E4E4E] pb-2">
                <FieldValue
                  fieldValue={automation.metadata.totalOrderCount}
                  fieldName="Over (Orders)"
                />
                <FieldValue
                  fieldValue={`~${amountPerOrder}`}
                  fieldName="Amount / Order"
                  tokenAddress={automation.metadata.sellToken as Address}
                />
                <FieldValue
                  fieldValue={formatDuration(automation.metadata.every)}
                  fieldName="Order Interval"
                />
                <div className="flex flex-col justify-start items-start gap-[5px]">
                  <div className="text-[#787878] text-[10px] font-medium leading-[10px]">
                    Order Filled
                  </div>
                  <div className="text-white text-[13px] font-medium leading-[20px] w-full">
                    <FilledPercent value={filledStatus} />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                {trades?.trades?.length === 0 && (
                  <div className="flex gap-2 items-center justify-center">
                    <Message
                      text={
                        currentTab === 'history'
                          ? 'No trades were executed.'
                          : 'No trades have been executed yet.'
                      }
                    />
                    <div className="w-[12px]" />
                  </div>
                )}
                {trades?.trades.map((_trade, i) => {
                  const trade = {
                    ..._trade,
                    metadata:
                      _trade.metadata as unknown as TwapTradeTransactionData['metadata'],
                  }
                  const isRefundCompletionTx =
                    trade.message ===
                    'executed strategy: total orders completed'

                  const inputAmount = () => {
                    if (isRefundCompletionTx) return '0'
                    else if (trade.message === 'executed strategy') {
                      const log = trade.metadata.receipt.logs.filter((l) =>
                        OB_EXECUTOR_ADDRESSES.includes(getAddress(l.address)),
                      )
                      const { args, eventName } = decodeEventLog({
                        abi: OBROUTER_ABI,
                        data: log[0].data,
                        topics: log[0].topics,
                      })
                      if (eventName === 'Swap') {
                        const amount = formatBigIntTokenAmount(
                          BigInt(args.inputAmount),
                          sellToken?.decimals ?? 18,
                          undefined,
                          undefined,
                          5,
                        )
                        return isUsd
                          ? formatUsd(
                              String(Number(amount) * (usdPrices?.[1] ?? 1)),
                              5,
                            )
                          : amount
                      }
                      return automation.metadata.perIterationAmountMax
                    }
                    return '0'
                  }

                  const tradeAmount = () => {
                    if (isRefundCompletionTx) {
                      const { args } = decodeEventLog({
                        abi: erc20Abi,
                        data: trade.metadata.receipt.logs[0].data,
                        topics: trade.metadata.receipt.logs[0].topics,
                      })
                      return Number(
                        formatUnits(args.value, buyToken?.decimals ?? 18),
                      ).toPrecision(3)
                    } else if (trade.message === 'executed strategy') {
                      const amount = formatBigIntTokenAmount(
                        BigInt(trade.metadata.quote.bestRoute.MinAmt),
                        buyToken?.decimals ?? 18,
                        undefined,
                        undefined,
                        5,
                      )
                      return isUsd
                        ? formatUsd(
                            String(Number(amount) * (usdPrices?.[0] ?? 1)),
                            6,
                          )
                        : amount
                    }
                    const amount = formatBigIntTokenAmount(
                      BigInt(automation.metadata.perIterationAmountMin),
                      sellToken?.decimals ?? 18,
                      undefined,
                      undefined,
                      5,
                    )
                    return isUsd
                      ? formatUsd(
                          String(Number(amount) * (usdPrices?.[1] ?? 1)),
                          5,
                        )
                      : amount
                  }

                  if (trade.outputTxHash.startsWith('0x00000')) return null

                  if (isRefundCompletionTx) {
                    const tradeDetails = getTradeDetails(
                      trade,
                      sellToken!,
                      buyToken!,
                    )
                    if (tradeDetails.length === 0) return null

                    return tradeDetails.map((detail, j) => (
                      <div
                        key={`${trade.outputTxHash}-${j}`}
                        className="w-full text-[12px] flex flex-col items-center justify-between p-1"
                      >
                        {!isMobile && j === 0 && (
                          <div className="my-1 w-full flex flex-row gap-1 items-center justify-start text-[#787878] font-medium">
                            <div className="flex flex-row gap-1 items-center lg:w-[225px] xl:w-[185px]  text-[10px]!">
                              Refund (Excess tokens or dust)
                            </div>
                            <div className="text-xs items-center text-right w-[130px] text-[10px]!">
                              Transaction Date
                            </div>
                            <div className="w-[135px] text-right text-[10px]!">
                              Transaction Hash
                            </div>
                          </div>
                        )}
                        {isMobile ? (
                          <div className="w-full flex flex-col gap-3 items-center justify-between">
                            <div className="flex flex-row items-center justify-between w-full">
                              <p className="text-[13px] text-[#787878]">
                                Refund (Excess tokens or dust)
                              </p>
                              <div className="flex flex-row gap-1 items-center">
                                <p>{formatTinyAmount(detail.amount)}</p>
                                <TokenInfo
                                  address={detail.token.address as Address}
                                  hideSymbol
                                  imageSize={16}
                                  textClasses="font-normal text-[13px]"
                                  disableExtraMt
                                />
                                <Image
                                  src="/icons/gold-arrow-right.svg"
                                  alt="to"
                                  width={10}
                                  height={10}
                                />
                                <p className="text-[13px]">
                                  {`${address.substring(0, 3)}...${address.substring(address.length - 3)}`}
                                </p>
                              </div>
                            </div>
                            <div className="text-xs items-start w-full text-right flex flex-row justify-between">
                              <p className="text-[13px] text-[#787878]">
                                Amount
                              </p>
                              <p className="text-[13px] font-normal">0</p>
                            </div>
                            <div className="text-xs items-center flex flex-row justify-between w-full">
                              <p className="text-[13px] text-[#787878]">
                                Transaction Date
                              </p>
                              <p className="text-[13px] font-normal">
                                {formatDate(trade.createdAt)}
                              </p>
                            </div>
                            <div className="w-full flex flex-row justify-between">
                              <p className="text-[13px] text-[#787878]">
                                Transaction Hash
                              </p>
                              <ExplorerLink
                                address={trade.outputTxHash as Hex}
                                text={`${trade.outputTxHash.substring(0, 3)}...${trade.outputTxHash.substring(trade.outputTxHash.length - 3)}`}
                                customChainId={chainId}
                                textClasses="text-[13px]"
                              />
                            </div>
                            <div className="border-b w-full border-[#4E4E4E]" />
                          </div>
                        ) : (
                          <div className="w-full flex flex-row gap-1 items-center">
                            <div className="flex flex-row gap-1 items-center lg:w-[225px] xl:w-[190px]">
                              <p>{formatTinyAmount(detail.amount)}</p>
                              <TokenInfo
                                address={detail.token.address as Address}
                                hideSymbol
                                imageSize={16}
                                textClasses="font-normal text-[13px]"
                                disableExtraMt
                              />
                              <Image
                                src="/icons/gold-arrow-right.svg"
                                alt="to"
                                width={10}
                                height={10}
                              />
                              <p className="text-[13px]">
                                {`${address.substring(0, 3)}...${address.substring(address.length - 3)}`}
                              </p>
                            </div>
                            <div className="text-xs items-center justify-center w-[130px]">
                              <p className="text-[13px] font-normal text-right">
                                {formatDate(trade.createdAt)}
                              </p>
                            </div>
                            <div className="w-[135px] text-right flex flex-row justify-end">
                              <ExplorerLink
                                address={trade.outputTxHash as Hex}
                                text={`${trade.outputTxHash.substring(0, 3)}...${trade.outputTxHash.substring(trade.outputTxHash.length - 3)}`}
                                customChainId={chainId}
                                textClasses="text-[13px]"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  } else {
                    return (
                      <div
                        key={trade.outputTxHash}
                        className="w-full text-[12px] flex flex-col items-center justify-between p-1"
                      >
                        {!isMobile && i === firstExecuteStrategyIndex && (
                          <div className="my-1 w-full flex flex-row gap-1 items-center justify-start text-[#787878] font-medium">
                            <div className="flex flex-row gap-1 items-center lg:w-[225px] xl:w-[190px] text-[10px]!">
                              Tokens
                            </div>
                            <div className="text-xs items-center text-right w-[130px] text-[10px]!">
                              Transaction Date
                            </div>
                            <div className="w-[135px] text-right text-[10px]!">
                              Transaction Hash
                            </div>
                          </div>
                        )}
                        {isMobile ? (
                          <div className="w-full flex flex-col gap-3 items-center justify-between">
                            <div className="flex flex-row items-center justify-between w-full">
                              <p className="text-[13px] text-[#787878]">
                                Tokens
                              </p>
                              <div className="flex flex-row gap-1 items-center">
                                <p>{formatTinyAmount(String(inputAmount()))}</p>
                                <TokenInfo
                                  address={
                                    automation.metadata.sellToken as Address
                                  }
                                  hideSymbol
                                  imageSize={16}
                                  textClasses="font-normal text-[13px]"
                                  disableExtraMt
                                />
                                <Image
                                  src="/icons/gold-arrow-right.svg"
                                  alt="to"
                                  width={10}
                                  height={10}
                                />
                                <p>{formatTinyAmount(String(tradeAmount()))}</p>
                                <TokenInfo
                                  address={
                                    automation.metadata.buyToken as Address
                                  }
                                  hideSymbol
                                  imageSize={16}
                                  textClasses="font-normal text-[13px]"
                                  disableExtraMt
                                />
                              </div>
                            </div>
                            <div className="text-xs items-center flex flex-row justify-between w-full">
                              <p className="text-[13px] text-[#787878]">
                                Transaction Date
                              </p>
                              <p className="text-[13px] font-normal ">
                                {formatDate(trade.createdAt)}
                              </p>
                            </div>
                            <div className="w-full flex flex-row justify-between">
                              <p className="text-[13px] text-[#787878]">
                                Transaction Hash
                              </p>
                              <ExplorerLink
                                address={trade.outputTxHash as Hex}
                                text={`${trade.outputTxHash.substring(0, 3)}...${trade.outputTxHash.substring(trade.outputTxHash.length - 3)}`}
                                customChainId={chainId}
                                textClasses="text-[13px]"
                              />
                            </div>
                            <div className="border-b w-full border-[#4E4E4E]" />
                          </div>
                        ) : (
                          <div className="w-full flex flex-row gap-1 items-center justify-between">
                            <div className="flex flex-row gap-1 items-center lg:w-[225px] xl:w-[190px]">
                              <p>{formatTinyAmount(String(inputAmount()))}</p>
                              <TokenInfo
                                address={
                                  automation.metadata.sellToken as Address
                                }
                                hideSymbol
                                imageSize={16}
                                textClasses="font-normal text-[13px]"
                                disableExtraMt
                              />
                              <Image
                                src="/icons/gold-arrow-right.svg"
                                alt="to"
                                width={10}
                                height={10}
                              />
                              <p>{formatTinyAmount(String(tradeAmount()))}</p>
                              <TokenInfo
                                address={
                                  automation.metadata.buyToken as Address
                                }
                                hideSymbol
                                imageSize={16}
                                textClasses="font-normal text-[13px]"
                                disableExtraMt
                              />
                            </div>
                            <div className="text-xs items-center justify-center w-[130px]">
                              <p className="text-[13px] font-normal text-right">
                                {formatDate(trade.createdAt)}
                              </p>
                            </div>
                            <div className="w-[135px] flex flex-row justify-end">
                              <ExplorerLink
                                address={trade.outputTxHash as Hex}
                                text={`${trade.outputTxHash.substring(0, 3)}...${trade.outputTxHash.substring(trade.outputTxHash.length - 3)}`}
                                customChainId={chainId}
                                textClasses="text-[13px]"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  }
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AutomationRow
