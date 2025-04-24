import { getAbiItem } from 'viem'
import { IBeraAbi } from './IBeraAbi'
import { IBeraFeeReceivorAbi } from './IBeraFeeReceivorAbi'

export const IBeraEventsAbi = [
  getAbiItem({
    abi: IBeraAbi,
    name: 'Mint',
  }),
  getAbiItem({
    abi: IBeraAbi,
    name: 'Burn',
  }),
  getAbiItem({
    abi: IBeraAbi,
    name: 'Sweep',
  }),
  getAbiItem({
    abi: IBeraAbi,
    name: 'SetFeeShareholders',
  }),
]

export const IBeraFeeReceivorEventsAbi = [
  getAbiItem({
    abi: IBeraFeeReceivorAbi,
    name: 'Sweep',
  }),
  getAbiItem({
    abi: IBeraFeeReceivorAbi,
    name: 'Collect',
  }),
]

export const IBeraEvents = [...IBeraFeeReceivorEventsAbi, ...IBeraEventsAbi]
