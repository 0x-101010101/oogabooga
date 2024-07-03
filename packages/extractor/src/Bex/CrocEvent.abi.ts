import { parseAbiItem, parseAbiParameters } from 'viem'

export const BexCrocEventAbi = [
  parseAbiItem(
    'event CrocSwap(address indexed base, address indexed quote, uint256 poolIdx, bool isBuy, bool inBaseQty, uint128 qty, uint16 tip, uint128 limitPrice, uint128 minOut, uint8 reserveFlags, int128 baseFlow, int128 quoteFlow)',
  ),
  parseAbiItem(
    'event CrocWarmCmd(bytes input, int128 baseFlow, int128 quoteFlow)',
  ),
]

export const CrocWarmCmdInputAbiParameters = parseAbiParameters(
  'uint8,address,address,uint256,int24,int24,uint128,uint128,uint128,uint8,address',
)
