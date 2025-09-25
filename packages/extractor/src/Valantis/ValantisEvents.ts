import { getAbiItem } from 'viem'
import { KHypeEventsAbi } from '../Khype/KhypeEvents'
import { valantisProtocolAbi } from './abi/soverign-factory.abi'
import { valantisSoverignPoolAbi } from './abi/soverign-pool.abi'
import { valantisStexAmmAbi } from './abi/stex-amm.abi'

export const ValantisSoverignPoolEventsAbi = [
  getAbiItem({
    abi: valantisSoverignPoolAbi,
    name: 'Swap',
  }),
  getAbiItem({
    abi: valantisSoverignPoolAbi,
    name: 'DepositLiquidity',
  }),
  getAbiItem({
    abi: valantisSoverignPoolAbi,
    name: 'WithdrawLiquidity',
  }),
]

export const ValantisStexAMMEventsAbi = [
  getAbiItem({
    abi: valantisStexAmmAbi,
    name: 'Withdraw',
  }),
  getAbiItem({
    abi: valantisStexAmmAbi,
    name: 'Deposit',
  }),
]

export const ValantisFactoryEventsAbi = [
  getAbiItem({
    abi: valantisProtocolAbi,
    name: 'SovereignPoolDeployed',
  }),
]

export const ValantisStakingManagerEvents = [
  getAbiItem({
    abi: valantisProtocolAbi,
    name: 'SovereignPoolDeployed',
  }),
]

export const ValantisEventsAbi = [
  ...ValantisFactoryEventsAbi,
  ...ValantisSoverignPoolEventsAbi,
  ...ValantisStexAMMEventsAbi,
  ...KHypeEventsAbi,
]
