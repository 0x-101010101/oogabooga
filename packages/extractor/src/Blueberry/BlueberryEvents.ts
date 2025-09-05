import { getAbiItem } from 'viem'
import { hyperVaultRouterAbi } from './abi/HyperVaultRouter.abi'

export const BlueberryEventsAbi = [
  getAbiItem({
    abi: hyperVaultRouterAbi,
    name: 'Deposit',
  }),
  getAbiItem({
    abi: hyperVaultRouterAbi,
    name: 'Redeem',
  }),
  getAbiItem({
    abi: hyperVaultRouterAbi,
    name: 'AssetAdded',
  }),
  getAbiItem({
    abi: hyperVaultRouterAbi,
    name: 'AssetRemoved',
  }),
  getAbiItem({
    abi: hyperVaultRouterAbi,
    name: 'WithdrawAssetUpdated',
  }),
]
