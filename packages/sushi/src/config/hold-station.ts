import type { Address, Hex } from 'viem'
import { ChainId } from '../chain/index.js'

const HOLD_STATION_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type HoldStationSupportedChainId =
  (typeof HOLD_STATION_SUPPORTED_CHAIN_IDS)[number]

export const HOLD_STATION_FACTORY_ADDRESS: Record<
  HoldStationSupportedChainId,
  Address
> = {
  [ChainId.BERACHAIN]: '0xCaca5910586473646F294d8FA5530cA9E8E3fc38',
}

export const HOLD_STATION_INIT_HASH: Record<HoldStationSupportedChainId, Hex> =
  {
    [ChainId.BERACHAIN]:
      '0xb38f2a2c813e361cd2525c5586543155eef33f6ef22fd0d1bbfff2f477f7ea38',
  }
