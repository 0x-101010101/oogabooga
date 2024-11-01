import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, EXTRACTOR_URL } from '../config'

// TODO once extractor is migrated to Elysia, implement using eden client
export const getIntegrations = async (): Promise<string> => {
  const response = await fetch(`${EXTRACTOR_URL}/integrations/${CHAIN_ID}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    logger.error(`Failed to fetch integrations: ${response.statusText}`)
    return ''
  }

  return response.text()
}
