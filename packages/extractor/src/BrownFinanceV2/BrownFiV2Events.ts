import { getAbiItem } from 'viem'
import { PairV2Abi } from './BrownFiV2.abi'

export const brownFiV2Events = [
  getAbiItem({
    abi: PairV2Abi,
    name: 'Sync',
  }),
]
