'use client'

import DropdownIcon from '@/assets/icons/dropdown.svg'
import CrossIcon from '@/assets/icons/cross.svg'
import SearchIcon from '@/assets/icons/search.svg'
import CheckIcon from '@/assets/icons/check.svg'
import { InputValue, SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import {
  ChangeEvent, FC, useEffect, useState
} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as ScrollArea from '@radix-ui/react-scroll-area'
import { mockTokens } from '@/mock/defaultTokenList'
import { tokenChanged } from '@/store/swap/model'
import styles from './Input.module.scss'

type InputProps = InputValue & {
  type: SwapperTypes
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}
// eslint-disable-next-line react/function-component-definition
export const Input: FC<InputProps> = (props) => {
  const {
    token,
    amount,
    amountInDollars,
    type,
    onChange
  } = props

  const [value, setValue] = useState<string>(amount.toString())
  const [searchValue, setSearchValue] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (onChange !== undefined) onChange(event)

    let inputValue = event.target.value

    inputValue = inputValue.replace(/,/g, '.')

    if (inputValue === '') {
      setValue('')
      return
    }

    const cleanedValue = inputValue.replace(/[^0-9.,]/g, '')
    const normalizedValue = cleanedValue.replace(/,/g, '')

    const isValidInput = /^-?\d*\.?\d*$/.test(normalizedValue) && /^(?!.*([.,])\1)[0-9]+(?:\.[0-9]{0,2})?$/.test(normalizedValue)

    if (isValidInput) {
      const newValue = normalizedValue.startsWith('0') ? normalizedValue.slice(1) : normalizedValue
      setValue(newValue)
    }
  }
  //
  // useEffect(() => {
  //   console.log(props)
  // }, [props])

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
          <span className={styles.dollarsContainer}>
            <span className={styles.dollars}>{amountInDollars}</span>
          </span>
        </div>

        <Dialog.Root open={isModalOpen} onOpenChange={setIsModalOpen}>
          <Dialog.Trigger asChild>
            <div className={styles.right}>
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
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className={styles.dialogOverlay} />
            <Dialog.Content className={styles.dialogContent}>
              <Dialog.Close asChild>
                <div className={styles.closeButtonContainer}>
                  <Image color="black" className={styles.closeButton} src={CrossIcon} alt="x" />
                </div>
              </Dialog.Close>
              <Dialog.Title>
                <div className={styles.dialogTop}>
                  <span className={styles.title}>Select a token</span>
                  <span className={styles.description}>Select a token from our default list or search for a token by symbol or address.</span>
                </div>
              </Dialog.Title>

              <div className={styles.searchContainer}>
                <Image src={SearchIcon} alt="search" className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search for token or address"
                  className={styles.search}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                />
              </div>

              <ScrollArea.Root className={styles.tokenList}>
                <ScrollArea.Viewport className={styles.tokenListViewport}>
                  {mockTokens
                    .filter((tokenItem) => tokenItem.name.toLowerCase()
                      .includes(searchValue.toLowerCase()) || token.symbol.toLowerCase()
                      .includes(searchValue.toLowerCase()))
                    .map((tokenItem) => (
                      <div
                        key={tokenItem.symbol}
                        className={styles.tokenListItem}
                        onClick={() => {
                          tokenChanged({ inputType: type, token: tokenItem })
                          setIsModalOpen(false)
                        }}
                      >
                        <Image
                          loader={({
                            src,
                            width,
                            quality
                          }) => {
                            const url = new URL(tokenItem.logoURI)
                            url.searchParams.append('src', src)
                            url.searchParams.append('w', `${width}`)
                            url.searchParams.append('q', `${quality}`)
                            return url.toString()
                          }}
                          className={styles.tokenListItemLogo}
                          src={tokenItem.logoURI}
                          width={40}
                          height={40}
                          alt="honey"
                        />
                        <div className={styles.tokenListItemRight}>
                          <div
                            className={styles.tokenListItemRightCurrencySymbol}
                          >
                            {tokenItem.symbol}
                          </div>
                          <div
                            className={styles.tokenListItemRightCurrencyName}
                          >
                            {tokenItem.name}
                          </div>
                        </div>
                        {token === tokenItem && (
                        <div className={styles.activeCheck}>
                          <Image src={CheckIcon} alt="check" width={20} height={20} />
                        </div>
                        )}
                      </div>
                    ))}
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar className={styles.scrollAreaScrollbar} orientation="vertical">
                  <ScrollArea.Thumb className={styles.scrollAreaThumb} />
                </ScrollArea.Scrollbar>
              </ScrollArea.Root>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </div>
  )
}
