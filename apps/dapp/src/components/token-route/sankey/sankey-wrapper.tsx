import { SankeyChart } from '@/components/token-route/sankey/sankey-chart'
import { useSankeySize } from '@/hooks/sankey/use-sankey-size'

const SankeyWrapper = () => {
  const { width, height } = useSankeySize()

  return (
    <div className="sankey-scrollbar w-full max-w-[320px] lg:max-w-[550px]  xl:max-w-[800px] lg:min-h-[400px] flex flex-col justify-center overflow-x-auto scroll-smooth">
      <SankeyChart width={width} height={height} />
    </div>
  )
}

export default SankeyWrapper
