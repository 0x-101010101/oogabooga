import { getAbiItem } from 'viem'
import { hyperBeatDepositVaultAbi } from './abi/index'

export const HyperBeatEventsAbi = [
  getAbiItem({
    abi: hyperBeatDepositVaultAbi,
    name: 'DepositInstant',
  }),
  getAbiItem({
    abi: hyperBeatDepositVaultAbi,
    name: 'AddPaymentToken',
  }),
  getAbiItem({
    abi: hyperBeatDepositVaultAbi,
    name: 'SetInstantFee',
  }),
  getAbiItem({
    abi: hyperBeatDepositVaultAbi,
    name: 'SetMinAmount',
  }),
]
