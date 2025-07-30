import { hyperEvm } from '@oogabooga/core'
import { useEffect, useMemo, useState } from 'react'
import { Controller } from 'react-hook-form'
import type { GetBalanceData } from 'wagmi/query'
import type { Token } from '@/api/ob-api/types'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import CurrentTokenValue from '@/components/swap-token-amount-control/current-token-value'
import PercentSlider from '@/components/swap-token-amount-control/percent-slider'
import TokenBalance from '@/components/token-balance/token-balance'
import { TokenSelectButton } from '@/components/token-select/token-select-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import {
  DEFAULT_FROM_TOKEN,
  TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  TOKEN_AMOUNT_CONTROL_LABELS,
  TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
} from '@/lib/constants/constants'
import { TokenAmountControlTypes } from '@/lib/types'
import {
  formatBigIntTokenAmount,
  formatTokenSymbol,
  formatWithSpaces,
  handleAmountInputChange,
  isEqualAddress,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'

type TokenAmountControlPops = {
  type: TokenAmountControlTypes
  token: Token
  pairToken: Token
  price: number | undefined
  usdPrice: number | undefined
  disabled?: boolean
  errorMessage?: string
  isFetching?: boolean
  tokenBalance?: GetBalanceData
  tokenSelectDisabled?: boolean
  hideSlider?: boolean
}

const SwapTokenAmountControl = ({
  type,
  token,
  pairToken,
  price,
  usdPrice,
  disabled,
  errorMessage,
  isFetching,
  tokenBalance,
  tokenSelectDisabled,
  hideSlider,
}: TokenAmountControlPops) => {
  const isHyperEvm = DEFAULT_CHAIN_ID === hyperEvm.id

  const { address, chainId } = useObConfig()
  const swapForm = useSwapFormContext()
  const styledTokenAmount = swapForm.watch(
    TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
  )
  const tokenAmount = swapForm.watch(TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type])
  const isRefreshing = useOBStore.use.isRefreshing()

  const setValue = (value: string) => {
    swapForm.setValue(TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type], value)
    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(value),
    )
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (!styledTokenAmount) return

    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      styledTokenAmount.replace(/\s+/g, ''),
    )
  }, [styledTokenAmount])

  const [isFocused, setIsFocused] = useState<boolean>(false)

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

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p>{TOKEN_AMOUNT_CONTROL_LABELS[type]}</p>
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

        {isFetching || isRefreshing ? (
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
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''} ${isHyperEvm ? 'border-[#404040]!' : ''}`}
      >
        <TokenSelectButton
          token={token}
          type={type}
          disabled={tokenSelectDisabled}
        />
        <div className="flex flex-row w-full">
          <Controller
            name={TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]}
            control={swapForm.control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  onChange={(e) => handleAmountInputChange(e, field.onChange)}
                  disabled={disabled}
                  className={`rounded-l-none w-full pr-[75px] md:pr-[125px]  ${isHyperEvm ? 'border-[#404040]!' : ''}`}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  isSkeleton={isRefreshing}
                />
              )
            }}
          />
          <div className="relative">
            <CurrentTokenValue
              type={type}
              price={usdPrice}
              isPriceFetching={isFetching || isRefreshing}
            />
          </div>
        </div>
      </div>
      <div className={`flex flex-row justify-end items-center flex-wrap gap-2`}>
        {type === TokenAmountControlTypes.Pay &&
          address &&
          chainId &&
          !hideSlider && (
            <PercentSlider
              token={token}
              inputAmount={tokenAmount ?? '0'}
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

export default SwapTokenAmountControl
