import { convertToDisplayFormat } from '@/utils/number'
import type { Native, Token } from 'sushi'
import { erc20Abi } from 'viem'
import { useAccount, useBalance, useReadContracts } from 'wagmi'

export default function useTokenBalances(
  tokenIn: Token | Native,
  tokenOut: Token | Native,
) {
  const { address } = useAccount()

  const { data } = useReadContracts({
    contracts: [
      {
        address: 'address' in tokenOut ? tokenOut.address : '0x',
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [address || '0x'],
      },
      {
        address: 'address' in tokenOut ? tokenOut.address : '0x',
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [address || '0x'],
      },
    ],
  })

  const { data: beraBalance } = useBalance({
    address,
    chainId: 80085,
  })

  if (!data) return [null, null]

  if (tokenIn.isNative)
    return [
      beraBalance?.formatted ?? '0',
      convertToDisplayFormat(data[0].result ?? BigInt(0), tokenOut.decimals),
    ]

  if (tokenOut.isNative)
    return [
      convertToDisplayFormat(data[0].result || BigInt(0), tokenIn.decimals),
      beraBalance?.formatted ?? '0',
    ]

  return [
    convertToDisplayFormat(data[0].result, tokenIn.decimals),
    convertToDisplayFormat(data[1].result, tokenOut.decimals),
  ]
}
