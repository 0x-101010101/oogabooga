import BigNumber from 'bignumber.js'
import type { EstimatedGasPrice } from '../types/eip1559'

const FEE_HISTORY_BLOCKS = 10
const FEE_HISTORY_PERCENTILE = 5

const DEFAULT_BASE_FEE = 20
const DEFAULT_PRIORITY_FEE = 3
const PRIORITY_FEE_INCREASE_BOUNDARY = 200 // %

const FALLBACK_ESTIMATE: EstimatedGasPrice = {
  baseFee: DEFAULT_BASE_FEE,
  maxPriorityFeePerGas: DEFAULT_PRIORITY_FEE,
  maxFeePerGas: new BigNumber(DEFAULT_PRIORITY_FEE)
    .plus(DEFAULT_BASE_FEE)
    .toNumber(),
}

const GWEI = 1e9
const DEFAULT_TIMEOUT = 10000

const ROUND_UP = 1
const ROUND_DOWN = 2
const GWEI_PRECISION = 9
const INT_PRECISION = 0

const SUCCESS_STATUS = 200
const BG_ZERO = new BigNumber(0)
const PERCENT_MULTIPLIER = 100
const DEFAULT_BLOCK_DURATION = 10

// legacy
const DEFAULT_GAS_PRICE = { instant: 0, fast: 0, standard: 0, low: 0 }

const MULTIPLIERS = {
  instant: 1.3,
  fast: 1.2,
  standard: 1.1,
  low: 1,
}

export enum RPC_METHODS {
  ETH_BLOCK_NUMBER = 'eth_getBlockByNumber',
  ETH_FEE_HISTORY = 'eth_feeHistory',
  ETH_MAX_PRIORITY_FEE = 'eth_maxPriorityFeePerGas',
}

export interface RPC_PARAMS {
  [RPC_METHODS.ETH_BLOCK_NUMBER]: [string, boolean]
  [RPC_METHODS.ETH_FEE_HISTORY]: [string, string, number[]]
  [RPC_METHODS.ETH_MAX_PRIORITY_FEE]: undefined
}

export const getRpcParams = {
  [RPC_METHODS.ETH_BLOCK_NUMBER]: (
    args: RPC_PARAMS[RPC_METHODS.ETH_BLOCK_NUMBER],
  ) => ({
    method: RPC_METHODS.ETH_BLOCK_NUMBER,
    params: args,
  }),
  [RPC_METHODS.ETH_FEE_HISTORY]: (
    args: RPC_PARAMS[RPC_METHODS.ETH_FEE_HISTORY],
  ) => ({
    method: RPC_METHODS.ETH_FEE_HISTORY,
    params: args,
  }),
  [RPC_METHODS.ETH_MAX_PRIORITY_FEE]: () => ({
    method: RPC_METHODS.ETH_MAX_PRIORITY_FEE,
    params: [],
  }),
}

export {
  DEFAULT_BASE_FEE,
  FALLBACK_ESTIMATE,
  FEE_HISTORY_BLOCKS,
  DEFAULT_PRIORITY_FEE,
  FEE_HISTORY_PERCENTILE,
  PRIORITY_FEE_INCREASE_BOUNDARY,
  GWEI,
  DEFAULT_TIMEOUT,
  ROUND_UP,
  ROUND_DOWN,
  GWEI_PRECISION,
  INT_PRECISION,
  SUCCESS_STATUS,
  BG_ZERO,
  PERCENT_MULTIPLIER,
  DEFAULT_BLOCK_DURATION,
  DEFAULT_GAS_PRICE,
  MULTIPLIERS,
}
