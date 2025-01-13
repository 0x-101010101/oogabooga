import { parseAbiItem } from 'viem'

export const HoneyFactoryListeningEventsAbi = [
  parseAbiItem(
    `event HoneyMinted(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 mintAmount)`,
  ),
  parseAbiItem(
    `event HoneyRedeemed(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 redeemAmount)`,
  ),
  parseAbiItem(
    'event VaultCreated(address indexed vault, address indexed asset)',
  ),
  parseAbiItem('event MintRateSet(address indexed asset, uint256 rate)'),
  parseAbiItem('event RedeemRateSet(address indexed asset, uint256 rate)'),
]
