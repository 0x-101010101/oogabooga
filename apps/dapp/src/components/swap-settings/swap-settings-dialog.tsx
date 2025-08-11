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
import { VALIDATION_MESSAGES } from '@/lib/assets/validation-messages'
import { DEFAULT_SLIPPAGE } from '@/lib/constants/constants'
import { useOBPersistedStore } from '@/store/persisted-store'

type SwapSettingsDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  isMetaAggregator: boolean
}

const SwapSettingsDialog = ({
  open,
  setOpen,
  isMetaAggregator,
}: SwapSettingsDialogProps) => {
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders()

  const slippage = useOBPersistedStore.use.slippage()
  const setSlippage = useOBPersistedStore.use.setSlippage()

  const handleSlippageTabChange = (slippage: string) => {
    setSlippage(slippage)
  }

  //in case user's left wrong slippage input
  const onOpenChange = (open: boolean) => {
    const numSlippage = Number(slippage)
    if (!numSlippage || numSlippage <= 0 || numSlippage > 100) {
      setSlippage(DEFAULT_SLIPPAGE)
    }

    if (!selectedLiquidityProviders.length) {
      setSelectedLiquidityProviders(Object.assign([], liquidityProviders))
    }

    setOpen(open)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:w-[400px] bg-mainblack border-none max-h-[100%] overflow-y-auto sankey-scrollbar overflow-x-hidden">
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
            defaultValue={slippage}
          />
          {(Number(slippage) > 100 || Number(slippage) < 0) && (
            <p className="text-error text-[10px]">
              {VALIDATION_MESSAGES.SLIPPAGE_MIN_MAX}
            </p>
          )}
        </div>

        {CONFIG.IS_GASLESS_TX_ENABLED && <GaslessSettings />}

        {!isMetaAggregator && <LiquidityProviders />}

        {/*<RpcSettings />*/}

        {CONFIG.IS_CONCURRENT_TRANSACTIONS && <ConcurrentTxMode />}

        <ToastSettings />
      </DialogContent>
    </Dialog>
  )
}

export default SwapSettingsDialog
