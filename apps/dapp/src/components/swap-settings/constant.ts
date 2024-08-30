import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'

export const SLIPPAGE_TABS: TabItem[] = [
  { name: 'Minimal', value: '0.1' },
  { name: 'Low', value: '0.25' },
  { name: 'Medium', value: '0.5' },
  { name: 'High', value: '0.75' },
  { name: 'High+', value: '2' },
]
