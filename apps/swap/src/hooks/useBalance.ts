import {
  erc20ABI, useContractReads, useBalance as useBalanceWagmi, useAccount
} from 'wagmi'
import { formatUnits } from 'viem'
import { Native, Token } from 'sushi'
import { convertToDisplayFormat } from '@/utils/number'

export default function useTokenBalances(tokenIn: Token | Native, tokenOut: Token | Native) {
  const { address } = useAccount()


  const { data } = useContractReads({
    contracts: [
      {
        address: "address" in tokenOut ? tokenOut.address : '0x',
        abi: erc20ABI,
        functionName: 'balanceOf',
        args: [address || '0x']
      },
      {
        address: "address" in tokenOut ? tokenOut.address : '0x',
        abi: erc20ABI,
        functionName: 'balanceOf',
        args: [address || '0x']
      }
    ]
  })

  const { data: beraBalance } = useBalanceWagmi({
    address,
    chainId: 80085
  })

  if (!data) return [null, null]

  if (tokenIn.isNative) return [beraBalance?.formatted ?? '0', convertToDisplayFormat(data[0].result ?? 0n, tokenOut.decimals)]

  if (tokenOut.isNative) return [convertToDisplayFormat(data[0].result || 0n, tokenIn.decimals), beraBalance?.formatted ?? '0']

  return [convertToDisplayFormat(data[0].result, tokenIn.decimals), convertToDisplayFormat(data[1].result, tokenOut.decimals)]
}
