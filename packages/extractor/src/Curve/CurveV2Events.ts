import { getAbiItem } from 'viem'
import { CURVE_V2_POOL_ABI } from './abis/CurveV2.abi'
import { CURVE_V2_POOL_FACTORY_ABI } from './abis/CurveV2Factory.abi'

export const curveV2Events = [
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'TokenExchange',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'AddLiquidity',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'RemoveLiquidity',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'RemoveLiquidityOne',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'NewParameters',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'RampAgamma',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'StopRampA',
  }),
  getAbiItem({
    abi: CURVE_V2_POOL_ABI,
    name: 'ClaimAdminFee',
  }),
]

export const curveV2FactoryEvents = [
  getAbiItem({
    abi: CURVE_V2_POOL_FACTORY_ABI,
    name: 'TwocryptoPoolDeployed',
  }),
]
