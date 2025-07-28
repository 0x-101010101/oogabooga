import { getAbiItem } from 'viem'
import { stakingManagerAbi, validatorManagerAbi } from './abi'

export const KHypeEventsAbi = [
  getAbiItem({
    abi: stakingManagerAbi,
    name: 'StakeReceived',
  }),
  getAbiItem({
    abi: stakingManagerAbi,
    name: 'WithdrawalQueued',
  }),
  getAbiItem({
    abi: stakingManagerAbi,
    name: 'WithdrawalConfirmed',
  }),
  getAbiItem({
    abi: validatorManagerAbi,
    name: 'SlashingEventReported',
  }),
  getAbiItem({
    abi: validatorManagerAbi,
    name: 'RewardEventReported',
  }),
]
