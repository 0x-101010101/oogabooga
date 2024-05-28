import * as Dialog from '@radix-ui/react-dialog'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import CrossIcon from '@/assets/icons/cross.svg'
import SearchIcon from '@/assets/icons/search.svg'
import { setIsSelectTokenModalOpen, useModals } from '@/store/modals/model'
import {
  $openedInputType,
  $swapperValue,
  setOpenedInputType,
  tokenChanged,
} from '@/store/swap/model'

import { Spinner } from '@/components/Spinner/Spinner'
import { $tokenList } from '@/store/token-list/model'
import { SwapperTypes } from '@/types/swapper'
import styles from './SelectTokenModal.module.scss'
import FavList from './components/FavList'
import TokenList from './components/TokenList'
import { handleAddToFav, handleGetFav, handleRemoveFromFav } from './favTokens'

export function SelectTokenModal() {
  const [searchValue, setSearchValue] = useState('')
  const { isSelectTokenModalOpen } = useModals()

  const [
    setIsSelectTokenModalOpenFx,
    setOpenedInputTypeFx,
    openedInputType,
    swapperValue,
    tokenChangedFx,
    tokenList,
  ] = useUnit([
    setIsSelectTokenModalOpen,
    setOpenedInputType,
    $openedInputType,
    $swapperValue,
    tokenChanged,
    $tokenList,
  ])

  const [favTokenList, setFavTokenList] = useState<any[]>([])

  const isTransferInputType = openedInputType === SwapperTypes.Transfer
  const currentToken = isTransferInputType
    ? swapperValue?.fromToken
    : swapperValue?.toToken

  const handleChooseToken = (tokenItem: any) => () => {
    const oppositeToken = isTransferInputType
      ? swapperValue?.toToken
      : swapperValue?.fromToken

    if (tokenItem.id === oppositeToken.id) {
      const oppositeInputType = isTransferInputType
        ? SwapperTypes.Receive
        : SwapperTypes.Transfer

      tokenChangedFx({ inputType: oppositeInputType, token: currentToken })
    }

    tokenChangedFx({ inputType: openedInputType, token: tokenItem })

    setIsSelectTokenModalOpenFx(false)
    setOpenedInputTypeFx(null)
  }

  useEffect(() => {
    const tokens = handleGetFav()

    setFavTokenList(tokens)
  }, [])

  const handleToggleFav = (token: any) => (e: any) => {
    e.stopPropagation()

    const isInFav = favTokenList.find((f) => f.id === token.id)

    if (!isInFav) {
      handleAddToFav(token)

      setFavTokenList([...(favTokenList as any), token])

      return
    }

    const newTokens = handleRemoveFromFav(token)
    setFavTokenList(newTokens)
  }

  if (!isSelectTokenModalOpen) {
    return null
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(isOpen) => {
        setIsSelectTokenModalOpenFx(isOpen)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.dialogOverlay} />
        <Dialog.Content className={styles.dialogContent}>
          <Dialog.Close asChild>
            <div className={styles.closeButtonContainer}>
              <Image
                color="black"
                className={styles.closeButton}
                src={CrossIcon}
                alt="x"
              />
            </div>
          </Dialog.Close>
          <Dialog.Title className={styles.dialogTopWrapper}>
            <div className={styles.dialogTop}>
              <span className={styles.title}>Select a token</span>
              <span className={styles.description}>
                Select a token from our default list or search for a token by
                symbol or address.
              </span>
            </div>
          </Dialog.Title>

          <div className={styles.searchContainer}>
            <Image
              src={SearchIcon}
              alt="search"
              className={styles.searchIcon}
            />
            <input
              type="text"
              placeholder="Search for token or address"
              className={styles.search}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>

          {!tokenList?.length ? (
            <Spinner isLoading stroke="#f39242" customStyles={styles.spinner} />
          ) : (
            <>
              <FavList
                favTokenList={favTokenList}
                currentToken={currentToken}
                handleChooseToken={handleChooseToken}
                handleToggleFav={handleToggleFav}
              />

              <TokenList
                tokenList={tokenList}
                handleChooseToken={handleChooseToken}
                searchValue={searchValue}
                currentToken={currentToken}
                favTokenList={favTokenList}
                handleToggleFav={handleToggleFav}
              />
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
