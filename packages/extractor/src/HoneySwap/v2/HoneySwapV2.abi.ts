import { getAbiItem } from 'viem'
import { HoneySwapV2FactoryAbi } from './abi'

export enum HoneyV2FactoryEvents {
  VAULT_CREATED = 'VaultCreated',
  HONEY_MINTED = 'HoneyMinted',
  HONEY_REDEEMED = 'HoneyRedeemed',
  MINT_RATE_SET = 'MintRateSet',
  REDEEM_RATE_SET = 'RedeemRateSet',
  LIQUIDATED = 'Liquidated',
  RECAPITALIZED = 'Recapitalized',
  BASKET_MODE_FORCED = 'BasketModeForced',
  COLLATERAL_ASSET_STATUS_SET = 'CollateralAssetStatusSet',
  DEPEG_OFFSETS_SET = 'DepegOffsetsSet',
  REFERENCE_COLLATERAL_SET = 'ReferenceCollateralSet',
  GLOBAL_CAP_SET = 'GlobalCapSet',
}

export enum HoneyV2FactoryFunctions {
  REGISTERED_ASSETS = 'registeredAssets',
  NUM_REGISTERED_ASSETS = 'numRegisteredAssets',
  MINT_RATES = 'mintRates',
  REDEEM_RATES = 'redeemRates',
  VAULTS = 'vaults',
  FORCED_BASKET_MODE = 'forcedBasketMode',
  IS_BASKET_MODE_ENABLED = 'isBasketModeEnabled',
  IS_BAD_COLLATERAL_ASSET = 'isBadCollateralAsset',
  GET_WEIGHTS = 'getWeights',
  COLLECTED_FEES = 'collectedFees',
  GLOBAL_CAP = 'globalCap',
  RELATIVE_CAP = 'relativeCap',
  REFERENCE_COLLATERAL = 'referenceCollateral',
}

export const honeyV2EventsAbi = [
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'VaultCreated',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'HoneyMinted',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'HoneyRedeemed',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'MintRateSet',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'RedeemRateSet',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'Liquidated',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'Recapitalized',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'BasketModeForced',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'CollateralAssetStatusSet',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'ReferenceCollateralSet',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'GlobalCapSet',
  }),
  getAbiItem({
    abi: HoneySwapV2FactoryAbi,
    name: 'DepegOffsetsSet',
  }),
]
