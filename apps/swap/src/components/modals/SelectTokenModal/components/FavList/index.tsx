import Image from 'next/image'
import React from 'react'

import CrossIcon from '@/assets/icons/cross.svg'
import DefaultToken from '@/assets/images/default-token.png'

import styles from '../../SelectTokenModal.module.scss'

// TODO: add types
type TFavListProps = {
  favTokenList: any[]
  handleChooseToken: any
  currentToken: any
  handleToggleFav: any
}

function FavList(props: TFavListProps) {
  const { favTokenList, handleToggleFav, handleChooseToken, currentToken } =
    props

  return (
    <div className={styles.favListWrapper}>
      {favTokenList?.map((tokenItem: any) => {
        const isActive = tokenItem.id === currentToken.id

        return (
          <div
            key={tokenItem?.symbol}
            className={`${styles.favListItem} ${
              isActive ? styles.favListItemActive : ''
            }`}
            onKeyUp={!isActive ? handleChooseToken(tokenItem) : null}
            onClick={!isActive ? handleChooseToken(tokenItem) : null}
          >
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
              className={styles.favListItemLogo}
              src={tokenItem?.tokenURI ?? DefaultToken}
              width={24}
              height={24}
              alt="honey"
            />
            <div className={styles.tokenListItemRight}>
              <div className={styles.tokenListItemRightCurrencySymbol}>
                {tokenItem?.symbol}
              </div>
            </div>

            <Image
              color="black"
              className={styles.removeButton}
              onClick={handleToggleFav(tokenItem)}
              src={CrossIcon}
              alt="x"
            />
          </div>
        )
      })}
    </div>
  )
}

export default FavList
