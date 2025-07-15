import type React from 'react'
import { twMerge } from 'tailwind-merge'
import { Input } from '@/components/ui/input'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { handleAmountInputChange, isBeraChain } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'

const SlippageField = () => {
  const slippage = useOBPersistedStore.use.slippage()
  const setSlippage = useOBPersistedStore.use.setSlippage()

  const handleSlippageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if ((value === '' || Number(value) <= 100) && value.length < 5) {
      handleAmountInputChange(e, undefined, 2)
      setSlippage(e.target.value)
    }
  }

  const error = Number(slippage) > 100 || Number(slippage) < 0
  const isBerachain = isBeraChain(DEFAULT_CHAIN_ID)

  return (
    <div className=" flex flex-row justify-center">
      <div className="w-[60px]">
        <Input
          value={slippage}
          onChange={(e) => handleSlippageChange(e)}
          className={twMerge(
            'text-center bg-transparent h-[20px] font-normal border focus:border-mainblack-foreground rounded-md',
            error ? 'border-error focus:border-error' : '',
            isBerachain
              ? 'text-[#4e3c27]'
              : 'text-black border-mainblack-foreground focus:border-black',
          )}
        />
      </div>
    </div>
  )
}

export default SlippageField
