import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import type { Step } from '@/lib/types'

export const BOND_FORM_TABS: TabItem[] = [
  { name: 'Bond', value: 'bond' },
  { name: 'Unbond', value: 'unbond' },
  { name: 'Cooldowns', value: 'cooldowns' },
]

export const BOND_FORM_STEPS = [
  {
    name: 'Bond for bOOGA',
    subSteps: ['Approve OOGA', 'Bond'],
  },
  {
    name: 'Allocate for rewards',
    subSteps: ['Approve bOOGA', 'Approve allocation', 'Allocate'],
  },
  {
    name: 'Complete',
  },
] as Step[]

export const UN_BOND_FORM_STEPS = [
  {
    name: 'Deallocate',
  },
  {
    name: 'Unbond bOOGA',
    subSteps: ['Approve bOOGA', 'Unbond'],
  },
  {
    name: 'Complete',
  },
] as Step[]
