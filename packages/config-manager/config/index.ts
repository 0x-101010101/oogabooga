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
      oogaRewardsAddress: '0xe8FeED179049b5275A7C94DD2AF685d4975f2183',
      oogaStakedTokenAddress: '0x713a91512Df8c43f74F9C4fcc34E54F32441D97C',
      oogaTokenAddress: '0xD4A74030f7BB43bdB349Cc27aAbe791d8Ccb7237',
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: zeroAddress,
      feeCollector: zeroAddress,
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744482618,
    },
  },
  development: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
      oogaStakedTokenAddress: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
      oogaTokenAddress: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x2578c308a05DEC6ACEFC5a29218Dfa14750CE0Fc',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744552678,
    },
  },
  production: {
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
      oogaStakedTokenAddress: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
      oogaTokenAddress: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x2578c308a05DEC6ACEFC5a29218Dfa14750CE0Fc',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e',
      cycleDurationDays: 3,
      genesisCycleStartTime: 1744552678,
    },
  },
}
