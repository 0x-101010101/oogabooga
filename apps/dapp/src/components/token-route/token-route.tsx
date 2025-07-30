'use client'

import ObCard from '@/components/ob-card/ob-card'
import ColorSettings from '@/components/token-route/color-settings/color-settings'
import MobileTokenRoute from '@/components/token-route/mobile-route/mobile-token-route'
import { Sankey } from '@/components/token-route/sankey/sankey'

type TokenRouteProps = {
  isLoading: boolean
}

const TokenRoute = ({ isLoading }: TokenRouteProps) => {
  return (
    <>
      <MobileTokenRoute />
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

export default TokenRoute
