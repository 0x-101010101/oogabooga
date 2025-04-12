import { ChainId } from '@oogabooga/graph'
import { parseEther, zeroAddress } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'
import type { NodeEnv } from '../env-vars'
import type { BaseConfig, GlobalConfig, SupportedChainId } from '../types'

export const globalConfigs: Record<NodeEnv, GlobalConfig> = {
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
}

export const baseConfigs: Record<
  NodeEnv,
  Record<SupportedChainId, BaseConfig>
> = {
  local: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0xe8FeED179049b5275A7C94DD2AF685d4975f2183', // todo replace once available
      oogaStakedTokenAddress: '0x713a91512Df8c43f74F9C4fcc34E54F32441D97C', // todo replace once available
      oogaTokenAddress: '0xD4A74030f7BB43bdB349Cc27aAbe791d8Ccb7237', // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: zeroAddress, // todo replace once available
      feeCollector: zeroAddress, // todo replace once available,
      cycleDurationDays: 3,
      genesisCycleStartTime: 1743337247,
    },
  },
  development: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0xe8FeED179049b5275A7C94DD2AF685d4975f2183', // todo replace once available
      oogaStakedTokenAddress: '0x713a91512Df8c43f74F9C4fcc34E54F32441D97C', // todo replace once available
      oogaTokenAddress: '0xD4A74030f7BB43bdB349Cc27aAbe791d8Ccb7237', // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: zeroAddress, // todo replace once available
      feeCollector: zeroAddress, // todo replace once available,
      cycleDurationDays: 3,
      genesisCycleStartTime: 1743337247,
    },
  },
  production: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: zeroAddress, // todo replace once available
      oogaStakedTokenAddress: zeroAddress, // todo replace once available
      oogaTokenAddress: zeroAddress, // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x55CF74c79A45F0Aa8Cd802d5F9f5D23c001d1EAc',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e', // todo replace once available,
      cycleDurationDays: 3,
      genesisCycleStartTime: 1743337247,
    },
  },
}
