import { ChainId } from '@oogabooga/graph/chain'
import { getExtractorClient, type IndexerSupportedChainIds } from '../config'

export const getIntegrations = async (
  _chainId?: IndexerSupportedChainIds,
): Promise<string> => {
  const chainId = _chainId ?? ChainId.BERACHAIN
  const extractorClient = getExtractorClient(chainId)

  const { data, error } = await extractorClient.integrations.get({
    query: { chainId },
  })
  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Failed to get Extractor integrations')
  }

  return data
}
