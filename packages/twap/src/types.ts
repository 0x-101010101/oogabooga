import type {
  AutomationLogResponse,
  AutomationSubscription,
} from 'brahma-console-kit'

export enum TwapStatus {
  Success = 'successful',
  Failed = 'failed',
  Cancelled = 'cancelled',
}

export type TwapMetadata = {
  buyToken: string
  chainId: number
  consoleAddress: string
  duration: string
  every: string
  ownerAddress: string
  slippage: number
  perIterationAmountMax: bigint
  perIterationAmountMin: bigint
  sellToken: string
  totalAmountIn: bigint
  totalOrderCount: number
}

export type TwapTradeHistory = AutomationSubscription<TwapMetadata> & {
  trades: AutomationLogResponse[]
}
