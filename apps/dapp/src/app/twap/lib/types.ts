import type {
  AutomationLogResponse,
  AutomationSubscription,
} from 'brahma-console-kit'
import type { Metadata } from 'next'
import type { Address, Log } from 'viem'

export type UserWithdrawSchema = {
  chainId: number
  existingConsoleAddress: Address
  eoa: Address
  subAccountAddress: Address
  consoleAddress: Address
  targetToken: Address
  allocatedToken: Address
}

export type UserTwapConsoleWithdraw = {
  chainId: number
  eoa: Address
  token: Address
  consoleAddress: Address
  amount: string
}

export type TwapMetadata = {
  buyToken: string
  chainId: number
  consoleAddress: string
  duration: string
  every: string
  ownerAddress: string
  perIterationAmountMax: string
  perIterationAmountMin: string
  sellToken: string
  totalAmountIn: string
  totalOrderCount: string
}

export interface TwapTradeTransactionData {
  chainId: number
  createdAt: string
  message: string
  metadata: {
    Message: string
    fee: {
      baseFee: string
    }
    recipient: string[]
    sellToken: string
    swapFee: string
    totalFees: string
    hook: null
    quote: {
      bestRoute: {
        MinAmt: number
        Route: {
          dex: string
          pid: number
        }
        toAmount: string
        txnRoute: null
      }
      Txns: object[]
    }
    params: {
      route: null
      chainId: number
      tokenIn: string
      amountIn: string
      slippage: number
      [key: string]: any // For additional params
    }
    receipt: {
      logs: Log[]
      root: string
      type: string
      status: string
      gasUsed: string
      [key: string]: any // For additional receipt fields
    }
    req: {
      to: string
      data: string
      value: string
      chainID: number
      operation: number
      [key: string]: any // For additional req fields
    }
  }
  taskID: string
  outputTxHash: string
  pauseSchedule: boolean
  skipLog: boolean
  subAccountAddress: string
  subId: string
  taskId: string
}

export type TwapTradeHistory = Array<
  AutomationSubscription<Metadata> & { trades: AutomationLogResponse[] }
>

export const TwapFrequency = ['minute', 'hour', 'day', 'month'] as const
export type FrequencyType = (typeof TwapFrequency)[number]

export enum DcaControlTypes {
  Allocate = 'sell',
  Buy = 'buy',
}

export const FrequencyTypeLabels: Record<FrequencyType, string> = {
  minute: 'Minute',
  hour: 'Hour',
  day: 'Day',
  month: 'Month',
}

const FrequencyTypeInSeconds: Record<string, number> = {
  Minute: 60,
  minute: 60,
  Hour: 60 * 60,
  Day: 60 * 60 * 24,
  Month: 60 * 60 * 24 * 30,
}

export function getFrequencyInSeconds(
  frequency: string,
  unit: FrequencyType | 'Minute',
) {
  return FrequencyTypeInSeconds[unit] * Number(frequency)
}

export const OrderStatus = {
  1: 'Failed',
  2: 'Pending',
  3: 'Completed',
  4: 'Cancelled',
} as const

export type OrderStatusKey = keyof typeof OrderStatus
