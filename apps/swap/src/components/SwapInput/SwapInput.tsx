import DropdownIcon from '@/assets/icons/dropdown.svg'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import {
  ChangeEvent, ReactNode, useEffect, useState
} from 'react'
import { useUnit } from 'effector-react'
import { setIsSelectTokenModalOpen } from '@/store/modals/model'
import { setOpenedInputType } from '@/store/swap/model'
import { clsx } from 'clsx'
import { Token } from '@/types/shared'
import styles from './SwapInput.module.scss'

type InputProps = {
  token: Token
  amount: string;
  amountInDollars: number;
  type: SwapperTypes
  onChange?: (value: string) => void;
  balance?: number;
  ref?: React.RefObject<HTMLInputElement>
  label?: ReactNode;
  hasError?: boolean;
}

export function SwapInput(props: InputProps) {
  const {
    amount, amountInDollars, type, balance, onChange, token, ref, label, hasError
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

  useEffect(() => {
    setValue(amount.toString())
  }, [amount])

  return (
    <div className={clsx(styles.root, hasError && styles.hasError)}>
      <div className={styles.label}>{label}</div>
      <div className={styles.top}>
        <span className={styles.youTransfer}>
          You&nbsp;
          {type === 'transfer' ? 'transfer' : 'receive'}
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
            disabled={type === 'receive'}
            value={value}
            type="text"
            pattern="\d+(\.\d{0,2})?"
            step="any"
            placeholder="0"
            className={styles.quantity}
            maxLength={22}
            onChange={onInputChange}
            onBlur={handleBlur}
          />
          <span className={clsx(styles.dollarsContainer, amountInDollars === 0 && styles.dontShow)}>
            <span className={styles.dollars}>
              ($
              {amountInDollars}
              )
            </span>
          </span>
        </div>

        <div
          className={styles.right}
          onClick={() => {
            console.log('type: ', type)
            setIsSelectTokenModalOpenFx(true)
            setOpenedInputTypeFx(type)
          }}
        >
          <Image
            loader={({
              src,
              width,
              quality
            }) => {
              const url = new URL(token.tokenURI ?? '')
              url.searchParams.append('src', src)
              url.searchParams.append('w', `${width}`)
              url.searchParams.append('q', `${quality}`)
              return url.toString()
            }}
            src={token.tokenURI ?? ''}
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
}
