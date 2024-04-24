import * as ScrollArea from '@radix-ui/react-scroll-area'
import clsx from 'clsx'
import Image from 'next/image'
import React, { useMemo } from 'react'

import DefaultToken from '@/assets/images/default-token.png'

import styles from '../../SelectTokenModal.module.scss'

function TokenList(props: any) {
  const {
    tokenList,
    handleChooseToken,
    searchValue,
    favTokenList,
    currentToken,
    handleToggleFav,
  } = props

  const filteredTokens = useMemo(() => {
    const loweredSearch = searchValue.toLowerCase()

    return tokenList.filter(
      (tokenItem: any) =>
        tokenItem?.name?.toLowerCase().includes(loweredSearch) ||
        tokenItem?.symbol?.toLowerCase().includes(loweredSearch),
    )
  }, [searchValue, tokenList])

  return (
    <ScrollArea.Root type="always" className={styles.tokenList}>
      <ScrollArea.Viewport className={styles.tokenListViewport}>
        <div style={{ paddingRight: '13px' }}>
          {filteredTokens.map((tokenItem: any) => {
            const isInFavList = favTokenList.find(
              (f: any) => f.id === tokenItem.id,
            )
            const isActive = currentToken.id === tokenItem.id

            return (
              <div
                key={tokenItem?.symbol}
                className={clsx([
                  styles.tokenListItem,
                  isActive && styles.activeTokenListItem,
                ])}
                onKeyUp={!isActive ? handleChooseToken(tokenItem) : null}
                onClick={!isActive ? handleChooseToken(tokenItem) : null}
              >
                <div className={styles.tokenListItemLeft}>
                  <Image
                    loader={({ src, width, quality }) => {
                      let url

                      if (tokenItem?.tokenURI) {
                        url = new URL(tokenItem?.tokenURI)

                        url.searchParams.append('src', src)
                        url.searchParams.append('w', `${width}`)
                        url.searchParams.append('q', `${quality}`)
                      } else {
                        url = src
                      }

                      return url.toString()
                    }}
                    className={styles.tokenListItemLogo}
                    src={tokenItem?.tokenURI ?? DefaultToken}
                    width={40}
                    height={40}
                    alt={tokenItem.symbol}
                  />
                  <div className={styles.tokenListItemRight}>
                    <div className={styles.tokenListItemRightCurrencySymbol}>
                      {tokenItem?.symbol}
                    </div>
                    <div className={styles.tokenListItemRightCurrencyName}>
                      {tokenItem?.name}
                    </div>
                  </div>
                </div>

                <div
                  className={clsx([
                    styles.favoriteIcon,
                    isInFavList && styles.activeFavIcon,
                  ])}
                  onKeyUp={handleToggleFav(tokenItem)}
                  onClick={handleToggleFav(tokenItem)}
                >
                  ⭐
                </div>
              </div>
            )
          })}
        </div>
      </ScrollArea.Viewport>

      <ScrollArea.Scrollbar className={styles.scrollBar} orientation="vertical">
        <ScrollArea.Thumb className={styles.thumb} />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  )
}

export default TokenList
