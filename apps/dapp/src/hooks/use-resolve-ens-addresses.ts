import { useMemo } from 'react'
import { type Abi, type Address, toHex } from 'viem'
import { mainnet } from 'viem/chains'
import { packetToBytes } from 'viem/ens'
import { useReadContracts } from 'wagmi'
import { ENS_MAINNET_RESOLVER_ABI } from '@/lib/abi/ens-mainnet-resolver'

const constructReverseName = (address: string) =>
  `${address.toLowerCase().replace(/^0x/, '')}.addr.reverse`

const getEnsParamFromAddress = (address: string) => {
  return toHex(packetToBytes(constructReverseName(address)))
}

const ensContract = {
  abi: ENS_MAINNET_RESOLVER_ABI as Abi,
  address: '0xce01f8eee7E479C928F8919abD53E553a36CeF67',
  functionName: 'reverse',
  chainId: mainnet.id,
} as const

export const useResolveEnsAddresses = (addresses: Address[] | undefined) => {
  const contracts = useMemo(
    () =>
      [...new Set(addresses)]?.map((address) => ({
        ...ensContract,
        args: [getEnsParamFromAddress(address)],
      })),
    [addresses],
  )

  const { data, isFetching } = useReadContracts({
    contracts,
    query: {
      retry: false,
    },
  })

  const ensNames = useMemo(() => {
    return data
      ?.filter((x) => x.status === 'success')
      .map((d) => ({
        // @ts-expect-error
        address: d.result[1],
        // @ts-expect-error
        ensName: d.result[0],
      }))
  }, [data])

  return { ensNames, isFetching }
}
