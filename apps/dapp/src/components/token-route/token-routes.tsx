'use client'
import ObCard from '@/components/ob-card/ob-card'
import ColorSettings from '@/components/token-route/color-settings/color-settings'
import { Sankey } from '@/components/token-route/sankey/sankey'
import TokenRouteDialog from '@/components/token-route/token-route-dialog'
import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { useState } from 'react'

const TokenRoutes = () => {
  const { breakpoint } = usePageSize()
  const [open, setOpen] = useState<boolean>(false)

  if (breakpoint === 'xs' || breakpoint === 'sm' || breakpoint === 'md') {
    return (
      <div className="sm:px-2 pb-2 flex flex-row w-full">
        <Button
          className="w-full "
          variant="ghost"
          onClick={() => setOpen(!open)}
        >
          Token route
        </Button>

        <TokenRouteDialog open={open} setOpen={setOpen} />
      </div>
    )
  }

  return (
    <ObCard
      header="Order Route"
      content={<Sankey />}
      headerEndAdornment={<ColorSettings />}
      containerClasses="lg:max-w-[800px] lg:min-h-[592px] xl:min-h-[607px] flex flex-col"
      contentClasses="flex flex-col justify-center items-center border-b-0 pt-[20px] flex-grow"
    />
  )
}

export default TokenRoutes
