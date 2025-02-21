import {
  getSankeyHeight,
  getSankeyWidth,
} from '@/components/token-route/sankey/sankey-helpers'
import Image from 'next/image'

type SankeyBeraLoaderProps = {
  breakpoint: string
}

const SankeyBeraLoader = ({ breakpoint }: SankeyBeraLoaderProps) => {
  return (
    <div
      className="flex flex-col justify-center items-center w-full h-full"
      style={{
        minWidth: `${getSankeyWidth(breakpoint)}px`,
        minHeight: `${getSankeyHeight(breakpoint)}px`,
      }}
    >
      <Image
        src="/animations/bera-loading.gif"
        alt="Calculating bera"
        width={500}
        height={250}
        style={{
          minWidth: `${getSankeyWidth(breakpoint)}px`,
        }}
      />
    </div>
  )
}

export default SankeyBeraLoader
