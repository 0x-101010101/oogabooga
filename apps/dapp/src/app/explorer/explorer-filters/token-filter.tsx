'use client'

import { Check, ChevronDown } from 'lucide-react'
import * as React from 'react'

import TokenInfo from '@/components/token-info/token-info'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Image from 'next/image'

type TokenFilterProps = {
  filterToken: string
  setFilterToken: (token: string) => void
}

const TokenFilter = ({ filterToken, setFilterToken }: TokenFilterProps) => {
  const tokens = useOBStore.use.tokenList()

  const [open, setOpen] = React.useState(false)

  const currentToken = tokens.find((token) => token.address === filterToken)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          aria-expanded={open}
          className="w-full md:w-[180px] justify-between text-white border border-[#262626]! bg-[#262626] overflow-hidden"
        >
          <div className="flex flex-row gap-1 items-center">
            <Image
              src="/filter.svg"
              alt="Filter tokens"
              width={13}
              height={13}
              className="mr-2"
            />
            <p>
              {filterToken && currentToken ? (
                <TokenInfo
                  address={currentToken.address}
                  hideName
                  imageSize={17}
                  textClasses="text-[15px]! font-normal "
                  containerClasses="gap-1!"
                  linkClasses="hover:opacity-100"
                  isLink={false}
                  isCutTokenSymbol
                />
              ) : (
                'All tokens'
              )}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-primary" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0 bg-[#262626] border border-[#404040]">
        <Command
          filter={(value, search) => {
            if (!search || search === '') return 1

            const token = tokens.find((t) => t.address === value)
            if (token) {
              const searchLower = search.toLowerCase()

              return token.address.toLowerCase().includes(searchLower) ||
                token.symbol.toLowerCase().includes(searchLower) ||
                token.name.toLowerCase().includes(searchLower)
                ? 1
                : 0
            }

            return 0
          }}
        >
          <CommandInput placeholder="Search token..." />
          <CommandList>
            <CommandEmpty>No token found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value=""
                onSelect={() => {
                  setFilterToken('')
                  setOpen(false)
                }}
              >
                <Check
                  className={cn(
                    'mr-2 h-4 w-4',
                    filterToken === '' ? 'opacity-100' : 'opacity-0',
                  )}
                />
                All tokens
              </CommandItem>
              {tokens.map((token) => (
                <CommandItem
                  key={token.address}
                  value={token.address}
                  onSelect={(currentValue) => {
                    setFilterToken(
                      currentValue === filterToken ? '' : currentValue,
                    )
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      filterToken === token.address
                        ? 'opacity-100'
                        : 'opacity-0',
                    )}
                  />
                  <TokenInfo
                    address={token.address}
                    hideName
                    imageSize={17}
                    textClasses="text-[15px]! font-normal "
                    containerClasses="gap-1!"
                    linkClasses="hover:opacity-100"
                    isLink={false}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default TokenFilter
