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
  perIterationAmountMax: string
  perIterationAmountMin: string
  sellToken: string
  totalAmountIn: string
  totalOrderCount: string
}

export type TwapTradeHistory = AutomationSubscription<TwapMetadata> & {
  trades: AutomationLogResponse[]
}
