import type { Token } from '@/api/ob-api/types'
import CurrentTokenValue from '@/app/strategies/components/dca-form/token-amount-control/current-token-value'
import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import PercentSlider from '@/components/swap-token-amount-control/percent-slider'
import TokenBalance from '@/components/token-balance/token-balance'
import { TokenSelectButton } from '@/components/token-select/token-select-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useObConfig } from '@/hooks/use-ob-config'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import type { TokenAmountControlTypes } from '@/lib/types'
import {
  formatBigIntTokenAmount,
  formatTokenSymbol,
  formatWithSpaces,
  handleAmountInputChange,
  isEqualAddress,
  roundAmount,
} from '@/lib/utils'
import { useEffect, useMemo, useState } from 'react'
import { Controller } from 'react-hook-form'
import type { GetBalanceData } from 'wagmi/query'

type TokenAmountControlProps = {
  type: TokenAmountControlTypes
  errorMessage?: string
  tokenBalance?: GetBalanceData
  token: Token
  pairToken: Token
  price: number | undefined
  usdPrice: number | undefined
  isFetching?: boolean
  disabled?: boolean
  label: string
  hideValue?: boolean
  tokenSelectDisabled?: boolean
  isHideSlider?: boolean
}

const DcaTokenAmountControl = ({
  errorMessage,
  tokenBalance,
  token,
  price,
  usdPrice,
  isFetching,
  pairToken,
  disabled,
  label,
  type,
  hideValue,
  tokenSelectDisabled,
  isHideSlider,
}: TokenAmountControlProps) => {
  const { address, chainId } = useObConfig()

  const [isFocused, setIsFocused] = useState(false)

  const dcaForm = useDcaFormContext()
  const fromTokenAmount = dcaForm.watch('fromTokenAmount')
  const styledFromTokenAmount = dcaForm.watch('styledFromTokenAmount')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!styledFromTokenAmount) return

    dcaForm.setValue(
      'fromTokenAmount',
      styledFromTokenAmount.replace(/\s+/g, ''),
    )
  }, [styledFromTokenAmount])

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

  const setValue = (value: string) => {
    dcaForm.setValue('fromTokenAmount', value)
    dcaForm.setValue('styledFromTokenAmount', formatWithSpaces(value))
  }

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2 items-center">
          <p>{label}</p>
          {label === 'Sell' && (
            <InfoTooltip
              text={
                'BERA, the native gas asset of Berachain is not accepted as a TWAP asset.'
              }
              size={12}
              imgClasses="text-yellow-500 "
              textClasses="text-left"
            />
          )}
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
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''} min-h-[48px]`}
      >
        <TokenSelectButton
          token={token}
          type={type}
          classes={hideValue ? 'w-full' : ''}
          disabled={tokenSelectDisabled}
        />
        {!hideValue && (
          <div className="flex flex-row w-full">
            <Controller
              name="styledFromTokenAmount"
              control={dcaForm.control}
              render={({ field }) => {
                return (
                  <Input
                    {...field}
                    onChange={(e) =>
                      handleAmountInputChange(
                        e,
                        field.onChange,
                        undefined,
                        undefined,
                        1000000000000,
                      )
                    }
                    disabled={disabled}
                    className="rounded-l-none w-full pr-[125px]"
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                  />
                )
              }}
            />
            <div className="relative">
              <CurrentTokenValue
                price={usdPrice}
                isPriceFetching={isFetching}
                amount={fromTokenAmount}
              />
            </div>
          </div>
        )}
      </div>

      <div className={`flex flex-row justify-end items-center flex-wrap gap-2`}>
        {!isHideSlider && address && chainId && (
          <PercentSlider
            token={token}
            inputAmount={fromTokenAmount ?? '0'}
            setValue={setValue}
            balance={balance}
          />
        )}
        <TokenBalance balance={balance} />
      </div>
      {errorMessage && <p className="text-error text-[10px]">{errorMessage}</p>}
    </div>
  )
}

export default DcaTokenAmountControl
