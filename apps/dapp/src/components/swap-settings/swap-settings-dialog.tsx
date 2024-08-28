"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SettingsTabs from "@/components/swap-settings/tabs/settings-tabs";
import { SLIPPAGE_TABS } from "@/components/swap-settings/constant";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import SlippageField from "@/components/slippage-field/slippage-field";
import { DEFAULT_SLIPPAGE } from "@/hooks/use-swap-form";
import GaslessSettings from "@/components/swap-settings/gasless-settings/gasless-settings";
import LiquidityProviders from "@/components/liquidity-providers/liquidity-providers";
import { useOBPersistedStore } from "@/store/persisted-store";
import { CONFIG } from "@/config/env";

type SwapSettingsDialogProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const SwapSettingsDialog = ({ open, setOpen }: SwapSettingsDialogProps) => {
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders();
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders();
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders();

  const swapForm = useSwapFormContext();

  const slippage = swapForm.watch("slippage");

  const handleSlippageTabChange = (slippage: string) => {
    swapForm.setValue("slippage", Number(slippage));
  };

  //in case user's left wrong slippage input
  const onOpenChange = (open: boolean) => {
    if (!slippage || slippage <= 0 || slippage > 100) {
      swapForm.setValue("slippage", DEFAULT_SLIPPAGE);
      swapForm.trigger("slippage");
    }

    if (!selectedLiquidityProviders.length) {
      setSelectedLiquidityProviders([...liquidityProviders]);
    }

    setOpen(open);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:w-[400px] bg-mainblack border-none">
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Settings
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b"></div>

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
      </DialogContent>
    </Dialog>
  );
};

export default SwapSettingsDialog;
