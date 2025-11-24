import { parseAbiItem } from 'abitype'

export const UniV2EventsListenAbi = [
  parseAbiItem('event Sync(uint112 reserve0, uint112 reserve1)'),
]

export const PinotEventsAbi = [parseAbiItem('event Fee(uint256 newFee)')]

export const PinotPairAbi = [
  parseAbiItem('function feeBP() external view returns (uint256)'),
]

export const UniV2FactoryAbi = [
  parseAbiItem('function allPairsLength() external view returns (uint)'),
  parseAbiItem('function allPairs(uint256) external view returns (address)'),
]
