import Image from 'next/image'
import { useState } from 'react'
import ColorSettingsDialog from '@/components/token-route/color-settings/color-settings-dialog'
import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { Breakpoints } from '@/lib/constants/constants'

const ColorSettings = () => {
  const { breakpoint } = usePageSize()
  const [open, setOpen] = useState<boolean>(false)

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="mt-0! p-0 h-[32px] w-[32px] min-w-0 xl:h-[40px] xl:w-[40px]"
      >
        <Image
          src="icons/color-pick.svg"
          alt="Settings"
          width={breakpoint === Breakpoints.XL ? 18 : 16}
          height={breakpoint === Breakpoints.XL ? 18 : 16}
        />
      </Button>

      <ColorSettingsDialog open={open} setOpen={setOpen} />
    </>
  )
}

export default ColorSettings
