"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SankeyChart } from "@/components/token-route/sankey/sankey-chart";
import React from "react";
import { useSankeySize } from "@/hooks/use-sankey-size";

type TokenRouteDialogProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const TokenRouteDialog = ({ open, setOpen }: TokenRouteDialogProps) => {
  const onOpenChange = (open: boolean) => {
    setOpen(open);
  };

  const { width, height } = useSankeySize();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className=" bg-mainblack border-none">
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Route
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b"></div>
        <div className="sankey-scrollbar w-full  flex flex-col justify-center overflow-x-scroll text-white py-6">
          <SankeyChart width={width} height={height} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TokenRouteDialog;
