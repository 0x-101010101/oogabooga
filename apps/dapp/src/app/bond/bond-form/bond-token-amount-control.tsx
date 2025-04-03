import type { Token } from '@/api/ob-api/types'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import LinkIcon from '@/components/link-icon/link-icon'
import PercentSlider from '@/components/swap-token-amount-control/percent-slider'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import TokenBalance from '@/components/token-balance/token-balance'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useObConfig } from '@/hooks/use-ob-config'
import {
  BONDED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  BONDED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
  type BondedTokenAmountControlTypes,
} from '@/lib/constants'
import {
  formatBigIntTokenAmount,
  formatWithSpaces,
  handleAmountInputChange,
} from '@/lib/utils'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'
import { berachain } from 'viem/chains'
import type { GetBalanceData } from 'wagmi/query'

type TokenAmountControlPops = {
  token: Token | undefined
  price: number | undefined
  usdPrice: number | undefined
  disabled?: boolean
  errorMessage?: string
  isPriceFetching?: boolean
  label: string
  type: BondedTokenAmountControlTypes
  allocatedBalance?: number
  balance?: GetBalanceData
}

const BondedTokenAmountControl = ({
  token,
  disabled,
  errorMessage,
  label,
  type,
  allocatedBalance,
  balance,
}: TokenAmountControlPops) => {
  const { address, chainId } = useObConfig()

  const bondForm = useBondFormContext()
  const styledTokenAmount = bondForm.watch(
    BONDED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
  )
  const amount = bondForm.watch(BONDED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type])

  const setValue = (value: string) => {
    bondForm.setValue(BONDED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type], value, {
      shouldDirty: true,
    })
    bondForm.setValue(
      BONDED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(value),
      { shouldDirty: true },
    )
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    bondForm.setValue(
      BONDED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      styledTokenAmount.replace(/\s+/g, ''),
    )
  }, [styledTokenAmount])

  const [isFocused, setIsFocused] = useState<boolean>(false)

  const tokenBalance = Number(
    formatBigIntTokenAmount(balance?.value, balance?.decimals ?? 18),
  )

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p> {label}</p>
          {token && (
            <>
              <AddToWallet
                size={15}
                symbol={token.symbol}
                address={token.address}
                decimals={token.decimals}
                image={token.tokenURI}
              />
              <LinkIcon
                size={12}
                link={`${berachain.blockExplorers.default.url}/address/${token.address}`}
                tooltipText="View token on Explorer"
              />
            </>
          )}
        </Label>

        {token && <TokenBalance balance={allocatedBalance ?? tokenBalance} />}
      </div>

      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''}`}
      >
        <div className=" bg-input-bg  pl-3 w-[180px] flex flex-row justify-between items-center pr-2">
          <div className="flex flex-row space-x-1 items-center h-full">
            <TokenAvatar
              tokenName={token?.name}
              tokenImageUrl={token?.tokenURI}
              size={20}
            />
            <p className="text-[13px]">{token?.symbol}</p>
          </div>
        </div>

        <div className="flex flex-row w-full">
          <Controller
            name={BONDED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]}
            control={bondForm.control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  onChange={(e) => handleAmountInputChange(e, field.onChange)}
                  disabled={disabled}
                  className="rounded-l-none w-full pr-[115px]"
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                />
              )
            }}
          />
        </div>
      </div>
      {address && chainId && !disabled && token && (
        <PercentSlider
          token={token}
          inputAmount={amount ?? '0'}
          setValue={setValue}
          balance={allocatedBalance ?? tokenBalance}
        />
      )}
      <div
        className={`flex flex-row ${errorMessage ? 'justify-between' : 'justify-end'}`}
      >
        {errorMessage && (
          <p className="text-error text-[10px]">{errorMessage}</p>
        )}
      </div>
    </div>
  )
}

export default BondedTokenAmountControl
