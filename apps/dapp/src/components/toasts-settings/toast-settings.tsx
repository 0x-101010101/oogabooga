import { useId } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { useOBPersistedStore } from '@/store/persisted-store'

const ToastSettings = () => {
  const isChecked = useOBPersistedStore.use.isAutoHideTxReceipt()
  const setIsAutoHideTxReceipt =
    useOBPersistedStore.use.setIsAutoHideTxReceipt()
  const checkboxId = useId()

  return (
    <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
      <p className="text-[14px] ">UX Settings</p>
      <div className="flex items-center mb-2">
        <Checkbox
          id={checkboxId}
          checked={isChecked}
          onCheckedChange={setIsAutoHideTxReceipt}
          className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor={checkboxId} className="ml-2 text-[12px] cursor-pointer">
          Auto-Hide Transaction Receipts
        </label>
      </div>
    </div>
  )
}

export default ToastSettings
