import React from "react";
import { SettingsSwitch } from "@/components/swap-settings/switch/settings-switch";
import Link from "next/link";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";

const GaslessSettings = () => {
  const swapForm = useSwapFormContext();

  const isGaslessTx = swapForm.watch("isGaslessTx");

  const handleMetaTxToggleChange = (checked: boolean) => {
    swapForm.setValue("isGaslessTx", checked);
  };

  return (
    <div className="text-white flex flex-col gap-2.5 mt-2">
      <div className="flex flex-row justify-between items-center">
        <p className="text-[14px] ">Gasless Transaction</p>
        <SettingsSwitch
          checked={isGaslessTx}
          onCheckedChange={handleMetaTxToggleChange}
        />
      </div>
      <p className="text-[10px] text-mainblack-foreground font-light">
        Toggle to enable or disable gasless transactions for cheaper swaps on
        Berachain. This feature ensures efficient and cost-effective
        transactions.
        <Link
          href="http://blog.oogabooga.io/what-are-gasless-swaps"
          target="_blank"
          className="hover:underline text-primary"
        >
          Learn more
        </Link>
      </p>
    </div>
  );
};

export default GaslessSettings;
