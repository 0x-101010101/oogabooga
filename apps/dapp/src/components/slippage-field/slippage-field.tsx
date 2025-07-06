import type React from 'react'
import { Input } from '@/components/ui/input'
import { handleAmountInputChange } from '@/lib/utils'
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

  return (
    <div className=" flex flex-row justify-center">
      <div className="w-[60px]">
        <Input
          value={slippage}
          onChange={(e) => handleSlippageChange(e)}
          className={`text-center bg-transparent h-[20px] font-normal border-[#787878] focus:border-mainblack-foreground rounded-md ${error ? 'border-error focus:border-error' : ''} text-[#4e3c27]`}
        />
      </div>
    </div>
  )
}

export default SlippageField
