import { useId } from 'react'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { Checkbox } from '@/components/ui/checkbox'
import { useOBPersistedStore } from '@/store/persisted-store'

const ConcurrentTxMode = () => {
  const isChecked = useOBPersistedStore.use.concurrentTransactionsMode()
  const setConcurrentTransactionsMode =
    useOBPersistedStore.use.setConcurrentTransactionsMode()
  const checkboxId = useId()
  return (
    <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
      <p className="text-[14px] ">Transaction Settings</p>
      <div className="flex items-center mb-2">
        <Checkbox
          id={checkboxId}
          checked={isChecked}
          onCheckedChange={setConcurrentTransactionsMode}
          className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor={checkboxId} className="ml-2 text-[12px] cursor-pointer">
          Concurrent Transaction Mode{' '}
          <InfoTooltip
            isWhite
            size={12}
            text="Sends transactions one after another without waiting for the previous one to finish."
            align="center"
          />
        </label>
      </div>
    </div>
  )
}

export default ConcurrentTxMode
