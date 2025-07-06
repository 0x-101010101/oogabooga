'use client'
import { useState } from 'react'
import ObCard from '@/components/ob-card/ob-card'
import ColorSettings from '@/components/token-route/color-settings/color-settings'
import { Sankey } from '@/components/token-route/sankey/sankey'
import TokenRouteDialog from '@/components/token-route/token-route-dialog'
import { Button } from '@/components/ui/button'

type TokenRoutesProps = {
  isLoading: boolean
}

const TokenRoutes = ({ isLoading }: TokenRoutesProps) => {
  const [open, setOpen] = useState<boolean>(false)

  return (
    <>
      <div className="sm:px-2 pb-2  flex-row w-full flex lg:hidden">
        <Button
          className="w-full "
          variant="ghost"
          onClick={() => setOpen(!open)}
        >
          Token route
        </Button>

        <TokenRouteDialog open={open} setOpen={setOpen} />
      </div>
      <ObCard
        header="Order Route"
        content={<Sankey isLoading={isLoading} />}
        headerEndAdornment={<ColorSettings />}
        containerClasses="lg:max-w-[800px] lg:min-h-[592px] xl:min-h-[607px] flex flex-col hidden lg:flex"
        contentClasses="flex flex-col justify-center items-center border-b-0 pt-[20px] grow"
      />
    </>
  )
}

export default TokenRoutes
