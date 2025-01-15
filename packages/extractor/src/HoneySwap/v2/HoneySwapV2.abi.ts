import { parseAbiItem } from 'viem'

export enum HoneyV2FactoryEvents {
  VAULT_CREATED = 'VaultCreated',
  HONEY_MINTED = 'HoneyMinted',
  HONEY_REDEEMED = 'HoneyRedeemed',
  MINT_RATE_SET = 'MintRateSet',
  REDEEM_RATE_SET = 'RedeemRateSet',
  MINT_SHARES_TO_RECAPITALIZE_SET = 'MinSharesToRecapitalizeSet',
  RECAPITALIZE_BALANCE_THRESHOLD_SET = 'RecapitalizeBalanceThresholdSet',
  REFERENCE_COLLATERAL_SET = 'ReferenceCollateralSet',
  LIQUIDATION_STATUS_SET = 'LiquidationStatusSet',
  DEPEG_OFFSETS_SET = 'DepegOffsetsSet',
  BASKET_MODE_FORCED = 'BasketModeForced',
  MAX_FEED_DELAY_SET = 'MaxFeedDelaySet',
  LIQUIDATION_RATE_SET = 'LiquidationRateSet',
  GLOBAL_CAP_SET = 'GlobalCapSet',
  RELATIVE_CAP_SET = 'RelativeCapSet',
  LIQUIDATED = 'Liquidated',
  RECAPITALIZED = 'Recapitalized',
}

export enum HoneyV2FactoryFunctions {
  REGISTERED_ASSETS = 'registeredAssets',
  NUM_REGISTERED_ASSETS = 'numRegisteredAssets',
  MINT_RATES = 'mintRates',
  REDEEM_RATES = 'redeemRates',
  VAULTS = 'vaults',
  FORCED_BASKET_MODE = 'forcedBasketMode',
  FEE_RECIEVER = 'feeReceiver',
  POL_FEE_COLLECTOR = 'polFeeCollector',
  PRICE_ORACLE = 'priceOracle',
  IS_BASKET_MODE_ENABLED = 'isBasketModeEnabled',
}

export const HoneyV2EventsToAbiMap = {
  [HoneyV2FactoryEvents.VAULT_CREATED]: parseAbiItem(
    'event VaultCreated(address indexed vault, address indexed asset)',
  ),
  [HoneyV2FactoryEvents.HONEY_MINTED]: parseAbiItem(
    'event HoneyMinted(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 mintAmount)',
  ),
  [HoneyV2FactoryEvents.HONEY_REDEEMED]: parseAbiItem(
    'event HoneyRedeemed(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 redeemAmount)',
  ),
  [HoneyV2FactoryEvents.MINT_RATE_SET]: parseAbiItem(
    'event MintRateSet(address indexed asset, uint256 rate)',
  ),
  [HoneyV2FactoryEvents.REDEEM_RATE_SET]: parseAbiItem(
    'event RedeemRateSet(address indexed asset, uint256 rate)',
  ),
  [HoneyV2FactoryEvents.MINT_SHARES_TO_RECAPITALIZE_SET]: parseAbiItem(
    'event MinSharesToRecapitalizeSet(uint256 minShareAmount)',
  ),
  [HoneyV2FactoryEvents.RECAPITALIZE_BALANCE_THRESHOLD_SET]: parseAbiItem(
    'event RecapitalizeBalanceThresholdSet(address asset, uint256 target)',
  ),
  [HoneyV2FactoryEvents.REFERENCE_COLLATERAL_SET]: parseAbiItem(
    'event ReferenceCollateralSet(address old, address asset)',
  ),
  [HoneyV2FactoryEvents.LIQUIDATION_STATUS_SET]: parseAbiItem(
    'event LiquidationStatusSet(bool enabled)',
  ),
  [HoneyV2FactoryEvents.DEPEG_OFFSETS_SET]: parseAbiItem(
    'event DepegOffsetsSet(address asset, uint256 lower, uint256 upper)',
  ),
  [HoneyV2FactoryEvents.BASKET_MODE_FORCED]: parseAbiItem(
    'event BasketModeForced(bool forced)',
  ),
  [HoneyV2FactoryEvents.MAX_FEED_DELAY_SET]: parseAbiItem(
    'event MaxFeedDelaySet(uint256 maxFeedDelay)',
  ),
  [HoneyV2FactoryEvents.LIQUIDATION_RATE_SET]: parseAbiItem(
    'event LiquidationRateSet(address asset, uint256 rate)',
  ),
  [HoneyV2FactoryEvents.GLOBAL_CAP_SET]: parseAbiItem(
    'event GlobalCapSet(uint256 globalCap)',
  ),
  [HoneyV2FactoryEvents.RELATIVE_CAP_SET]: parseAbiItem(
    'event RelativeCapSet(address asset, uint256 relativeCap)',
  ),
  [HoneyV2FactoryEvents.LIQUIDATED]: parseAbiItem(
    'event Liquidated(address badAsset, address goodAsset, uint256 amount, address sender)',
  ),
  [HoneyV2FactoryEvents.RECAPITALIZED]: parseAbiItem(
    'event Recapitalized(address asset, uint256 amount, address sender)',
  ),
}

export const HoneyV2FnsToAbiMap = {
  [HoneyV2FactoryFunctions.REGISTERED_ASSETS]: parseAbiItem(
    'function registeredAssets(uint256 index) returns (address)',
  ),
  [HoneyV2FactoryFunctions.NUM_REGISTERED_ASSETS]: parseAbiItem(
    'function numRegisteredAssets() returns (uint256)',
  ),
  [HoneyV2FactoryFunctions.MINT_RATES]: parseAbiItem(
    'function mintRates(address asset) returns (uint256)',
  ),
  [HoneyV2FactoryFunctions.REDEEM_RATES]: parseAbiItem(
    'function redeemRates(address asset) returns (uint256)',
  ),
  [HoneyV2FactoryFunctions.VAULTS]: parseAbiItem(
    'function vaults(address asset) returns (address)',
  ),
  [HoneyV2FactoryFunctions.FORCED_BASKET_MODE]: parseAbiItem(
    'function forcedBasketMode() returns (bool)',
  ),
  [HoneyV2FactoryFunctions.FEE_RECIEVER]: parseAbiItem(
    'function feeReceiver() returns (address)',
  ),
  [HoneyV2FactoryFunctions.POL_FEE_COLLECTOR]: parseAbiItem(
    'function polFeeCollector() returns (address)',
  ),
  [HoneyV2FactoryFunctions.PRICE_ORACLE]: parseAbiItem(
    'function priceOracle() returns (address)',
  ),
  [HoneyV2FactoryFunctions.IS_BASKET_MODE_ENABLED]: parseAbiItem(
    'function isBasketModeEnabled(bool isMint) returns (bool basketMode)',
  ),
}

export const honeyV2FactoryAbi = Object.values(HoneyV2FnsToAbiMap)
export const honeyV2EventsAbi = Object.values(HoneyV2EventsToAbiMap)
