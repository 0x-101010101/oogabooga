import { logger } from '@/lib/pino'
import { convertBlobToDataURL } from '@/lib/utils'

export const fetchImageData = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url)
    const blob = await response.blob()

    return convertBlobToDataURL(blob)
  } catch (error) {
    logger.error('Error fetching image:', error)
    const defaultPic = await fetch('/icons/default-token-pic.svg')
    const blob = await defaultPic.blob()
    return convertBlobToDataURL(blob)
  }
}
