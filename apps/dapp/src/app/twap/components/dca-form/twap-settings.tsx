'use client'
import SlippageField from '@/components/slippage-field/slippage-field'
import { SLIPPAGE_TABS } from '@/components/swap-settings/constant'
import SettingsTabs from '@/components/swap-settings/tabs/settings-tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { VALIDATION_MESSAGES } from '@/lib/assets/validation-messages'
import { DEFAULT_SLIPPAGE } from '@/lib/constants/constants'
import { useOBPersistedStore } from '@/store/persisted-store'

type TwapSettingsDialog = {
  open: boolean
  setOpen: (open: boolean) => void
}

const TwapSettingsDialog = ({ open, setOpen }: TwapSettingsDialog) => {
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
            Twap Settings
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b" />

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
          <div className="my-2" />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default TwapSettingsDialog
