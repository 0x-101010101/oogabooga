import { useMemo } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useReadContract } from 'wagmi'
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

  const twapAccountBalance = useReadContract({
    address: fromToken.address,
    chainId,
    query: {
      enabled: !!selectedAddress && !isAccountFetching,
    },
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: selectedAddress && [selectedAddress],
  })

  return {
    ...twapAccountBalance,
    isAccountFetching,
    twapAccount,
  }
}
