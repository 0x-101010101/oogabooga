"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import SwapSettingsDialog from "@/components/swap-settings/swap-settings-dialog";
import { usePageSize } from "@/hooks/use-page-size";

const SwapSettings = () => {
  const { breakpoint } = usePageSize();
  const [open, setOpen] = useState<boolean>(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="!mt-0 p-0 h-[32px] w-[32px] min-w-0 xl:h-[40px] xl:w-[40px]"
      >
        <Image
          src="/icons/settings.svg"
          alt="Settings"
          width={breakpoint === "xl" ? 20 : 16}
          height={breakpoint === "xl" ? 20 : 16}
        />
      </Button>

      <SwapSettingsDialog open={open} setOpen={setOpen} />
    </>
  );
};

export default SwapSettings;
