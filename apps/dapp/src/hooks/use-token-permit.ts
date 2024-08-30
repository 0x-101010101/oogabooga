import { ERC20_WITH_PERMIT_ABI } from '@/lib/abi/erc20WithPermitAbi'
import { DEFAULT_CHAIN_ID } from '@/lib/constants'
import { signGaslessPermit } from '@/lib/permit/permit'
import type { Eip2612Props } from '@/lib/types'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'
import { useAccount, useReadContract } from 'wagmi'

export function useTokenPermit() {
  const { address } = useAccount()

  const contractAddress = useOBStore.use.fromToken().address
  const permit = useOBStore.use.permit()
  const setPermit = useOBStore.use.setPermit()

  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<Error>()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setPermit(undefined)
  }, [contractAddress, setPermit])

  const { data: erc20Name } = useReadContract({
    address: contractAddress,
    abi: ERC20_WITH_PERMIT_ABI,
    functionName: 'name',
  })

  const { data: domainSeparator } = useReadContract({
    address: contractAddress,
    abi: ERC20_WITH_PERMIT_ABI,
    functionName: 'DOMAIN_SEPARATOR',
    query: { enabled: !!address && !!contractAddress },
  })

  const { data: nonceData, refetch: refetchNonce } = useReadContract({
    address: contractAddress,
    abi: ERC20_WITH_PERMIT_ABI,
    functionName: 'nonces',
    args: [address!],
    query: { enabled: !!address && !!contractAddress },
  })

  const isPossibleToSignPermit =
    !!address &&
    !!contractAddress &&
    !!erc20Name &&
    !!domainSeparator &&
    nonceData !== undefined

  const signPermit = isPossibleToSignPermit
    ? async (
        params: PartialBy<
          Eip2612Props,
          | 'chainId'
          | 'ownerAddress'
          | 'contractAddress'
          | 'spenderAddress'
          | 'nonce'
          | 'erc20Name'
          | 'permitVersion'
        >,
      ) => {
        setIsPending(true)
        if (params.spenderAddress) {
          try {
            const nonce = await refetchNonce()

            const signature = await signGaslessPermit({
              chainId: DEFAULT_CHAIN_ID,
              ownerAddress: address,
              contractAddress,
              spenderAddress: params.spenderAddress,
              erc20Name,
              nonce: nonce.data!,
              ...params,
            })

            setPermit(signature)
            setIsPending(false)
          } catch (error) {
            setError(error as Error)
            setPermit(undefined)
            setIsPending(false)
          }
        }
      }
    : undefined

  return {
    isPossibleToSignPermit,
    signPermit,
    permit,
    isPending,
    error,
  }
}

type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
