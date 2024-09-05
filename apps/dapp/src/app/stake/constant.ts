import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import type { Step } from '@/lib/types'

export const STAKE_FORM_TABS: TabItem[] = [
  { name: 'Stake', value: 'stake' },
  { name: 'Unstake', value: 'unstake' },
  { name: 'Cooldowns', value: 'cooldowns' },
]

export const STAKE_FORM_STEPS = [
  {
    name: 'Stake for sOOGA',
    subSteps: ['Approve OOGA', 'Stake'],
  },
  {
    name: 'Allocate for rewards',
    subSteps: ['Approve sOOGA', 'Approve allocation', 'Allocate'],
  },
  {
    name: 'Complete',
  },
] as Step[]

export const UN_STAKE_FORM_STEPS = [
  {
    name: 'Deallocate',
  },
  {
    name: 'Unstake sOOGA',
    subSteps: ['Approve sOOGA', 'Unstake'],
  },
  {
    name: 'Complete',
  },
] as Step[]
