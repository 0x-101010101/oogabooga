'use client'

import ColorSettings from '@/components/token-route/color-settings/color-settings'
import { SankeyChart } from '@/components/token-route/sankey/sankey-chart'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useSankeySize } from '@/hooks/sankey/use-sankey-size'

type TokenRouteDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
}

const TokenRouteDialog = ({ open, setOpen }: TokenRouteDialogProps) => {
  const onOpenChange = (open: boolean) => {
    setOpen(open)
  }

  const { width, height } = useSankeySize()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className=" bg-mainblack border-none">
        <DialogHeader className="text-white text-left flex flex-row justify-between pr-10">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Route
          </DialogTitle>
          <ColorSettings />
        </DialogHeader>
        <div className="w-full border-b" />
        <div className="sankey-scrollbar w-full  flex flex-col justify-center overflow-x-scroll text-white py-6">
          <SankeyChart width={width} height={height} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default TokenRouteDialog
