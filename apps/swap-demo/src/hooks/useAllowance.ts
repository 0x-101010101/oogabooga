import { Native, Token } from 'sushi/currency'
import { erc20Abi } from 'viem'
import { useAccount, useReadContract, useWriteContract } from 'wagmi'

export default function useAllowance(
  token: Token | Native,
  amount: bigint,
  routerContractAddr: `0x${string}`,
) {
  const { address } = useAccount()

  const { data: allowedData } = useReadContract({
    address: token instanceof Token ? token.address : undefined,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [address || '0x', routerContractAddr],
    query: {
      enabled: token instanceof Token,
    },
  })
  const { writeContract } = useWriteContract()

  const write = async () => {
    if (token instanceof Native) return

    writeContract({
      address: token.address,
      abi: erc20Abi,
      functionName: 'approve',
      // uint256 max value - 1
      args: [
        routerContractAddr,
        BigInt(
          '115792089237316195423570985008687907853269984665640564039457584007913129639934',
        ),
      ],
    })
  }

  return {
    isSufficient: !!(
      token instanceof Native ||
      (allowedData ?? Number.MAX_SAFE_INTEGER) > amount
    ),
    write,
  }
}
