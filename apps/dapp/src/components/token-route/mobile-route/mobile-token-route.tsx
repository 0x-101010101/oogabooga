import { useState } from 'react'
import TokenRouteDialog from '@/components/token-route/mobile-route/token-route-dialog'
import { Button } from '@/components/ui/button'

const MobileTokenRoute = () => {
  const [open, setOpen] = useState<boolean>(false)

  return (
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
  )
}

export default MobileTokenRoute
