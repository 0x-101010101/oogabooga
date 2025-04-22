import { getAbiItem } from 'viem'
import { OBRIC_POOL_ABI } from './ObricPool.abi'

export const ObricEvents = [
  getAbiItem({ abi: OBRIC_POOL_ABI, name: 'StateEvent' }),
]
