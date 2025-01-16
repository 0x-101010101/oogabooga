import { USDC_ADDRESS, USDT } from 'sushi'
import type { Address, Hex } from 'viem'

export const AddressToPriceId: { [asset: Address]: Hex } = {
  [USDC_ADDRESS[80000]]:
    '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
  [USDT[80000].address]:
    '0x2b89b9dc8fdf9f34709a5b106b472f0f39bb6ca9ce04b0fd7f2e971688e2e53b',
}
