import { getAbiItem } from 'viem'
import {
  NablaCurveAbi,
  NablaEffectiveAbi,
  NablaOracleAbi,
  NablaPortalAbi,
  NablaPortalMonadAbi,
  NablaRouterAbi,
  NablaSwapPoolAbi,
} from './abis'

export const NablaEvents = [
  getAbiItem({
    abi: NablaEffectiveAbi,
    name: 'ReserveUpdated',
  }),
  getAbiItem({
    abi: NablaEffectiveAbi,
    name: 'SwapFeesSet',
  }),
  getAbiItem({
    abi: NablaEffectiveAbi,
    name: 'AssetRegistered',
  }),
  getAbiItem({
    abi: NablaEffectiveAbi,
    name: 'AssetUnregistered',
  }),
  getAbiItem({
    abi: NablaEffectiveAbi,
    name: 'TokenRegistered',
  }),
  getAbiItem({
    abi: NablaOracleAbi,
    name: 'PriceFeedUpdate',
  }),
]

export const NablaPortalAbiItems = [
  getAbiItem({
    abi: NablaPortalAbi,
    name: 'getRouters',
  }),
  getAbiItem({
    abi: NablaPortalAbi,
    name: 'getRouterAssets',
  }),
]

export const NablaPortalMonadAbiItems = [
  getAbiItem({
    abi: NablaPortalMonadAbi,
    name: 'getRouters',
  }),
  getAbiItem({
    abi: NablaPortalMonadAbi,
    name: 'getRouterPools',
  }),
]

export const NablaCurveAbiItems = [
  getAbiItem({
    abi: NablaCurveAbi,
    name: 'params',
  }),
]

export const NablaOracleAbiItems = [
  getAbiItem({
    abi: NablaOracleAbi,
    name: 'addressToAsset',
  }),
  getAbiItem({
    abi: NablaOracleAbi,
    name: 'assetToPriceFeedId',
  }),
]

export const NablaRouterAbiItems = [
  getAbiItem({
    abi: NablaRouterAbi,
    name: 'oracleAdapter',
  }),
  getAbiItem({
    abi: NablaRouterAbi,
    name: 'poolByAsset',
  }),
]

export const NablaSwapPoolAbiItems = [
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'reserve',
  }),
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'reserveWithSlippage',
  }),
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'totalLiabilities',
  }),
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'swapFees',
  }),
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'slippageCurve',
  }),
  getAbiItem({
    abi: NablaSwapPoolAbi,
    name: 'maxCoverageRatioForSwapIn',
  }),
]
