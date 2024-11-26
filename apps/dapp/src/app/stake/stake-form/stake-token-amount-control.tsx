import type { Token } from '@/api/ob-api/types'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import LinkIcon from '@/components/link-icon/link-icon'
import PercentSlider from '@/components/swap-token-amount-control/percent-slider'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import TokenBalance from '@/components/token-balance/token-balance'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import {
  BERA_CHAIN_EXPLORER,
  STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
  type StakedTokenAmountControlTypes,
} from '@/lib/constants'
import {
  formatWithSpaces,
  getNumberFromBigIntTokenAmount,
  handleAmountInputChange,
  isBerachain,
} from '@/lib/utils'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'
import { useAccount } from 'wagmi'

type TokenAmountControlPops = {
  token: Token
  price: number | undefined
  usdPrice: number | undefined
  disabled?: boolean
  errorMessage?: string
  isPriceFetching?: boolean
  label: string
  type: StakedTokenAmountControlTypes
  allocatedBalance?: string
}

const StakedTokenAmountControl = ({
  token,
  disabled,
  errorMessage,
  label,
  type,
  allocatedBalance,
}: TokenAmountControlPops) => {
  const { address, chainId } = useAccount()

  const stakeForm = useStakeFormContext()
  const styledTokenAmount = stakeForm.watch(
    STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
  )
  const amount = stakeForm.watch(STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type])

  const setValue = (value: string) => {
    stakeForm.setValue(STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type], value)
    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(value),
    )
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      styledTokenAmount.replace(/\s+/g, ''),
    )
  }, [styledTokenAmount])

  const [isFocused, setIsFocused] = useState<boolean>(false)

  const { data } = useTokenBalance({ token })

  const _handleMaxButtonClick = () => {
    if (!data) return

    let amount = allocatedBalance
      ? allocatedBalance
      : getNumberFromBigIntTokenAmount(data.value, data.decimals)
    let amountString = amount.toString()

    const parts = amountString.split('.')
    if (parts[1] && parts[1].length > 6) {
      parts[1] = parts[1].slice(0, 6)
      amountString = parts.join('.')
      amount = Number.parseFloat(amountString)
    }

    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      amount.toString(),
    )

    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(amount.toString()),
    )
  }

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p> {label}</p>
          <AddToWallet
            size={15}
            symbol={token.symbol}
            address={token.address}
            decimals={token.decimals}
            image={token.tokenURI}
          />
          <LinkIcon
            size={12}
            link={`${BERA_CHAIN_EXPLORER}/address/${token.address}`}
            tooltipText="View token on Explorer"
          />
        </Label>

        <TokenBalance token={token} balance={allocatedBalance} />
      </div>

      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''}`}
      >
        <div className=" bg-input-bg  pl-3 w-[180px] flex flex-row justify-between items-center pr-2">
          <div className="flex flex-row space-x-1 items-center h-full">
            <TokenAvatar
              tokenName={token.name}
              tokenImageUrl={token.tokenURI}
              size={20}
            />
            <p className="text-[13px]">{token.symbol}</p>
          </div>
        </div>

        <div className="flex flex-row w-full">
          <Controller
            name={STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]}
            control={stakeForm.control}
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
      {address && isBerachain(chainId) && !disabled && (
        <PercentSlider
          token={token}
          inputAmount={amount ?? '0'}
          setValue={setValue}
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

export default StakedTokenAmountControl
