import { parseAbiItem } from 'viem'

export enum HoneyFactoryEvents {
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

export const HoneyEventsToAbiMap = {
  [HoneyFactoryEvents.VAULT_CREATED]: parseAbiItem(
    'event VaultCreated(address indexed vault, address indexed asset)',
  ),
  [HoneyFactoryEvents.HONEY_MINTED]: parseAbiItem(
    'event HoneyMinted(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 mintAmount)',
  ),
  [HoneyFactoryEvents.HONEY_REDEEMED]: parseAbiItem(
    'event HoneyRedeemed(address indexed from, address indexed to, address indexed asset, uint256 assetAmount, uint256 redeemAmount)',
  ),
  [HoneyFactoryEvents.MINT_RATE_SET]: parseAbiItem(
    'event MintRateSet(address indexed asset, uint256 rate)',
  ),
  [HoneyFactoryEvents.REDEEM_RATE_SET]: parseAbiItem(
    'event RedeemRateSet(address indexed asset, uint256 rate)',
  ),
  [HoneyFactoryEvents.MINT_SHARES_TO_RECAPITALIZE_SET]: parseAbiItem(
    'event MinSharesToRecapitalizeSet(uint256 minShareAmount)',
  ),
  [HoneyFactoryEvents.RECAPITALIZE_BALANCE_THRESHOLD_SET]: parseAbiItem(
    'event RecapitalizeBalanceThresholdSet(address asset, uint256 target)',
  ),
  [HoneyFactoryEvents.REFERENCE_COLLATERAL_SET]: parseAbiItem(
    'event ReferenceCollateralSet(address old, address asset)',
  ),
  [HoneyFactoryEvents.LIQUIDATION_STATUS_SET]: parseAbiItem(
    'event LiquidationStatusSet(bool enabled)',
  ),
  [HoneyFactoryEvents.DEPEG_OFFSETS_SET]: parseAbiItem(
    'event DepegOffsetsSet(address asset, uint256 lower, uint256 upper)',
  ),
  [HoneyFactoryEvents.BASKET_MODE_FORCED]: parseAbiItem(
    'event BasketModeForced(bool forced)',
  ),
  [HoneyFactoryEvents.MAX_FEED_DELAY_SET]: parseAbiItem(
    'event MaxFeedDelaySet(uint256 maxFeedDelay)',
  ),
  [HoneyFactoryEvents.LIQUIDATION_RATE_SET]: parseAbiItem(
    'event LiquidationRateSet(address asset, uint256 rate)',
  ),
  [HoneyFactoryEvents.GLOBAL_CAP_SET]: parseAbiItem(
    'event GlobalCapSet(uint256 globalCap)',
  ),
  [HoneyFactoryEvents.RELATIVE_CAP_SET]: parseAbiItem(
    'event RelativeCapSet(address asset, uint256 relativeCap)',
  ),
  [HoneyFactoryEvents.LIQUIDATED]: parseAbiItem(
    'event Liquidated(address badAsset, address goodAsset, uint256 amount, address sender)',
  ),
  [HoneyFactoryEvents.RECAPITALIZED]: parseAbiItem(
    'event Recapitalized(address asset, uint256 amount, address sender)',
  ),
}
