import { parseAbiItem } from 'viem'

export enum HoneyV2PriceFunctions {
  FEEDS = 'feeds',
}

export const HoneyV2PriceFnsToAbiMap = {
  [HoneyV2PriceFunctions.FEEDS]: parseAbiItem(
    'function feeds(address asset) returns (bytes32 id)',
  ),
}

export const honeyPriceFeedAbi = Object.values(HoneyV2PriceFnsToAbiMap)
