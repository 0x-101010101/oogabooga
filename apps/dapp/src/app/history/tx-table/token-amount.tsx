import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { formatBigIntTokenAmount, formatUsd, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import type { Address } from 'viem'

type TokenAmountProps = {
  tokenAddress: Address
  tokenAmount: bigint
}

export const TokenAmount = ({
  tokenAddress,
  tokenAmount,
}: TokenAmountProps) => {
  const tokens = useOBStore.use.tokenList()

  const token = tokens.find((token) =>
    isEqualAddress(token.address, tokenAddress),
  )

  const { prices, isFetching: isPriceFetching } = useTokenUsdPrices(
    token ? [token] : [],
  )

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
            : 'Token was delisted'}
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
