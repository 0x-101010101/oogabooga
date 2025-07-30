import { type Address, erc20Abi, zeroAddress } from 'viem'
import { useReadContracts } from 'wagmi'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { OLD_BERA_ADDRESS } from '@/lib/constants/constants'
import {
  formatBigIntTokenAmount,
  formatTinyAmount,
  formatUsd,
  isEqualAddress,
} from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

type TokenAmountProps = {
  tokenAddress: Address
  tokenAmount: bigint
}

export const TokenAmount = ({
  tokenAddress,
  tokenAmount,
}: TokenAmountProps) => {
  const { chainId } = useObConfig()
  const tokens = useOBStore.use.tokenList()
  const userTokens = useOBPersistedStore.use.userTokens()

  const allTokens = [...tokens, ...userTokens]

  const token =
    tokenAddress === OLD_BERA_ADDRESS
      ? allTokens.find((token) => isEqualAddress(token.address, zeroAddress))
      : allTokens.find((token) => isEqualAddress(token.address, tokenAddress))

  const { prices, isFetching: isPriceFetching } = useTokenUsdPrices(
    token ? [token] : [],
  )

  const tokenContract = {
    address: tokenAddress,
    abi: erc20Abi,
    chainId: chainId ?? DEFAULT_CHAIN_ID,
  } as const

  const { data: delistedTokenData } = useReadContracts({
    contracts: [
      {
        ...tokenContract,
        functionName: 'name',
      },
      {
        ...tokenContract,
        functionName: 'symbol',
      },
      {
        ...tokenContract,
        functionName: 'decimals',
      },
    ],
    query: { enabled: !token && tokenAddress !== OLD_BERA_ADDRESS },
  })

  const tokenCost =
    token && prices?.[0]
      ? Number(formatBigIntTokenAmount(tokenAmount, token.decimals)) * prices[0]
      : 0

  return (
    <div className="flex flex-row gap-2 items-center">
      <div className="min-w-[24px]">
        <TokenAvatar
          tokenImageUrl={token?.tokenURI}
          tokenName={token?.name}
          size={24}
        />
      </div>
      <div>
        <p className="text-[14px] font-bold">
          {token
            ? `${formatTinyAmount(
                formatBigIntTokenAmount(tokenAmount, token.decimals),
              )} ${token.symbol.toUpperCase()}`
            : delistedTokenData?.[2].result
              ? `${formatTinyAmount(
                  formatBigIntTokenAmount(
                    tokenAmount,
                    delistedTokenData?.[2].result,
                  ),
                )} ${delistedTokenData?.[1].result?.toUpperCase()}`
              : 'Unknown Token'}
        </p>
        {token &&
          (isPriceFetching ? (
            <Skeleton className="h-[10px] w-[30px]" />
          ) : (
            <p className="text-[11px]">
              {tokenCost > 0.01
                ? formatUsd(tokenCost)
                : tokenCost === 0
                  ? formatUsd(0)
                  : '<$0.01'}
            </p>
          ))}
      </div>
    </div>
  )
}
