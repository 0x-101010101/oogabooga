import { getAbiItem } from 'viem'
import { PoolABI } from './abi/PoolAbi'

export const WoofiEventsAbi = [
  getAbiItem({
    abi: PoolABI,
    name: 'WooSwap',
  }),
]
