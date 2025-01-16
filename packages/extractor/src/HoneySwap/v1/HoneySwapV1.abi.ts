import { parseAbiItem } from 'viem'

export enum HoneyV1FactoryEvents {
  VAULT_CREATED = 'VaultCreated',
  HONEY_MINTED = 'HoneyMinted',
  HONEY_REDEEMED = 'HoneyRedeemed',
  MINT_RATE_SET = 'MintRateSet',
  REDEEM_RATE_SET = 'RedeemRateSet',
}

export enum HoneyV1FactoryFunctions {
  REGISTERED_ASSETS = 'registeredAssets',
  NUM_REGISTERED_ASSETS = 'numRegisteredAssets',
  GET_MINT_RATE = 'getMintRate',
  GET_REDEEM_RATE = 'getRedeemRate',
  VAULTS = 'vaults',
}

export const HoneyV1EventsToAbiMap = {
  [HoneyV1FactoryEvents.VAULT_CREATED]: parseAbiItem(
    'event VaultCreated(address indexed vault, address indexed asset)',
  ),
  [HoneyV1FactoryEvents.HONEY_MINTED]: parseAbiItem(
    'event HoneyMinted(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 mintAmount)',
  ),
  [HoneyV1FactoryEvents.HONEY_REDEEMED]: parseAbiItem(
    'event HoneyRedeemed(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 redeemAmount)',
  ),
  [HoneyV1FactoryEvents.MINT_RATE_SET]: parseAbiItem(
    'event MintRateSet(address indexed asset, uint256 rate)',
  ),
  [HoneyV1FactoryEvents.REDEEM_RATE_SET]: parseAbiItem(
    'event RedeemRateSet(address indexed asset, uint256 rate)',
  ),
}

export const HoneyV1FnsToAbiMap = {
  [HoneyV1FactoryFunctions.REGISTERED_ASSETS]: parseAbiItem(
    'function registeredAssets(uint256 index) returns (address)',
  ),
  [HoneyV1FactoryFunctions.NUM_REGISTERED_ASSETS]: parseAbiItem(
    'function numRegisteredAssets() returns (uint256)',
  ),
  [HoneyV1FactoryFunctions.GET_MINT_RATE]: parseAbiItem(
    'function getMintRate(address asset) returns (uint256)',
  ),
  [HoneyV1FactoryFunctions.GET_REDEEM_RATE]: parseAbiItem(
    'function getRedeemRate(address asset) returns (uint256)',
  ),
  [HoneyV1FactoryFunctions.VAULTS]: parseAbiItem(
    'function vaults(address asset) returns (address)',
  ),
}

export const honeyV1FactoryAbi = Object.values(HoneyV1FnsToAbiMap)
export const honeyV1EventsAbi = Object.values(HoneyV1EventsToAbiMap)
