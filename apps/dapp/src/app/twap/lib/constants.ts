import { DcaControlTypes, FrequencyTypeLabels } from '@/app/twap/lib/types'

export const DCA_CONTROL_LABELS: Record<DcaControlTypes, string> = {
  [DcaControlTypes.Buy]: 'Buy',
  [DcaControlTypes.Allocate]: 'Sell',
}

export const DCA_FIELD_NAMES: Record<
  DcaControlTypes,
  'fromTokenAmount' | 'toTokenAmount'
> = {
  [DcaControlTypes.Buy]: 'fromTokenAmount',
  [DcaControlTypes.Allocate]: 'toTokenAmount',
}

export const DCA_STYLED_FIELD_NAMES: Record<
  DcaControlTypes,
  'styledFromTokenAmount' | 'styledToTokenAmount'
> = {
  [DcaControlTypes.Buy]: 'styledFromTokenAmount',
  [DcaControlTypes.Allocate]: 'styledToTokenAmount',
}

export const ORDER_TABLE_TABS: {
  name: string
  value: string
}[] = [
  { name: 'Active Orders', value: 'active_orders' },
  { name: 'History', value: 'history' },
]

export const TWAP_PAGINATION_COUNT = 10
export const MAX_UINT_DECIMAL_AMOUNT = 9007199254740991n
export const BOOGA_THRESHOLD = 5000

export enum TwapApiErrors {
  InsufficientBooga = 'insufficent booga balance',
}

export enum TwapNotificationMessages {
  Deposit = 'Funds deposited to TWAP account',
  TwapInitiated = 'Twap automation activated successfully',
  Withdrawal = 'Funds withdrawn from TWAP account',
  Cancelled = 'Twap automation cancelled successfully',
  TwapDeployed = 'Twap account deployed successfully',
  TwapDeployedFailed = 'Failed to deploy Twap account',
}

export enum TwapButtonText {
  InsufficientBoogaBalance = 'Insufficient bOOGA Balance',
  SpecifyTwapFrequency = 'Please Specify Twap Frequency',
  SpecifyOrderQuantity = 'Please Specify Order Quantity',
  DeployTwapAccount = 'Deploy Twap Account',
  EnterAmount = 'Enter an Amount',
  AmountTooLow = 'Amount too low',
  InsufficientWalletBalance = 'Insufficient wallet balance',
  Deposit = 'Deposit',
  ActivateTwap = 'Activate TWAP',
}

export const FrequencyTypeLimits = {
  [FrequencyTypeLabels.minute]: 60,
  [FrequencyTypeLabels.hour]: 24,
  [FrequencyTypeLabels.day]: 30,
  [FrequencyTypeLabels.month]: 60,
}

export const OB_EXECUTOR_ADDRESSES = [
  '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
]

export const DCA_EPSILON = 0.001

export const TWAP_BLACKLIST_TOOLTIP =
  "This token is currently not supported for TWAP due to the custom implementation of the ERC20 token. We're working to expand support as market conditions improve."
