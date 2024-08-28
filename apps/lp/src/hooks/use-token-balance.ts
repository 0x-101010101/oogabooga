import { useAccount, useBalance } from 'wagmi'
import { Token } from '@/lib/types'
import { BERA_CHAIN_ID } from '@/lib/constants'

type useTokenBalanceParams = { token: Token }
export const useTokenBalance = ({ token }: useTokenBalanceParams) => {
  const { address } = useAccount()

  const { data, isFetching, error } = useBalance({
    address,
    ...(token.isNative ? {} : { token: token.address }),
    chainId: BERA_CHAIN_ID,
    query: { enabled: !!address },
  })

  return { data, isFetching, error }
}
