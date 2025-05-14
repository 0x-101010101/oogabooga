import { useMemo } from 'react'
import type { Address } from 'viem'
import { useBalance } from 'wagmi'
import { useObConfig } from '../use-ob-config'
import { useFetchTwapConsoleAccount } from './use-fetch-console-account'

export const useTwapBalance = (fromToken: { address: Address }) => {
  const { chainId } = useObConfig()
  const { twapAccount, isAccountFetching } = useFetchTwapConsoleAccount(
    fromToken.address,
  )
  const selectedAddress = useMemo(
    () => twapAccount?.consoleAddress ?? twapAccount?.precomputedAddress,
    [twapAccount?.consoleAddress, twapAccount?.precomputedAddress],
  )

  const twapAccountBalance = useBalance({
    address: selectedAddress,
    token: fromToken.address,
    chainId,
    query: {
      enabled: !!selectedAddress && !isAccountFetching,
    },
  })

  return {
    ...twapAccountBalance,
    isAccountFetching,
    twapAccount,
  }
}
