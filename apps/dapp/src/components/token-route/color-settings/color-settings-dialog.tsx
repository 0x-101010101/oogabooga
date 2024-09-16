import SankeyPalettes from '@/components/token-route/color-settings/sankey-palettes'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type ColorSettingsDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
}

const ColorSettingsDialog = ({ open, setOpen }: ColorSettingsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-full sm:w-[400px] bg-mainblack border-none">
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            Color Palette
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b" />

        <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
          <SankeyPalettes />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ColorSettingsDialog
