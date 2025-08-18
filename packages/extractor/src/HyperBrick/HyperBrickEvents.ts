import { getAbiItem } from 'viem'
import { HyperBrickPairABI, hyperBrickFactoryAbi } from './abi'

export const HyperBrickFiEventsAbi = [
  getAbiItem({
    abi: hyperBrickFactoryAbi,
    name: 'LBPairCreated',
  }),
  getAbiItem({
    abi: HyperBrickPairABI,
    name: 'Swap',
  }),
  getAbiItem({
    abi: HyperBrickPairABI,
    name: 'DepositedToBins',
  }),
  getAbiItem({
    abi: HyperBrickPairABI,
    name: 'WithdrawnFromBins',
  }),
]
