import { t } from '@oogabooga/core/elysia'

export const aggregatorResponseSchema = t.Object({
  id: t.String({
    description: 'The unique identifier of the aggregator',
    example: 'oogaBooga',
  }),
  displayName: t.String({
    description: 'The display name of the aggregator',
    example: 'OOGA BOOGA',
  }),
  logoUrl: t.String({
    description: 'The URL to the aggregator logo',
    example: 'https://assets-agg.oogabooga.io/oogaBooga.svg',
  }),
})

export const aggregatorsListResponseSchema = t.Array(aggregatorResponseSchema, {
  description: 'List of available aggregators',
  example: [
    {
      id: 'oogaBooga',
      displayName: 'OOGA BOOGA',
      logoUrl: 'https://assets-agg.oogabooga.io/oogaBooga.svg',
    },
    {
      id: 'hyperBloom',
      displayName: 'HyperBloom',
      logoUrl: 'https://assets-agg.oogabooga.io/hyperBloom.png',
    },
    {
      id: 'liquidSwap',
      displayName: 'LiquidSwap',
      logoUrl: 'https://assets-agg.oogabooga.io/liquidSwap.png',
    },
    {
      id: 'openOcean',
      displayName: 'OpenOcean',
      logoUrl: 'https://assets-agg.oogabooga.io/openOcean.svg',
    },
    {
      id: 'kyberSwap',
      displayName: 'KyberSwap',
      logoUrl: 'https://assets-agg.oogabooga.io/kyberSwap.png',
    },
    {
      id: 'gluex',
      displayName: 'GlueX',
      logoUrl: 'https://assets-agg.oogabooga.io/gluex.png',
    },
    {
      id: 'lifi',
      displayName: 'Li.Fi',
      logoUrl: 'https://assets-agg.oogabooga.io/lifi.png',
    },
    {
      id: 'bebop',
      displayName: 'Bebop',
      logoUrl: 'https://assets-agg.oogabooga.io/bebop.svg',
    },
    {
      id: 'enso',
      displayName: 'Enso',
      logoUrl: 'https://assets-agg.oogabooga.io/enso.png',
    },
    {
      id: 'eisen',
      displayName: 'Eisen',
      logoUrl: 'https://assets-agg.oogabooga.io/eisen.png',
    },
    {
      id: 'hyperflow',
      displayName: 'Hyperflow',
      logoUrl: 'https://assets-agg.oogabooga.io/hyperflow.png',
    },
  ],
})
