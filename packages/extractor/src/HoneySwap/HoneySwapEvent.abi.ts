import { parseAbiItem } from 'viem'

export const MarginalEventAbi = [
  parseAbiItem(
    `event HoneyMinted(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 mintAmount)`,
  ),
  parseAbiItem(
    `event HoneyRedeemed(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 redeemAmount)`,
  ),
]
