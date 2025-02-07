'use client'

import GasSpeedSettings from '@/components/gas-speed-settings/gas-speed-settings'
import LiquidityProviders from '@/components/liquidity-providers/liquidity-providers'
import SlippageField from '@/components/slippage-field/slippage-field'
import ConcurrentTxMode from '@/components/swap-settings/concurrent-transactions/concurrent-tx-mode'
import { SLIPPAGE_TABS } from '@/components/swap-settings/constant'
import GaslessSettings from '@/components/swap-settings/gasless-settings/gasless-settings'
import SettingsTabs from '@/components/swap-settings/tabs/settings-tabs'
import ToastSettings from '@/components/toasts-settings/toast-settings'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CONFIG } from '@/config/env'
import { DEFAULT_SLIPPAGE } from '@/hooks/use-swap-form'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useOBPersistedStore } from '@/store/persisted-store'

type SwapSettingsDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
}

const SwapSettingsDialog = ({ open, setOpen }: SwapSettingsDialogProps) => {
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders()

  const swapForm = useSwapFormContext()

  const slippage = swapForm.watch('slippage')

  const handleSlippageTabChange = (slippage: string) => {
    swapForm.setValue('slippage', Number(slippage))
  }

  //in case user's left wrong slippage input
  const onOpenChange = (open: boolean) => {
    if (!slippage || slippage <= 0 || slippage > 100) {
      swapForm.setValue('slippage', DEFAULT_SLIPPAGE)
      swapForm.trigger('slippage')
    }

    if (!selectedLiquidityProviders.length) {
      setSelectedLiquidityProviders([...liquidityProviders])
    }

    setOpen(open)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:w-[400px] bg-mainblack border-none">
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Settings
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b" />

        <GasSpeedSettings />

        <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
          <p className="text-[14px] ">Slippage Tolerance (%)</p>
          <SettingsTabs
            tabs={SLIPPAGE_TABS}
            measure="%"
            handleChange={handleSlippageTabChange}
            customField={<SlippageField />}
            defaultValue={String(slippage)}
          />
          {swapForm?.formState?.errors?.slippage && (
            <p className="text-error text-[10px]">
              {swapForm.formState.errors.slippage.message}
            </p>
          )}
        </div>

        {CONFIG.IS_GASLESS_TX_ENABLED && <GaslessSettings />}

        <LiquidityProviders />

        {CONFIG.IS_CONCURRENT_TRANSACTIONS && <ConcurrentTxMode />}

        <ToastSettings />
      </DialogContent>
    </Dialog>
  )
}

export default SwapSettingsDialog
