import { getAbiItem } from 'viem'
import { stakingAccountantAbi } from '../Valantis/abi/staking-accountant.abi'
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
  getAbiItem({
    abi: stakingAccountantAbi,
    name: 'StakeRecorded',
  }),
  getAbiItem({
    abi: stakingAccountantAbi,
    name: 'ClaimRecorded',
  }),
]
