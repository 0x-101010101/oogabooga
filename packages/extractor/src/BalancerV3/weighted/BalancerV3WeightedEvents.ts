import { getAbiItem } from 'viem'
import { BALANCERV3_VAULT_ABI } from '../abi/BalancerV3Vault.abi'

export const balancerWeightedVaultEvents = [
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'Swap',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'LiquidityAdded',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'LiquidityRemoved',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'SwapFeePercentageChanged',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'AggregateSwapFeePercentageChanged',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'SwapFeePercentageChanged',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'VaultAuxiliary',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'PoolPausedStateChanged',
  }),
  getAbiItem({
    abi: BALANCERV3_VAULT_ABI,
    name: 'PoolRegistered',
  }),
]
