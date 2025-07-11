import { getAbiItem } from 'viem'
import { VelodromeFactoryAbi } from './abi/VelodromeFactory.abi'
import { VelodromePoolAbi } from './abi/VelodromePool.abi'

export const VelodromeEventsListenAbi = [
  getAbiItem({
    abi: VelodromeFactoryAbi,
    name: 'SetCustomFee',
  }),
  getAbiItem({
    abi: VelodromePoolAbi,
    name: 'Sync',
  }),
]
