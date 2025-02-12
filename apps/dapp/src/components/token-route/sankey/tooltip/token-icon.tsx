import { logger } from '@/lib/pino'
import { convertBlobToDataURL } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'

type TokenIconProps = {
  url: string | undefined
  width: number
  height: number
  x: number
  y: number
}

const fetchImageData = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url, {
      mode: 'no-cors',
    })
    const blob = await response.blob()

    return convertBlobToDataURL(blob)
  } catch (error) {
    logger.error('Error fetching image:', error)
    const defaultPic = await fetch('/icons/default-token-pic.svg')
    const blob = await defaultPic.blob()
    return convertBlobToDataURL(blob)
  }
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
