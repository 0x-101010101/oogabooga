import type { Address } from 'viem'
import type { RouterConfig } from '../../config'
import { Native } from '../../currency'

/**
 * OBRouter + OBExecutor
 * Raw values before margins
 */
const baseGasCost = {
  NATIVE_WRAP: 72_368,
  NATIVE_UNWRAP: 74_383,
  ERC20_ERC20: 103_824,
} as const satisfies Record<string, number>

/**
 * Raw values before margins added
 * Doesnt take into account OBExecutor, purely the swap cost
 */
export const routeGasEstimates = {
  BALANCER_V2_WEIGHTED_BUY: 177_681,
  BALANCER_V2_WEIGHTED_SELL: 177_681, // only have one estimate for weighted pool
  BALANCER_V2_STABLE_BUY: 140_000, // only have one estimate for stable pool
  BALANCER_V2_STABLE_SELL: 140_000,
  BEND_SUPPLY_BUY: 237_950,
  BEND_SUPPLY_SELL: 241_639,
  BERADROME_BUY: 111_921,
  BERADROME_SELL: 115_964,
  BERADROME_REDEEM: 98_099,
  BERP_DEPOSIT: 133_889,
  BEX_BUY: 253_069,
  BEX_SELL: 678_577,
  HONEY_V2_MINT: 530_136,
  HONEY_V2_REDEEM: 567_754,
  HONEY_MINT: 200_771,
  HONEY_REDEEM: 99_254,
  IZUMI_BUY: 124_171,
  IZUMI_SELL: 24_254,
  MARGINAL_BUY: 90_436,
  MARGINAL_SELL: 90_685,
  PANDA_BUY: 198_894,
  PANDA_SELL: 125_523,
  UNIV2_BUY: 101_805,
  UNIV2_SELL: 97_213,
  UNIV3_BUY: 104_938,
  UNIV3_SELL: 116_986,
  UNIV2_MONAD: 150_000,
  UNIV3_MONAD: 300_000,
  UNIV3_STEP_MONAD: 100_000,
  WBERA_DEPOSIT: 122_276,
  WBERA_WITHDRAW: 28_041,
  WRAP_NATIVE: 75_443,
  UNWRAP_NATIVE: 56_119,
  ORIGAMI_V2_DEPOSIT: 382_313,
  ORIGAMI_V2_REDEEM: 325_388,
  OPENSTATE_BUY: 678_256,
  OPENSTATE_SELL: 588_109,
  PENDLE_SY_DEPOSIT: 600_000,
  // Dolomite transfers cost 373,432
  PENDLE_SY_REDEEM: 1_380_000,
  PENDLE_MARKET_BUY: 600_000,
  PENDLE_MARKET_SELL: 600_000,
  OBRIC_BUY: 176_336,
  OBRIC_SELL: 162_167,
  MINT_IBERA: 120_473,
  YBERA_DEPOSIT: 295298,
  YBERA_WITHDRAW: 251831,
  BROWN_FI_SELL: 362_569,
  BROWN_FI_BUY: 366_232,
  NABLA_SELL: 645_397,
  NABLA_SELL_MONAD: 900_000,
  VALANTIS_BUY: 238_356,
  VALANTIS_SELL: 219_631,
  VELODROME_STABLE_BUY: 199_162,
  VELODROME_STABLE_SELL: 162_706,
  VELODROME_VOLATILE_BUY: 234_325,
  VELODROME_VOLATILE_SELL: 162_706,
  WOOFI_BUY: 210_451,
  WOOFI_SELL: 206_766,
  CURVE_SWAP: 145_239,
  CURVE_SWAP_MONAD: 290_478,
  CURVE_V2_SWAP: 158_531,
  CURVE_V2_SWAP_MONAD: 317_062,
  SWBERA_DEPOSIT: 64_698,
  STPBERA_DEPOSIT: 88_074,
  STLBGT_DEPOSIT: 87_827,
  BROWNFI_V2_SWAP: 530_776,
  eWBERA4_DEPOSIT: 72_455,
  eWBERA4_REDEEM: 189_321,
  wBYUSD_DEPOSIT: 51_768,
  wBYUSD_REDEEM: 25_743,
  STHYPE_DEPOSIT: 118_694,
  LHYPE_BUY: 211_846,
  PBERA_DEPOSIT: 176_564,
  WIBGT_DEPOSIT: 160_103,
  WIBGT_WITHDRAW: 215_135,
  // TODO:
  HYPERSWAPV2_BUY: 56_426,
  HYPERSWAPV2_SELL: 56_426,
  LAMINARV2_BUY: 0,
  LAMINARV2_SELL: 0,
  LAMINARV3_BUY: 0,
  LAMINARV3_SELL: 0,
  HYPERSWAPV3_BUY: 0,
  HYPERSWAPV3_SELL: 0,
  HYBRAV3_BUY: 0,
  HYBRAV3_SELL: 0,
  KITTENSWAPV3_BUY: 0,
  KITTENSWAPV3_SELL: 0,
  PROJECTXV3_BUY: 0,
  PROJECTXV3_SELL: 0,
  RAMSESV3_BUY: 0,
  RAMSESV3_SELL: 0,
  HYPERCAT_BUY: 0,
  HYPERCAT_SELL: 0,
  GLIQUID_BUY: 0,
  GLIQUID_SELL: 0,
  HYPERBEAT_HBHYPE_BUY: 131268,
  HYPERBEAT_HBHYPE_SELL: 0,
  HYPERBEAT_HBBTC_BUY: 142141,
  HYPERBEAT_HBBTC_SELL: 0,
  BALANCER_V3_STABLE_SWAP: 438_360,
  HYPERBRICK_BUY: 138_531,
  HYPERBRICK_SELL: 147_114,
  HYPERBRICK_BUY_MONAD: 173_164,
  HYPERBRICK_SELL_MONAD: 183_893,
  BURVE_SELL: 3_118_227,
  BURVE_BUY: 3_118_227,
  HYPERBEAT_STABLE_BUY: 253994,
  HYPERBEAT_STABLE_SELL: 234512,
  BLUEBERRY_REDEEM: 426077,
  BLUEBERRY_DEPOSIT: 430663,
  HYPERWAVE_DEPOSIT: 161_334,
  HYPERWAVE_HLP_DEPOSIT: 212_330,
  WHLP_DEPOSIT: 103_824,
  HYBRA_V2_STABLE_BUY: 205353,
  HYBRA_V2_STABLE_SELL: 220353,
  VKHYPE_DEPOSIT: 227_412,
  STBTC_DEPOSIT: 88974,
  STBTC_REDEEM: 54516,
  LIQUID_CORE_SWAP: 173_255,
} as const satisfies Record<string, number>

export function getBaseGasCost(input: Address, output: Address): number {
  // Using raw comparison on purpose because some tests will fail as viem#isAddressEqual is too strict
  if (input.toLowerCase() === Native.address.toLowerCase()) {
    return baseGasCost.NATIVE_WRAP
  } else if (output.toLowerCase() === Native.address.toLowerCase()) {
    return baseGasCost.NATIVE_UNWRAP
  } else {
    return baseGasCost.ERC20_ERC20
  }
}

/**
 * Considers gas with margin and upper bound limit if applicable
 */
export function calculateGasMargin(
  value: number,
  routerConfig: RouterConfig,
  overrideGasMargin?: number,
): number {
  return _calculateGasMargin(
    value,
    overrideGasMargin ?? routerConfig.gasMargin,
    routerConfig.gasLimit?.hardLimit,
  )
}

function _calculateGasMargin(
  value: number,
  margin: number,
  limit?: number,
): number {
  const gasWithMargin = Math.ceil(value * (1 + margin / 100))

  if (limit === undefined) {
    return gasWithMargin
  }

  return Math.min(limit, gasWithMargin)
}

export function removeGasMargin(marginedValue: number, marginPercent: number) {
  return Math.floor(marginedValue / (1 + marginPercent / 100))
}
