import { zeroAddress } from 'viem'
import { ChainId } from '../../chain'
import { WNATIVE } from '../../currency'
import type { RToken } from '../../tines'

export const executorPathIds = [
  'NATIVE_UNWRAP',
  'NATIVE_WRAP',
  'ERC20_ERC20',
] as const

export const routeIds = [
  'BALANCER_V2_WEIGHTED_BUY',
  'BALANCER_V2_WEIGHTED_SELL',
  'BALANCER_V2_STABLE_BUY',
  'BALANCER_V2_STABLE_SELL',
  'BEND_SUPPLY_BUY',
  'BEND_SUPPLY_SELL',
  'BERADROME_BUY',
  'BERADROME_SELL',
  'BERADROME_REDEEM',
  'BERP_DEPOSIT',
  'BEX_BUY',
  'BEX_SELL',
  'HONEY_V2_MINT',
  'HONEY_V2_REDEEM',
  'HONEY_MINT',
  'HONEY_REDEEM',
  'IZUMI_BUY',
  'IZUMI_SELL',
  'MARGINAL_BUY',
  'MARGINAL_SELL',
  'PANDA_BUY',
  'PANDA_SELL',
  'UNIV2_BUY',
  'UNIV2_SELL',
  'UNIV3_BUY',
  'UNIV3_SELL',
  'UNWRAP_NATIVE',
  'WBERA_DEPOSIT',
  'WBERA_WITHDRAW',
  'WRAP_NATIVE',
  'ORIGAMI_V2_DEPOSIT',
  'ORIGAMI_V2_REDEEM',
  'OPENSTATE_BUY',
  'OPENSTATE_SELL',
  'PENDLE_SY_DEPOSIT',
  'PENDLE_SY_REDEEM',
  'PENDLE_MARKET_BUY',
  'PENDLE_MARKET_SELL',
  'OBRIC_BUY',
  'OBRIC_SELL',
  'MINT_IBERA',
  'YBERA_DEPOSIT',
  'YBERA_WITHDRAW',
  'BROWN_FI_BUY',
  'BROWN_FI_SELL',
  'NABLA_SELL',
  'VALANTIS_BUY',
  'VALANTIS_SELL',
  'VELODROME_STABLE_BUY',
  'VELODROME_STABLE_SELL',
  'VELODROME_VOLATILE_BUY',
  'VELODROME_VOLATILE_SELL',
  'WOOFI_BUY',
  'WOOFI_SELL',
  'CURVE_SWAP',
  'CURVE_V2_SWAP',
  'SWBERA_DEPOSIT',
  'BROWNFI_V2_SWAP',
  'eWBERA4_DEPOSIT',
  'eWBERA4_REDEEM',
  'STHYPE_DEPOSIT',
] as const

export type RouteIds = (typeof routeIds)[number]
export type ExecutorPathId = (typeof executorPathIds)[number]

export const executorPathGas: { [key in ExecutorPathId]: number } = {
  NATIVE_UNWRAP: 118492,
  NATIVE_WRAP: 99286,
  ERC20_ERC20: 130492,
}

export const routeGasEstimates: { [key in (typeof routeIds)[number]]: number } =
  {
    BALANCER_V2_WEIGHTED_BUY: 177681,
    BALANCER_V2_WEIGHTED_SELL: 177681, // only have one estimate for weighted pool
    BALANCER_V2_STABLE_BUY: 140_000, // only have one estimate for stable pool
    BALANCER_V2_STABLE_SELL: 140_000,
    BEND_SUPPLY_BUY: 237950,
    BEND_SUPPLY_SELL: 241639,
    BERADROME_BUY: 111921,
    BERADROME_SELL: 115964,
    BERADROME_REDEEM: 98099,
    BERP_DEPOSIT: 133889,
    BEX_BUY: 253069,
    BEX_SELL: 678577,
    HONEY_V2_MINT: 365703,
    HONEY_V2_REDEEM: 386_744,
    HONEY_MINT: 200771,
    HONEY_REDEEM: 99254,
    IZUMI_BUY: 124171,
    IZUMI_SELL: 24254,
    MARGINAL_BUY: 90436,
    MARGINAL_SELL: 90685,
    PANDA_BUY: 198894,
    PANDA_SELL: 125523,
    UNIV2_BUY: 101805,
    UNIV2_SELL: 97213,
    UNIV3_BUY: 104938,
    UNIV3_SELL: 116986,
    UNWRAP_NATIVE: 56119,
    WBERA_DEPOSIT: 122276,
    WBERA_WITHDRAW: 28041,
    WRAP_NATIVE: 75443,
    ORIGAMI_V2_DEPOSIT: 396_710,
    ORIGAMI_V2_REDEEM: 342_986,
    OPENSTATE_BUY: 709003,
    OPENSTATE_SELL: 618856,
    PENDLE_SY_DEPOSIT: 600_000,
    // Dolomite transfers cost 373,432
    PENDLE_SY_REDEEM: 1_380_000,
    PENDLE_MARKET_BUY: 600_000,
    PENDLE_MARKET_SELL: 600_000,
    OBRIC_BUY: 159_647,
    OBRIC_SELL: 151_392,
    MINT_IBERA: 132_018,
    YBERA_DEPOSIT: 326769,
    YBERA_WITHDRAW: 283292,
    BROWN_FI_SELL: 390505,
    BROWN_FI_BUY: 394168,
    NABLA_SELL: 675920,
    VALANTIS_BUY: 274009,
    VALANTIS_SELL: 215986,
    VELODROME_STABLE_BUY: 234325,
    VELODROME_STABLE_SELL: 162706,
    VELODROME_VOLATILE_BUY: 234325,
    VELODROME_VOLATILE_SELL: 162706,
    WOOFI_BUY: 245592,
    WOOFI_SELL: 241907,
    CURVE_SWAP: 185013,
    CURVE_V2_SWAP: 186522,
    SWBERA_DEPOSIT: 100023,
    BROWNFI_V2_SWAP: 530776,
    eWBERA4_DEPOSIT: 195974,
    eWBERA4_REDEEM: 249304,
    STHYPE_DEPOSIT: 153867,
  }

export function getExecutorPathId(
  inputToken: string,
  outputToken: string,
): ExecutorPathId {
  const wbera = WNATIVE[ChainId.BERACHAIN].address

  if (inputToken === zeroAddress && outputToken === wbera) {
    return executorPathIds[1]
  } else if (inputToken === wbera && outputToken === zeroAddress) {
    return executorPathIds[0]
  } else {
    return executorPathIds[2]
  }
}

export function calculateGasMargin(value: number, marginPercent: number) {
  return Math.ceil(value * (1 + marginPercent / 100))
}

export function removeGasMargin(marginedValue: number, marginPercent: number) {
  return Math.floor(marginedValue / (1 + marginPercent / 100))
}

export function getTradeGasUnitEstimation(
  from: RToken,
  to: RToken,
  gasSpent: number,
) {
  const inputToken = from.address
  const outputToken = to.address

  const poolId = getExecutorPathId(inputToken, outputToken)
  const baseCostForTransaction = executorPathGas[poolId]
  return baseCostForTransaction + gasSpent
}
