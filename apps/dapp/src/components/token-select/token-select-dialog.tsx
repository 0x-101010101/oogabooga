import { TokenListItem } from '@/components/token-select/token-list-item'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useTokenListBalances } from '@/hooks/use-token-list-balances'
import { useTokenListSearch } from '@/hooks/use-token-list-search'
import { TokenAmountControlTypes } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import Image from 'next/image'
import { useEffect } from 'react'

type TokenSelectDialogProps = {
  isTradingCompetition?: boolean
}

const TokenSelectDialog = ({
  isTradingCompetition,
}: TokenSelectDialogProps) => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()
  const setIsSelectTokenDialogOpen = useOBStore.use.setIsSelectTokenDialogOpen()
  const userTokens = useOBPersistedStore.use.userTokens()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const amountControlType = useOBStore.use.amountControlType()

  const {
    searchTokenQuery,
    setSearchTokenQuery,
    searchTokens,
    tags,
    activeCategory,
    setActiveCategory,
  } = useTokenListSearch({ isTradingCompetition })

  const {
    fetchTokenListBalances,
    isFetching: isBalanceFetching,
    isLoading: isBalanceLoading,
  } = useTokenListBalances({ isTradingCompetition })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isSelectTokenDialogOpen) {
      fetchTokenListBalances()
    }
  }, [isSelectTokenDialogOpen])

  const featuredTokens = searchTokens?.filter((token) =>
    token.tags?.includes('featured'),
  )

  const filteredSearchTokens = searchTokens.filter((token) => {
    const isNotFeatured = !token.tags?.includes('featured')
    const isNotUserTokenOnTc = !(
      isTradingCompetition &&
      userTokens.some((t) => isEqualAddress(t.address, token.address))
    )
    return isNotFeatured && isNotUserTokenOnTc
  })

  return (
    <Dialog
      open={isSelectTokenDialogOpen}
      onOpenChange={setIsSelectTokenDialogOpen}
    >
      <DialogContent className="w-full sm:w-[460px] bg-mainblack border-none ">
        <DialogHeader className="text-white ">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Select a token
          </DialogTitle>
          <p className="text-[13px] text-white opacity-60">
            Select a token from our list
            {/*or search for a token by symbol or address*/}
          </p>
        </DialogHeader>
        <div>
          <div className="pr-4">
            <Input
              value={searchTokenQuery}
              placeholder="Search by token name or address"
              className="p-2 h-[40px] w-full placeholder:text-mainblack-foreground bg-input-bg rounded-lg focus:border-mainblack-foreground"
              onInput={(e) => setSearchTokenQuery(e.currentTarget.value)}
              icon={
                <Image
                  width={18}
                  height={18}
                  src="/icons/search.svg"
                  alt="Search"
                  className="opacity-60"
                />
              }
            />

            <div className="flex flex-row gap-2 flex-wrap mb-2 mt-4">
              {tags.length !== 0 &&
                tags.map((tag) => (
                  <div
                    onClick={() => setActiveCategory(tag)}
                    key={tag}
                    className={`border ${tag === activeCategory ? 'border-primary' : 'border-[#262626]'} flex flex-row items-center   cursor-pointer h-[30px] rounded-full px-3 bg-[#262626] hover:border-white`}
                  >
                    <p className="text-white text-[10px] capitalize">{tag}</p>
                  </div>
                ))}
            </div>
          </div>
          {isBalanceLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !searchTokens?.length ? (
            <div className="h-72 flex flex-col gap-1 justify-center items-center">
              <Image
                src="/crying-bera.png"
                alt="No tokens found"
                width={100}
                height={100}
              />
              <h4 className="text-mainblack-foreground">No tokens found</h4>
            </div>
          ) : (
            <ScrollArea className="h-96 w-full  pr-3">
              <div className="flex flex-col gap-2 sm:w-[420px]">
                {featuredTokens.length > 0 && (
                  <>
                    <div className="flex-row flex gap-x-0.5 items-center">
                      <Image
                        src="/icons/stars.svg"
                        alt="Featured tokens"
                        width={24}
                        height={24}
                      />
                      <h3 className="mt-2 text-white opacity-60 text-[13px] font-medium">
                        Featured tokens{' '}
                      </h3>
                    </div>

                    {featuredTokens.map((token) => (
                      <TokenListItem
                        isBalanceFetching={isBalanceFetching}
                        key={token.address}
                        token={token}
                        disabled={
                          amountControlType === TokenAmountControlTypes.Pay
                            ? fromToken.address === token.address
                            : toToken.address === token.address
                        }
                      />
                    ))}
                  </>
                )}

                <h3 className="mt-2 text-white opacity-60 text-[13px] font-medium">
                  All tokens{' '}
                </h3>
                {filteredSearchTokens.map((token) => (
                  <TokenListItem
                    isBalanceFetching={isBalanceFetching}
                    key={token.address}
                    token={token}
                    disabled={
                      amountControlType === TokenAmountControlTypes.Pay
                        ? fromToken.address === token.address
                        : toToken.address === token.address
                    }
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export { TokenSelectDialog }
