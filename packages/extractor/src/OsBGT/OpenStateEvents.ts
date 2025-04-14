import {
  OrigamiV2EventsAbi,
  OrigamiV2ManagerEventsAbi,
} from 'src/OrigamiV2/OrigamiV2Events'
import { getAbiItem } from 'viem'
import { OsBGTPsmAbi } from './OpenStateVaultAbi'

export const OsBGTPSMEventsAbi = [
  getAbiItem({
    abi: OsBGTPsmAbi,
    name: 'ExitFeeSet',
  }),
  getAbiItem({
    abi: OsBGTPsmAbi,
    name: 'EntryFeeSet',
  }),
  getAbiItem({
    abi: OsBGTPsmAbi,
    name: 'FeeExemptSet',
  }),
]

export const OsBGTEventsAbi = [
  ...OsBGTPSMEventsAbi,
  ...OrigamiV2EventsAbi,
  ...OrigamiV2ManagerEventsAbi,
]
