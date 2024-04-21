import { Native, Token } from 'sushi/currency'
import {
  erc20ABI, useAccount, useContractRead, useContractWrite, useWaitForTransaction
} from 'wagmi'

export default function useAllowance(token: Token | Native, amount: bigint, routerContractAddr: `0x${string}`) {
  const { address } = useAccount()

  const { data: allowedData } = useContractRead({
    address: 'address' in token ? token.address : '0x',
    abi: erc20ABI,
    functionName: 'allowance',
    args: [address || '0x', routerContractAddr]
  })

  const { data, write } = useContractWrite({
    address: 'address' in token ? token.address : '0x',
    abi: erc20ABI,
    functionName: 'approve',
    // uint256 max value - 1
    args: [routerContractAddr, BigInt('115792089237316195423570985008687907853269984665640564039457584007913129639934')]
  })
  const { isSuccess } = useWaitForTransaction({
    hash: data?.hash
  })

  return { isSufficient: (allowedData ?? Number.MAX_SAFE_INTEGER) > amount, write }
}
