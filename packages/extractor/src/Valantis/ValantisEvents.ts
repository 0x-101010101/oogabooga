import { KHypeEventsAbi } from 'src/Khype/KhypeEvents'
import { getAbiItem } from 'viem'
import { valantisProtocolAbi } from './abi/soverign-factory.abi'
import { valantisSoverignPoolAbi } from './abi/soverign-pool.abi'
import { valantisStexAmmAbi } from './abi/stex-amm.abi'

export const ValantisSoverignPoolEventsAbi = [
  getAbiItem({
    abi: valantisSoverignPoolAbi,
    name: 'Swap',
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
