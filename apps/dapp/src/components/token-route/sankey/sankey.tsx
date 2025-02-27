import BeraLoader from '@/components/token-route/sankey/bera-loader'
import SadBera from '@/components/token-route/sankey/sad-bera'
import SankeyWrapper from '@/components/token-route/sankey/sankey-wrapper'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useOBStore } from '@/store/store'

type SankeyProps = {
  isLoading: boolean
}

export const Sankey = ({ isLoading }: SankeyProps) => {
  const routeData = useOBStore.use.routeData()
  const { address, chainId } = useObConfig()

  const swapForm = useSwapFormContext()

  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const isRefreshing = useOBStore.use.isRefreshing()

  if (isRefreshing || isLoading) return <BeraLoader />

  if (routeData.route.length === 0)
    return (
      <SadBera message="We haven't found any routes for this pair. Please try again later." />
    )

  if (!chainId && address)
    return <SadBera message="Whoops! Change your chain to get back on track!" />

  if (!fromTokenAmount)
    return (
      <SadBera message="Oops! No tokens, no travel! Enter a token amount to see the routes." />
    )

  return <SankeyWrapper />
}
