import { parseAbiItem } from 'viem'

export const HoneyFactoryAbi = [
  parseAbiItem('function registeredAssets(uint256 index) returns (address)'),
  parseAbiItem('function numRegisteredAssets() returns (uint256)'),
  parseAbiItem('function getMintRate(address asset) returns (uint256)'),
  parseAbiItem('function getRedeemRate(address asset) returns (uint256)'),
  parseAbiItem('function vaults(address asset) returns (address)'),
]
