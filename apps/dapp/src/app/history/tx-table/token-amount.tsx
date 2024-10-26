import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { OLD_BERA_ADDRESS } from '@/lib/constants'
import { formatBigIntTokenAmount, formatUsd, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { type Address, erc20Abi, zeroAddress } from 'viem'
import { useReadContract } from 'wagmi'

type TokenAmountProps = {
  tokenAddress: Address
  tokenAmount: bigint
}

export const TokenAmount = ({
  tokenAddress,
  tokenAmount,
}: TokenAmountProps) => {
  const tokens = useOBStore.use.tokenList()

  const token =
    tokenAddress === OLD_BERA_ADDRESS
      ? tokens.find((token) => token.address === zeroAddress)
      : tokens.find((token) => isEqualAddress(token.address, tokenAddress))

  const { prices, isFetching: isPriceFetching } = useTokenUsdPrices(
    token ? [token] : [],
  )

  const { data: delistedTokenSymbol } = useReadContract({
    address: '0xecb504d39723b0be0e3a9aa33d646642d1051ee1',
    abi: erc20Abi,
    functionName: 'symbol',
    query: { enabled: !token && tokenAddress !== OLD_BERA_ADDRESS },
  })

  return (
    <div className="flex flex-row gap-2 items-center">
      <div className="mt-[3px] min-w-[24px]">
        <TokenAvatar
          tokenImageUrl={token?.tokenURI}
          tokenName={token?.name}
          size={24}
        />
      </div>
      <div>
        <p className="text-[14px] font-bold">
          {token
            ? formatBigIntTokenAmount(tokenAmount, token.decimals, token.symbol)
            : (delistedTokenSymbol ?? 'Delisted Token')}
        </p>
        {token &&
          (isPriceFetching ? (
            <Skeleton className="h-[10px] w-[30px]" />
          ) : prices?.[0] ? (
            <p className="text-[11px]">
              {formatUsd(
                Number(formatBigIntTokenAmount(tokenAmount, token.decimals)) *
                  prices[0],
              )}
            </p>
          ) : null)}
      </div>
    </div>
  )
}
