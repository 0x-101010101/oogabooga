import { parseAbiItem } from 'abitype'

export const HyperBrickFiEventsAbi = [
  parseAbiItem(
    'event PairCreated(address indexed token0, address indexed token1, address pair, uint)',
  ),
]
