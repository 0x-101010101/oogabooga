import { getAbiItem } from 'viem'
import { PMarketABI } from './PMarket.abi'
import { PYAbi } from './PY.abi'
import { PendleFactoryV3Abi } from './PendleFactoryV3.abi'

export const PendleFactoryEvents = [
  getAbiItem({
    abi: PendleFactoryV3Abi,
    name: 'NewTreasuryAndFeeReserve',
  }),
]

export const PendleMarketEvents = [
  getAbiItem({
    abi: PMarketABI,
    name: 'Mint',
  }),
  getAbiItem({
    abi: PMarketABI,
    name: 'Burn',
  }),
  getAbiItem({
    abi: PMarketABI,
    name: 'Swap',
  }),
  getAbiItem({
    abi: PMarketABI,
    name: 'UpdateImpliedRate',
  }),
]

export const PendlePyEvents = [
  getAbiItem({
    abi: PYAbi,
    name: 'NewInterestIndex',
  }),
]

export const PendleEvents = [
  ...PendleFactoryEvents,
  ...PendleMarketEvents,
  ...PendlePyEvents,
]
