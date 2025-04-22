import { getStaticProviderCount } from '@oogabooga/graph'
import { Elysia } from 'elysia'
import { CHAIN_ID } from '../../config'
import extractor from '../../extractor'

export const integrations = new Elysia()
  .decorate({ extractor })
  .get('/integrations', ({ extractor }) => {
    const providers = new Set(
      extractor
        .getCurrentPoolCodes()
        .map((poolCode) => poolCode.liquidityProvider),
    )

    const totalProviders =
      1 + // NativeWrapBridge
      providers.size +
      getStaticProviderCount(CHAIN_ID)

    return totalProviders.toString()
  })
