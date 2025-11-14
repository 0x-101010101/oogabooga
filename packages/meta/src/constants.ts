import type { AggregatorId } from './types'

export const HYPERBLOOM_BASE_URL = 'https://api.hyperbloom.xyz'
export const LIQUID_SWAP_BASE_URL = 'https://api.liqd.ag'
export const KYBERSWAP_BASE_URL = 'https://aggregator-api.kyberswap.com'
export const OPEN_OCEAN_BASE_URL = 'https://open-api.openocean.finance/v4'
export const BEBOP_BASE_URL = 'https://api.bebop.xyz'
export const ENSO_BASE_URL = 'https://api.enso.finance'
export const EISEN_BASE_URL = 'https://hiker.hetz-01.eisenfinance.com'
export const HYPERFLOW_BASE_URL = 'https://ag-api.hyperflow.fun'
export const FIBROUS_BASE_URL = 'https://api.fibrous.finance'
export const NORDSTERN_BASE_URL = 'https://api.nordstern.finance'
export const aggregatorInfo: Record<
  AggregatorId,
  { id: AggregatorId; displayName: string; logoUrl: string }
> = {
  oogaBooga: {
    id: 'oogaBooga',
    displayName: 'OOGA BOOGA',
    logoUrl: 'https://assets-agg.oogabooga.io/oogaBooga.svg',
  },
  bebop: {
    id: 'bebop',
    displayName: 'Bebop',
    logoUrl: 'https://assets-agg.oogabooga.io/bebop.svg',
  },
  hyperBloom: {
    id: 'hyperBloom',
    displayName: 'HyperBloom',
    logoUrl: 'https://assets-agg.oogabooga.io/hyperBloom.png',
  },
  liquidSwap: {
    id: 'liquidSwap',
    displayName: 'LiquidSwap',
    logoUrl: 'https://assets-agg.oogabooga.io/liquidSwap.png',
  },
  kyberSwap: {
    id: 'kyberSwap',
    displayName: 'KyberSwap',
    logoUrl: 'https://assets-agg.oogabooga.io/kyberSwap.png',
  },
  openOcean: {
    id: 'openOcean',
    displayName: 'OpenOcean',
    logoUrl: 'https://assets-agg.oogabooga.io/openOcean.svg',
  },
  lifi: {
    id: 'lifi',
    displayName: 'Li.Fi',
    logoUrl: 'https://assets-agg.oogabooga.io/lifi.png',
  },
  gluex: {
    id: 'gluex',
    displayName: 'GlueX',
    logoUrl: 'https://assets-agg.oogabooga.io/gluex.png',
  },
  enso: {
    id: 'enso',
    displayName: 'Enso',
    logoUrl: 'https://assets-agg.oogabooga.io/enso.png',
  },
  eisen: {
    id: 'eisen',
    displayName: 'Eisen',
    logoUrl: 'https://assets-agg.oogabooga.io/eisen.png',
  },
  hyperflow: {
    id: 'hyperflow',
    displayName: 'Hyperflow',
    logoUrl: 'https://assets-agg.oogabooga.io/hyperflow.png',
  },
  fibrous: {
    id: 'fibrous',
    displayName: 'Fibrous',
    logoUrl: 'https://assets-agg.oogabooga.io/fibrous.png',
  },
  nordstern: {
    id: 'nordstern',
    displayName: 'Nordstern',
    logoUrl: 'https://assets-agg.oogabooga.io/nordstern.png',
  },
}

export const DEFAULT_TIMEOUT = 4000
// Percentage, maximum 100
export const GAS_MARGIN = 40n
export const GAS_TXN_CAP = 2_000_000n
