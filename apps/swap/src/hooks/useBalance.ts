import {
  erc20ABI, useContractReads, useBalance as useBalanceWagmi, useAccount
} from 'wagmi'
import { Native, Token } from 'sushi'

export default function useTokenBalances(tokenIn: Token | Native, tokenOut: Token | Native) {
  const { address } = useAccount()

  const { data } = useContractReads({
    contracts: [tokenIn, tokenOut].filter((token) => token.symbol !== 'BERA').map((token) => ({
      address: (token as Token).address,
      abi: erc20ABI,
      functionName: 'balanceOf',
      args: [address || '0x']
    }))
  })

  const { data: beraBalance } = useBalanceWagmi({
    address,
    chainId: 80085
  })
  console.log(beraBalance)

  if (!data) return [null, null]

  if (tokenIn.isNative) return [Number(beraBalance) / 10 ** 18, Number(data[0].result) / 10 ** tokenOut.decimals]

  if (tokenOut.isNative) return [Number(data[0].result) / 10 ** tokenIn.decimals, beraBalance]

  return [(Number(data[0].result) / 10 ** tokenIn.decimals).toFixed(2), (Number(data[1].result) / 10 ** tokenOut.decimals).toFixed(2)]
}
