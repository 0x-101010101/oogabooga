import type { Address } from 'viem'
import type { RToken } from '../RPool'

export type NablaPoolState = {
  router: Address
  oracle: Address
  pool: Address
  asset: RToken
  curveBeta: bigint
  curveC: bigint
  reserve: bigint
  reserveWithSlippage: bigint
  totalLiabilities: bigint
  fee: number
  lpFee: number
  oraclePrice: bigint
  oraclePricePublishTime: number
  maxCoverageRatioForSwapIn: bigint
}
