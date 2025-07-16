import { getAbiItem } from 'viem'
import { CURVE_STABLE_POOL_NG_FACTORY_ABI } from './abis/CurveStablePoolNGFactory.abi'
import { CURVE_STABLE_POOL_NG_ABI } from './CurveStablePool.abi'

export const curveStablePoolNGEvents = [
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'RampA',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'TokenExchange',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'TokenExchangeUnderlying',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'AddLiquidity',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'RemoveLiquidity',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'RemoveLiquidityOne',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'RemoveLiquidityImbalance',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'StopRampA',
  }),
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_ABI,
    name: 'ApplyNewFee',
  }),
]

export const curveStablePoolNGFactoryEvents = [
  getAbiItem({
    abi: CURVE_STABLE_POOL_NG_FACTORY_ABI,
    name: 'PlainPoolDeployed',
  }),
]
