import { getAbiItem } from 'viem'
import { lHyppeAccountantAbi } from './abis'

export const LHypeEvents = [
  getAbiItem({ abi: lHyppeAccountantAbi, name: 'ExchangeRateUpdated' }),
]
