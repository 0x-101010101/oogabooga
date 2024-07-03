import DropdownIcon from '@/assets/icons/dropdown.svg'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import {
  type ChangeEvent,
  type ForwardedRef,
  type ReactNode,
  forwardRef,
  useEffect,
  useMemo,
  useState,
} from 'react'

import DefaultToken from '@/assets/images/default-token.png'
import Toast from '@/components/Toast/Toast'
import { setIsSelectTokenModalOpen } from '@/store/modals/model'
import { setOpenedInputType } from '@/store/swap/model'
import type { Token } from '@/types/shared'
import { getDynamicPrecision } from '@/utils/number'
import { clsx } from 'clsx'
import { useUnit } from 'effector-react'
import { toast } from 'react-toastify'
import styles from './SwapInput.module.scss'

type InputProps = {
  token: Token
  amount: string
  amountInDollars: number | string
  type: SwapperTypes
  onChange?: (value: string) => void
  balance?: number
  label?: ReactNode
  hasError?: boolean
}

const SwapInput = forwardRef(function SwapInput(
  props: InputProps,
  ref: ForwardedRef<HTMLInputElement>,
) {
  const {
    amount,
    amountInDollars,
    type,
    balance,
    onChange,
    token,
    label,
    hasError,
  } = props

  const [value, setValue] = useState<string>(amount.toString())

  const setOpenedInputTypeFx = useUnit(setOpenedInputType)
  const setIsSelectTokenModalOpenFx = useUnit(setIsSelectTokenModalOpen)

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    let inputValue = event.target.value

    inputValue = inputValue.replace(/[^0-9.,]/g, '')

    inputValue = inputValue.replace(',', '.')

    if (/^0[0-9]/.test(inputValue)) {
      inputValue = inputValue.substr(1)
    }

    const dotIndex = inputValue.indexOf('.')
    const commaIndex = inputValue.indexOf(',')

    if (dotIndex !== -1 && commaIndex !== -1) {
      inputValue = inputValue.replace(',', '')
    }

    if (inputValue.indexOf('.') !== inputValue.lastIndexOf('.')) {
      inputValue = inputValue.slice(0, -1)
    }

    const parts = inputValue.split('.')
    if (parts[1] && parts[1].length > 8) {
      toast(<Toast text="The amount of decimals can't be more than 8." />)

      setValue((+inputValue).toFixed(8))

      return
    }

    if (inputValue === '') {
      setValue('')
      onChange?.('0')
    } else {
      setValue(inputValue)
      onChange?.(inputValue)
    }
  }

  const handleBlur = () => {
    if (value.trim() === '') {
      setValue('0')
    }
  }

  const valueToDisplay = useMemo(() => {
    if (type !== SwapperTypes.Receive) {
      return value
    }

    const amountOfDecimals = getDynamicPrecision(value)

    return amountOfDecimals ? Number(value)?.toFixed(amountOfDecimals) : value
  }, [type, value])

  const handleChangeToken = () => {
    setIsSelectTokenModalOpenFx(true)
    setOpenedInputTypeFx(type)
  }

  useEffect(() => {
    setValue(amount.toString())
  }, [amount])

  return (
    <div className={clsx(styles.root, hasError && styles.hasError)}>
      <div className={styles.label}>{label}</div>
      <div className={styles.top}>
        <span className={styles.youTransfer}>
          You&nbsp;
          {type === SwapperTypes.Transfer
            ? SwapperTypes.Transfer
            : SwapperTypes.Receive}
        </span>
        <span className={styles.balance}>
          Balance:&nbsp;
          {Number(balance).toFixed(4)}
        </span>
      </div>

      <div className={styles.main}>
        <div className={styles.left}>
          <input
            ref={ref}
            disabled={type === SwapperTypes.Receive}
            value={valueToDisplay}
            type="text"
            pattern="\d+(\.\d{0,2})?"
            step="any"
            placeholder="0"
            className={styles.quantity}
            maxLength={22}
            onChange={onInputChange}
            onBlur={handleBlur}
          />
          <span
            className={clsx(
              styles.dollarsContainer,
              +amountInDollars === 0 && styles.dontShow,
            )}
          >
            <span className={styles.dollars}>
              ($
              {amountInDollars})
            </span>
          </span>
        </div>

        <div
          className={styles.right}
          onKeyUp={handleChangeToken}
          onClick={handleChangeToken}
        >
          <Image
            loader={({ src, width, quality }) => {
              let url

              if (token?.tokenURI) {
                url = new URL(token?.tokenURI)

                url.searchParams.append('src', src)
                url.searchParams.append('w', `${width}`)
                url.searchParams.append('q', `${quality}`)
              } else {
                url = src
              }

              return url.toString()
            }}
            src={token?.tokenURI ?? DefaultToken}
            height={32}
            width={32}
            alt={token.symbol ?? ''}
            className={styles.currencyIcon}
          />
          <div className={styles.select}>
            <span className={styles.currency}>{token.symbol}</span>
            <Image
              className={styles.dropdownIcon}
              src={DropdownIcon}
              height={16}
              width={16}
              alt="dropdown"
            />
          </div>
        </div>
      </div>
    </div>
  )
})

export { SwapInput }
