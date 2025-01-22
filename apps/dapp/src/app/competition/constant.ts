import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'

export const COMPETITION_TABS: TabItem[] = [
  { name: 'Trade', value: 'trade' },
  { name: 'How it works', value: 'instruction' },
  { name: 'Leaderboard', value: 'leaderboard' },
]

export const OB_LEDGER_DESCRIPTION =
  'OBLedger keeps all balances within one contract, and user funds are tracked and accounted for accordingly on that contract. A smart contract wallet for all intents and purposes. Gas is paid from the user\'s EOA (normal interacting wallet). In addition to this, transactions on the block explorer and Ooga Booga explorer will show as "from the OBLedger contract" and will not show up on "My Trades" on the Ooga Booga Explorer.'
