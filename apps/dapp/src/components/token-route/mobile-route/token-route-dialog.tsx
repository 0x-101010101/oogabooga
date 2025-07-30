'use client'

import ColorSettings from '@/components/token-route/color-settings/color-settings'
import SadBera from '@/components/token-route/sankey/sad-bera'
import { SankeyChartWrapper } from '@/components/token-route/sankey/sankey-chart-wrapper'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useSankeySize } from '@/hooks/sankey/use-sankey-size'
import { useOBStore } from '@/store/store'

type TokenRouteDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
}

const TokenRouteDialog = ({ open, setOpen }: TokenRouteDialogProps) => {
  const onOpenChange = (open: boolean) => {
    setOpen(open)
  }
  const { width, height } = useSankeySize()
  const routeData = useOBStore.use.routeData()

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
        {routeData.route.length === 0 ? (
          <SadBera message="We haven't found any routes for this pair. Please try again later." />
        ) : (
          <div className="sankey-scrollbar w-full  flex flex-col justify-center overflow-x-scroll text-white py-6">
            <SankeyChartWrapper width={width} height={height} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default TokenRouteDialog
