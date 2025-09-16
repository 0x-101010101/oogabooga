import { getAbiItem } from 'viem'
import { AccountantAbi } from './abi/Accountant.abi'

export const BoringVaultEventsAbi = [
  getAbiItem({
    abi: AccountantAbi,
    name: 'ExchangeRateUpdated',
  }),
]
