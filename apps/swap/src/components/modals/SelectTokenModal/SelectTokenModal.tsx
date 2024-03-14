import * as Dialog from '@radix-ui/react-dialog'
import { setIsSelectTokenModalOpen, useModals } from '@/store/modals/model'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import CrossIcon from '@/assets/icons/cross.svg'
import SearchIcon from '@/assets/icons/search.svg'
import * as ScrollArea from '@radix-ui/react-scroll-area'
import {
  $openedInputType, $swapperValue, setOpenedInputType, tokenChanged
} from '@/store/swap/model'
import CheckIcon from '@/assets/icons/check.svg'
import {
  useEffect, useState
} from 'react'
import { SwapperTypes } from '@/types/swapper'
import { Token } from '@/types/shared'
import styles from './SelectTokenModal.module.scss'

export function SelectTokenModal() {
  const [searchValue, setSearchValue] = useState('')
  const [tokenList, setTokenList] = useState<Token[]>([])
  const { isSelectTokenModalOpen } = useModals()

  const [setIsSelectTokenModalOpenFx, setOpenedInputTypeFx, openedInputType, swapperValue, tokenChangedFx] = useUnit([setIsSelectTokenModalOpen, setOpenedInputType, $openedInputType, $swapperValue, tokenChanged])

  const currentToken = openedInputType === SwapperTypes.Transfer ? swapperValue?.fromToken : swapperValue?.toToken

  async function getTokenList() {
    const response = await fetch('https://token-list-production.up.railway.app/')
    const json = await response.json()
    console.log(json)
    setTokenList(json)
    tokenChangedFx({ inputType: openedInputType, token: json.filter((a: Token) => a.symbol === 'BERA') })
  }

  useEffect(() => {
    getTokenList()
  }, [])

  return (
    <Dialog.Root
      open={isSelectTokenModalOpen}
      onOpenChange={(isOpen) => {
        setIsSelectTokenModalOpenFx(isOpen)
      }}
    >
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
              {tokenList
              // FIXME
                .filter((tokenItem) => tokenItem?.name?.toLowerCase()
                  .includes(searchValue.toLowerCase()) || tokenItem?.symbol?.toLowerCase()
                  .includes(searchValue.toLowerCase()))
                .map((tokenItem) => (
                  <div
                    key={tokenItem?.symbol}
                    className={styles.tokenListItem}
                    onClick={() => {
                      tokenChangedFx({ inputType: openedInputType, token: tokenItem })
                      setIsSelectTokenModalOpenFx(false)
                      setOpenedInputTypeFx(null)
                    }}
                  >
                    <Image
                      loader={({
                        src,
                        width,
                        quality
                      }) => {
                        // FIXME
                        const url = new URL(tokenItem?.tokenURI ?? '')
                        url.searchParams.append('src', src)
                        url.searchParams.append('w', `${width}`)
                        url.searchParams.append('q', `${quality}`)
                        return url.toString()
                      }}
                      className={styles.tokenListItemLogo}
                      // FIXME
                      src={tokenItem?.tokenURI ?? ''}
                      width={40}
                      height={40}
                      alt="honey"
                    />
                    <div className={styles.tokenListItemRight}>
                      <div
                        className={styles.tokenListItemRightCurrencySymbol}
                      >
                        {tokenItem?.symbol}
                      </div>
                      <div
                        className={styles.tokenListItemRightCurrencyName}
                      >
                        {tokenItem?.name}
                      </div>
                    </div>
                    {currentToken === tokenItem && (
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
          <div className={styles.bottom} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
