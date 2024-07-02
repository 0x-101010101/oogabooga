import { CHAIN_ID, EXTRACTOR_URL } from '../config.ts'

export const getIntegrations = async (): Promise<string> => {
  const response = await fetch(`${EXTRACTOR_URL}/integrations/${CHAIN_ID}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  return response.text()
}
