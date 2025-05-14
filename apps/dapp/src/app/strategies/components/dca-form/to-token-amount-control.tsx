import type { Token } from '@/api/ob-api/types'
import CurrentTokenValue from '@/app/strategies/components/dca-form/token-amount-control/current-token-value'
import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import TokenBalance from '@/components/token-balance/token-balance'
import { TokenSelectButton } from '@/components/token-select/token-select-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import type { TokenAmountControlTypes } from '@/lib/types'
import {
  formatBigIntTokenAmount,
  formatTokenSymbol,
  formatWithSpaces,
  isEqualAddress,
  roundAmount,
} from '@/lib/utils'
import { useMemo, useState } from 'react'
import type { GetBalanceData } from 'wagmi/query'

type ToTokenAmountControl = {
  type: TokenAmountControlTypes
  errorMessage?: string
  tokenBalance?: GetBalanceData
  token: Token
  pairToken: Token
  price: number | undefined
  usdPrice: number | undefined
  isFetching?: boolean
  label: string
}

const ToTokenAmountControl = ({
  errorMessage,
  tokenBalance,
  token,
  price,
  usdPrice,
  isFetching,
  pairToken,
  label,
  type,
}: ToTokenAmountControl) => {
  const [isFocused, setIsFocused] = useState(false)

  const balance = useMemo(
    () =>
      Number(
        formatBigIntTokenAmount(
          tokenBalance?.value,
          token.decimals,
          undefined,
          false,
          token.decimals,
        ),
      ),
    [tokenBalance?.value, token.decimals],
  )

  const dcaForm = useDcaFormContext()
  const fromTokenAmount = dcaForm.watch('fromTokenAmount')
  const toTokenAmount = useMemo(
    () => String(roundAmount(Number(fromTokenAmount) / (price ?? 1))),
    [fromTokenAmount, price],
  )

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p>{label}</p>
          {!isEqualAddress(token.address, DEFAULT_FROM_TOKEN.address) && (
            <AddToWallet
              size={15}
              symbol={token.symbol}
              address={token.address}
              decimals={token.decimals}
              image={token.tokenURI}
            />
          )}
        </Label>

        {isFetching ? (
          <Skeleton className="h-3 w-20" />
        ) : (
          <p className="text-[10px] font-normal text-mainblack-foreground">
            1 {formatTokenSymbol(token.symbol)} ≈{' '}
            {price ? formatWithSpaces(String(roundAmount(price, 6))) : '-'}{' '}
            {formatTokenSymbol(pairToken.symbol)}
          </p>
        )}
      </div>

      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''}`}
      >
        <TokenSelectButton token={token} type={type} />
        <div className="flex flex-row w-full">
          <Input
            value={formatWithSpaces(toTokenAmount)}
            disabled={true}
            className="rounded-l-none w-full pr-[125px]"
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />

          <div className="relative">
            <CurrentTokenValue
              price={usdPrice}
              isPriceFetching={isFetching}
              amount={toTokenAmount}
            />
          </div>
        </div>
      </div>
      <div className={`flex flex-row justify-end items-center flex-wrap gap-2`}>
        <TokenBalance balance={balance} />
      </div>
      {errorMessage && <p className="text-error text-[10px]">{errorMessage}</p>}
    </div>
  )
}

export default ToTokenAmountControl
