import { getAbiItem } from 'viem'
import { OrigamiV2ManagerAbi, OrigamiV2VaultAbi } from './OrigamiV2VaultAbi'

export const OrigamiV2ManagerEventsAbi = [
  getAbiItem({
    abi: OrigamiV2ManagerAbi,
    name: 'AssetStaked',
  }),
  getAbiItem({
    abi: OrigamiV2ManagerAbi,
    name: 'AssetWithdrawn',
  }),
  getAbiItem({
    abi: OrigamiV2ManagerAbi,
    name: 'FeeBpsSet',
  }),
]

export const OrigamiV2VaultEventsAbi = [
  getAbiItem({
    abi: OrigamiV2VaultAbi,
    name: 'ManagerSet',
  }),
]

export const OrigamiV2EventsAbi = [
  ...OrigamiV2ManagerEventsAbi,
  ...OrigamiV2VaultEventsAbi,
]
