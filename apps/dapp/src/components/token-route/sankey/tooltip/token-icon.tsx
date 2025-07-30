import { useQuery } from '@tanstack/react-query'
import { fetchImageData } from '@/components/token-route/sankey/tooltip/helpers'
import { logger } from '@/lib/pino'

type TokenIconProps = {
  url: string | undefined
  width: number
  height: number
  x: number
  y: number
}

const TokenIcon = ({ url, width, height, y, x }: TokenIconProps) => {
  const { data, error } = useQuery({
    queryKey: [`fetchImage${url}`],
    queryFn: () => fetchImageData(url!),
  })

  const clipPathId = `clip-circle-${x}-${y}`

  if (error) logger.error('Error fetching and converting image:', error)

  return (
    <>
      {data ? (
        <>
          <defs>
            <clipPath id={clipPathId}>
              <circle cx={x + width / 2} cy={y + width / 2} r={width / 2} />
            </clipPath>
          </defs>
          <image
            href={data}
            width={width}
            height={height}
            x={x}
            y={y}
            clipPath={`url(#${clipPathId})`}
            preserveAspectRatio="none"
          />
        </>
      ) : null}
    </>
  )
}

export default TokenIcon
