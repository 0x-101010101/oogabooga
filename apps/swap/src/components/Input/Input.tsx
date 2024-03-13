'use client'

import DropdownIcon from '@/assets/icons/dropdown.svg'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import {
  ChangeEvent, FC, useEffect, useState
} from 'react'
import { useUnit } from 'effector-react'
import { setIsSelectTokenModalOpen } from '@/store/modals/model'
import { setOpenedInputType } from '@/store/swap/model'
import { clsx } from 'clsx'
import { Token } from '@/types/shared'
import styles from './Input.module.scss'

type InputProps = {
  token: Token
  amount: number;
  amountInDollars: string;
  type: SwapperTypes
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  balance?: string;
}
// eslint-disable-next-line react/function-component-definition
export const Input: FC<InputProps> = ({
  token,
  amount,
  amountInDollars,
  type,
  balance,
  onChange
}) => {
  const [value, setValue] = useState<string>(amount.toString())

  const setOpenedInputTypeFx = useUnit(setOpenedInputType)
  const setIsSelectTokenModalOpenFx = useUnit(setIsSelectTokenModalOpen)

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (onChange !== undefined) onChange(event)

    let inputValue = event.target.value

    inputValue = inputValue.replace(/,/g, '.')

    if (inputValue === '0') {
      setValue('0')
      return
    }

    if (inputValue === '') {
      setValue('')
      return
    }

    const cleanedValue = inputValue.replace(/[^0-9.]/g, '')
    const normalizedValue = cleanedValue.replace(/,/g, '')

    const isValidInput = /^-?\d*\.?\d*$/.test(normalizedValue) && /^(?!.*([.])\1)[0-9]+(?:\.[0-9]{0,2})?$/.test(normalizedValue)

    if (isValidInput) {
      setValue(normalizedValue)
    }
  }

  useEffect(() => {
    setValue(Number.isNaN(amount) ? '' : amount.toString())
  }, [amount])

  return (
    <div className={styles.root}>
      <div className={styles.top}>
        <span className={styles.youTransfer}>
          You&nbsp;
          {type === 'transfer' ? 'transfer' : 'receive'}
        </span>
        <span className={styles.balance}>
          Balance:&nbsp;
          {Number(balance).toFixed(2)}
        </span>
      </div>
      <div className={styles.main}>
        <div className={styles.left}>
          <input
            disabled={type === 'receive'}
            value={value}
            type="text"
            pattern="\d+(\.\d{0,2})?"
            step="any"
            placeholder="0"
            className={styles.quantity}
            maxLength={22}
            onChange={onInputChange}
          />
          <span className={clsx(styles.dollarsContainer, amountInDollars === '0' && styles.dontShow)}>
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
              const url = new URL(token.logoURI)
              url.searchParams.append('src', src)
              url.searchParams.append('w', `${width}`)
              url.searchParams.append('q', `${quality}`)
              return url.toString()
            }}
            src={token.logoURI}
            height={32}
            width={32}
            alt={token.symbol}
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
