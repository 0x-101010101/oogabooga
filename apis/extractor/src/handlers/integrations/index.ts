import { getStaticProviderCount } from '@oogabooga/graph'
import { Elysia } from 'elysia'
import extractor from '../../extractor'
import { extractorChainIdQuery } from './schema'

export const integrations = new Elysia().decorate({ extractor }).get(
  '/integrations',
  ({ extractor, query }) => {
    const providers = new Set(
      extractor
        .getCurrentPoolCodes()
        .map((poolCode) => poolCode.liquidityProvider),
    )

    const totalProviders =
      1 + // NativeWrapBridge
      providers.size +
      getStaticProviderCount(query.chainId)

    return totalProviders.toString()
  },
  { query: extractorChainIdQuery },
)
