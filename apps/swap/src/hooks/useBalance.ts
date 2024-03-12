import { useBalance as useBalanceWagmi } from 'wagmi'
import { Token } from "sushi";

export default function useTokenBalances(tokenIn: Token, tokenOut: Token) {
  const { data: inBalance } = useBalanceWagmi({
    address: tokenIn.address,
  })
  console.log(tokenOut.address)
  const { data: outBalance } = useBalanceWagmi({
    address: tokenOut.address,
  })
  return [inBalance, outBalance]
}
