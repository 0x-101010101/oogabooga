import type { Token } from '@/api/ob-api/types'
import { Skeleton } from '@/components/ui/skeleton'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { formatBigIntTokenAmount } from '@/lib/utils'

type TokenBalanceProps = {
  token: Token
  balance?: number
}

const TokenBalance = ({ token, balance }: TokenBalanceProps) => {
  const { chainId } = useObConfig()
  const { data, isFetching, error } = useTokenBalance({
    token,
    enabled: !!chainId,
  })

  return (
    <div className="flex justify-end text-[12px] text-mainblack-foreground">
      {balance ? (
        <small> {balance}</small>
      ) : (
        <>
          {isFetching ? (
            <Skeleton className="h-3 w-28" />
          ) : !data || error ? null : (
            <small>
              Balance:{' '}
              {formatBigIntTokenAmount(
                data.value,
                data.decimals,
                undefined,
                true,
              )}
            </small>
          )}
        </>
      )}
    </div>
  )
}

export default TokenBalance
