'use client'

import DropdownIcon from '@/assets/icons/dropdown.svg'
import { Icon } from '@/types/icon'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { ChangeEvent, FC, useState } from 'react'
import styles from './Input.module.scss'

type InputProps = {
  type: SwapperTypes
  icon: Icon
  currency: string
}
// eslint-disable-next-line react/function-component-definition
export const Input: FC<InputProps> = (props) => {
  const { icon, currency, type } = props
  const [value, setValue] = useState('500.00')

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (onChange !== undefined) onChange(event)

    const inputValue = event.target.value

    if (inputValue === '') {
      setValue('')
      return
    }

    const cleanedValue = inputValue.replace(/[^0-9.,]/g, '')

    const normalizedValue = cleanedValue.replace(/,/g, '.')

    const isValidInput = /^-?\d*\.?\d*$/.test(normalizedValue)
      && /^(?!.*([.,])\1)[0-9]+(?:\.[0-9]{0,10})?$/.test(normalizedValue)

    if (isValidInput) {
      console.log(normalizedValue)
      setValue(normalizedValue)
    }
  }

  return (
    <div className={styles.root}>
      <div className={styles.top}>
        <span className={styles.youTransfer}>
          You&nbsp;
          {type === 'transfer' ? 'transfer' : 'receive'}
        </span>
        <span className={styles.balance}>Balance: $1204.40</span>
      </div>
      <div className={styles.main}>
        <div className={styles.left}>
          <input
            value={value}
            type="text"
            pattern="\d+(\.\d{0,2})?"
            step="any"
            className={styles.quantity}
            maxLength={20}
            onChange={onInputChange}
          />
          <span className={styles.dollarsContainer}>
            <span className={styles.dollars}>($500.04)</span>
          </span>
        </div>
        <div className={styles.right}>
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
            <span className={styles.currency}>{currency}</span>
            <Image
              className={styles.dropdownIcon}
              src={DropdownIcon}
              height={16}
              width={16}
              alt="dropdown"
            />
          </div>
          <div className={styles.dropdownMenu}>
            <ul>
              <li>ETH</li>
              <li>USDT</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
