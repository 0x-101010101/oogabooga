import { AddressSet } from '@oogabooga/core'
import { HONEY_ADDRESS, USDC_ADDRESS, USDT0_ADDRESS } from '@oogabooga/graph'
import { ChainId } from '@oogabooga/graph/chain'
import type { RouterConfig } from '@oogabooga/graph/config'
import { getAddress, parseEther } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'
import type { NodeEnv } from '../env-vars'
import type {
  CommonConfig,
  CommonConfigSupportedChainId,
  FeeRelayerChainId,
  FeeRelayerConfig,
  GlobalConfig,
  SourceChainConfig,
  SupportedChainId,
} from '../types'

export const globalConfigs = {
  local: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
  development: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
  production: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xB2C89ea4020c239CbF0A4fFe39b900d36910E481',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
} as const satisfies Record<NodeEnv, GlobalConfig>

export const sourceChainConfigs = {
  local: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0xe8FeED179049b5275A7C94DD2AF685d4975f2183',
      oogaStakedTokenAddress: '0x713a91512Df8c43f74F9C4fcc34E54F32441D97C',
      oogaTokenAddress: '0xD4A74030f7BB43bdB349Cc27aAbe791d8Ccb7237',
      remoteFeeReceiver: '0x4f2e0558d148CA8a752BF4E1BDf262e5394D4B98',
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744482618,
    },
  },
  development: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
      oogaStakedTokenAddress: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
      oogaTokenAddress: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
      remoteFeeReceiver: '0x4f2e0558d148CA8a752BF4E1BDf262e5394D4B98',
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744552678,
    },
  },
  production: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
      oogaStakedTokenAddress: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
      oogaTokenAddress: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
      remoteFeeReceiver: '0x4f2e0558d148CA8a752BF4E1BDf262e5394D4B98',
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744552678,
    },
  },
} as Record<NodeEnv, Record<SupportedChainId, SourceChainConfig>>

export const commonConfigs = {
  local: {
    [ChainId.BERACHAIN]: {
      obFeeVault: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0xd5640f3C730913aBDf1B317e7294505Ad46A66A6',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.HYPER_EVM]: {
      obFeeVault: '0x1B6Fa7702Db72F1F11BE1f4cCB9C5523e87f84E3',
      obFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.MONAD]: {
      obFeeVault: '0x0C5754d882E44c9789574c9821b4F74aAb34f799',
      obFeeManager: '0x27115D1ea23d0dbeC1146794a2E02FdDBC7C8Da5',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
  },
  development: {
    [ChainId.BERACHAIN]: {
      obFeeVault: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0xd5640f3C730913aBDf1B317e7294505Ad46A66A6',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.HYPER_EVM]: {
      obFeeVault: '0x1B6Fa7702Db72F1F11BE1f4cCB9C5523e87f84E3',
      obFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.MONAD]: {
      obFeeVault: '0x0C5754d882E44c9789574c9821b4F74aAb34f799',
      obFeeManager: '0x27115D1ea23d0dbeC1146794a2E02FdDBC7C8Da5',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
  },
  production: {
    [ChainId.BERACHAIN]: {
      obFeeVault: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0xd5640f3C730913aBDf1B317e7294505Ad46A66A6',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.HYPER_EVM]: {
      obFeeVault: '0x1B6Fa7702Db72F1F11BE1f4cCB9C5523e87f84E3',
      obFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
    [ChainId.MONAD]: {
      obFeeVault: '0x0C5754d882E44c9789574c9821b4F74aAb34f799',
      obFeeManager: '0x27115D1ea23d0dbeC1146794a2E02FdDBC7C8Da5',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
    },
  },
} as Record<NodeEnv, Record<CommonConfigSupportedChainId, CommonConfig>>

export const feeRelayerConfigs = {
  local: {
    [ChainId.HYPER_EVM]: {
      remoteFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
    },
  },
  development: {
    [ChainId.HYPER_EVM]: {
      remoteFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
    },
  },
  production: {
    [ChainId.HYPER_EVM]: {
      remoteFeeManager: '0xA4aE18CC83f877f49a93D7b8932cF359beD4c66E',
    },
  },
} as Record<NodeEnv, Record<FeeRelayerChainId, FeeRelayerConfig>>

const nonProdRouterConfig = {
  [ChainId.BERACHAIN]: {
    useAllTokenAsBase: false,
    blacklistPools: [
      '0x02e5f501d658dded33af7a6f6c330a4be21f5a82',
      '0x71651368C85916710C4CB6E464a456c4e00273e8',
      '0x4a055aaee9066cd39923d401e27ff942a35f3dec',
      // burr bear wbera <> burr pool
      '0x6C64bD17B0645C02175dcC8FdD5dc9493ADC636D',
      // Nect <> LBGT
      '0x8E42BDd150ad7746e8B7138Cdd88A4D723658BcF',
    ].map((x) => getAddress(x)),
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.BERACHAIN],
    },
    gasLimit: undefined,
    gasMargin: 40,
    pricingMode: 'stable',
    swapFee: {
      type: 'competitor',
      code: 1,
      feePercentage: 0.00069,
      feeThreshold: BigInt(0.0015e18),
    },
  },
  [ChainId.BOTANIX]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 35,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.BOTANIX],
    },
    // No fees set up yet
    swapFee: undefined,
  },
  [ChainId.MONAD]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 100,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.MONAD],
    },
    // No fees set up yet
    swapFee: undefined,
  },
  [ChainId.HYPER_EVM]: {
    useAllTokenAsBase: true,
    blacklistPools: [
      '0x78356c061BdA8FCe7959d04BCd59072B6F7b76A5',
      // usde<>usol
      '0x6930e68F310952B39fC7aB14b8dD8bE77942a796',
      // HyperswapV3 hbhype <> usde
      '0xec14884b6245D286D02F988adC7C93e4124C8e45',
      // kdkv2 wbera <> burr pool
      '0x9c64F6B329A0D75E19E340e7Fb6D4A1B03BDb949',
      '0x013dBa86A6D33e51c917059Fe4930e0069c7B987',
      '0x90f8E3127389760a937098d181d3645c53f963e8',
      '0xEF351A656197C933d7458Eb10EE7B1F76006b5C4',
      // whype<>usdt balv3stable
      '0x5557a7cbb2f35825eab8cf0781de0314546176dc',
      // whype<>usdhl balv3stable
      '0x45844d506dde1aab530b90e27570d0e60342a8da',
    ].map((x) => getAddress(x)),
    gasLimit: {
      beforeMargin: 2_500_000,
      hardLimit: 2_000_000,
    },
    gasMarginExceptions: {
      tokens: new AddressSet([
        // bbhlp
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
      ]),
      margin: 100,
    },
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDT0_ADDRESS[ChainId.HYPER_EVM],
    },
    gasMargin: 35,
    pricingMode: 'stable',
    // swapFee: {
    //   type: 'constant',
    //   code: 1,
    //   feePercentage: 0.00069,
    // },
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 40,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: HONEY_ADDRESS[ChainId.BERACHAIN_BEPOLIA],
    },
  },
} satisfies Record<ChainId, RouterConfig>

const prodRouterConfig = {
  [ChainId.BERACHAIN]: {
    useAllTokenAsBase: false,
    blacklistPools: [
      '0x02e5f501d658dded33af7a6f6c330a4be21f5a82',
      '0x71651368C85916710C4CB6E464a456c4e00273e8',
      '0x4a055aaee9066cd39923d401e27ff942a35f3dec',
      // kdkv2 wbera <> burr pool
      '0x9c64F6B329A0D75E19E340e7Fb6D4A1B03BDb949',
      // burr bear wbera <> burr pool
      '0x6C64bD17B0645C02175dcC8FdD5dc9493ADC636D',
      // Nect <> LBGT
      '0x8E42BDd150ad7746e8B7138Cdd88A4D723658BcF',
    ].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 35,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.BERACHAIN],
    },
    swapFee: {
      type: 'competitor',
      code: 1,
      feePercentage: 0.00069,
      feeThreshold: BigInt(0.0015e18),
    },
  },
  [ChainId.BOTANIX]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 35,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.BOTANIX],
    },
    // No fees set up yet
    swapFee: undefined,
  },
  [ChainId.MONAD]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 100,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDC_ADDRESS[ChainId.MONAD],
    },
    // No fees set up yet
    swapFee: undefined,
  },
  [ChainId.HYPER_EVM]: {
    useAllTokenAsBase: true,
    blacklistPools: [
      '0x78356c061BdA8FCe7959d04BCd59072B6F7b76A5',
      // usde<>usol
      '0x6930e68F310952B39fC7aB14b8dD8bE77942a796',
      // HyperswapV3 hbhype <> usde
      '0xec14884b6245D286D02F988adC7C93e4124C8e45',
      '0x013dBa86A6D33e51c917059Fe4930e0069c7B987',
      '0x90f8E3127389760a937098d181d3645c53f963e8',
      '0xEF351A656197C933d7458Eb10EE7B1F76006b5C4',
      // whype<>usdt balv3stable
      '0x5557a7cbb2f35825eab8cf0781de0314546176dc',
      // whype<>usdhl balv3stable
      '0x45844d506dde1aab530b90e27570d0e60342a8da',
    ].map((x) => getAddress(x)),
    gasLimit: {
      beforeMargin: 2_500_000,
      hardLimit: 2_000_000,
    },
    gasMarginExceptions: {
      tokens: new AddressSet([
        // bbhlp
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
      ]),
      margin: 100,
    },
    gasMargin: 35,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: USDT0_ADDRESS[ChainId.HYPER_EVM],
    },
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    useAllTokenAsBase: true,
    blacklistPools: [].map((x) => getAddress(x)),
    gasLimit: undefined,
    gasMargin: 40,
    pricingMode: 'stable',
    poolLiquidityFilter: {
      minLiquidityUSD: 1_000,
      stablePricingBase: HONEY_ADDRESS[ChainId.BERACHAIN_BEPOLIA],
    },
  },
} as const satisfies Record<ChainId, RouterConfig>

export const routerConfig = {
  local: nonProdRouterConfig,
  development: nonProdRouterConfig,
  production: prodRouterConfig,
} as Record<NodeEnv, Record<ChainId, RouterConfig>>
