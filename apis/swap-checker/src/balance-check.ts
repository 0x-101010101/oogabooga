import { _ } from '@oogabooga/core/radash'
import { type Address, formatEther, type PublicClient } from 'viem'
import { BALANCE_TRACKING_THRESHOLD } from './config'

export async function checkBalances(client: PublicClient, accounts: Address[]) {
  const balances = await Promise.all(
    accounts.map((account) =>
      client.getBalance({
        address: account,
      }),
    ),
  )
  const accountBalances = _.zip(accounts, balances)

  const insufficientBalances = accountBalances
    .filter(([, balance]) => balance < BALANCE_TRACKING_THRESHOLD)
    .map(([address, balances]) => [address, formatEther(balances)] as const)

  const allBalances = accountBalances.map(
    ([address, balances]) => [address, formatEther(balances)] as const,
  )

  return [allBalances, insufficientBalances]
}
