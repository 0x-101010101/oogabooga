import SadBera from '@/components/sad-bera/sad-bera'
import SankeyBeraLoader from '@/components/sankey-bera-loader/sankey-bera-loader'
import { SankeyChart } from '@/components/token-route/sankey/sankey-chart'
import { useSankeySize } from '@/hooks/sankey/use-sankey-size'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useOBStore } from '@/store/store'

export const Sankey = () => {
  const routeData = useOBStore.use.routeData()
  const { address, chainId } = useObConfig()

  const swapForm = useSwapFormContext()
  const { width, height, breakpoint } = useSankeySize()

  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const toTokenStyledAmount = swapForm.watch('toTokenStyledAmount')

  const isRefreshing = useOBStore.use.isRefreshing()

  if (routeData.route.length === 0 || !toTokenStyledAmount)
    return (
      <SadBera
        breakpoint={breakpoint}
        message="We haven't found any routes for this pair. Please try again later."
      />
    )

  if (!chainId && address)
    return (
      <SadBera
        breakpoint={breakpoint}
        message="Whoops! Change your chain to get back on track!"
      />
    )

  if (!fromTokenAmount)
    return (
      <SadBera
        breakpoint={breakpoint}
        message="Oops! No tokens, no travel! Enter a token amount to see the routes."
      />
    )

  if (isRefreshing) return <SankeyBeraLoader breakpoint={breakpoint} />

  return (
    <div className="sankey-scrollbar w-full max-w-[320px] lg:max-w-[550px]  xl:max-w-[800px] lg:min-h-[400px] flex flex-col justify-center overflow-x-auto scroll-smooth">
      <SankeyChart width={width} height={height} />
    </div>
  )
}
