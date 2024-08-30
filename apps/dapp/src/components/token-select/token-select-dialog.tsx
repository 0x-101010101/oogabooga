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
import { useOBStore } from '@/store/store'
import Image from 'next/image'
import { useEffect } from 'react'

const TokenSelectDialog = () => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()
  const setIsSelectTokenDialogOpen = useOBStore.use.setIsSelectTokenDialogOpen()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const amountControlType = useOBStore.use.amountControlType()

  const { searchTokenQuery, setSearchTokenQuery, searchTokens } =
    useTokenListSearch()

  const {
    fetchTokenListBalances,
    isFetching: isBalanceFetching,
    isLoading: isBalanceLoading,
  } = useTokenListBalances()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isSelectTokenDialogOpen) {
      fetchTokenListBalances()
    }
  }, [isSelectTokenDialogOpen])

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
          <Input
            value={searchTokenQuery}
            placeholder="Search by token name or address"
            className="p-2 h-[40px] w-full mb-6 placeholder:text-mainblack-foreground bg-input-bg rounded-lg focus:border-mainblack-foreground"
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
                {searchTokens.map((token) => (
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
