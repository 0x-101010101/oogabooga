'use client'

import Image from 'next/image'
import { useState } from 'react'
import SwapSettingsDialog from '@/components/swap-settings/swap-settings-dialog'
import { Button } from '@/components/ui/button'
import UpdateTradeDataButton from '@/components/update-trade-data-button/update-trade-data-button'
import { usePageSize } from '@/hooks/use-page-size'
import { Breakpoints } from '@/lib/constants/constants'

type SwapSettingsProps = {
  isMetaAggregator?: boolean
}

const SwapSettings = ({ isMetaAggregator }: SwapSettingsProps) => {
  const { breakpoint } = usePageSize()
  const [open, setOpen] = useState<boolean>(false)

  return (
    <>
      <div className="flex flex-row gap-1">
        {!isMetaAggregator && <UpdateTradeDataButton />}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="mt-0! p-0 h-[32px] w-[32px] min-w-0 xl:h-[40px] xl:w-[40px]"
        >
          <Image
            src="/icons/settings.svg"
            alt="Settings"
            width={breakpoint === Breakpoints.XL ? 20 : 16}
            height={breakpoint === Breakpoints.XL ? 20 : 16}
          />
        </Button>
      </div>

      <SwapSettingsDialog
        open={open}
        setOpen={setOpen}
        isMetaAggregator={!!isMetaAggregator}
      />
    </>
  )
}

export default SwapSettings
