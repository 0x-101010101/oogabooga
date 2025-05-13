import { parseAbiItem } from 'abitype'

export const BrownFiEventsAbi = [
  parseAbiItem('event Sync(uint112 reserve0, uint112 reserve1)'),
]
export const BrownFiFactoryAbi = [
  parseAbiItem('function allPairsLength() external view returns (uint)'),
  parseAbiItem('function allPairs(uint256) external view returns (address)'),
]

export const BrownFiPoolEventsAbi = [
  parseAbiItem(
    'event PairCreated(address indexed token0, address indexed token1, address pair, uint)',
  ),
]
