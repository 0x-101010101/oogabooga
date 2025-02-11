import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useEffect } from 'react'

export const usePersistedSlippage = () => {
  const persisteSlippage = useOBPersistedStore.use.persistedSlippage()
  const setPersistedSlippage = useOBPersistedStore.use.setPersistedSlippage()

  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (slippage !== persisteSlippage) setPersistedSlippage(slippage)
  }, [slippage])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (slippage !== persisteSlippage)
      swapForm.setValue('slippage', persisteSlippage)
  }, [])
}
