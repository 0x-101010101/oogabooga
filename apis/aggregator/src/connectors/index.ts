import { ChainId } from '@oogabooga/graph/chain'
import {
  type AggregatorSupportedChainId,
  EISEN_API_KEY,
  ENSO_API_KEY,
  GLUEX_API_KEY,
  GLUEX_PID,
  HYPERBLOOM_API_KEY,
  IS_PROD,
  LIFI_API_KEY,
} from '../config'
import type { ChainAggregators } from '../types'
import type { AggregatorConnector } from './base'
import { BebopConnector } from './bebop/connector'
import { EisenConnector } from './eisen/connector'
import { EnsoConnector } from './enso/connector'
import { GlueXConnector } from './gluex/connector'
import { HyperbloomConnector } from './hyperbloom/connector'
import { HyperflowConnector } from './hyperflow/connector'
import { KyberSwapConnector } from './kyberswap/connector'
import { LiFiConnector } from './lifi/connector'
import { LiquidSwapConnector } from './liquid-swap/connector'
import { OBRouterConnector } from './ob-router/connector'
import { OpenOceanConnector } from './openocean/connector'

export * from './base'

export const CONNECTORS: Record<
  AggregatorSupportedChainId,
  Partial<
    Record<ChainAggregators<AggregatorSupportedChainId>, AggregatorConnector>
  >
> = {
  [ChainId.BERACHAIN]: {
    oogaBooga: new OBRouterConnector(ChainId.BERACHAIN),
  },
  [ChainId.HYPER_EVM]: {
    oogaBooga: new OBRouterConnector(ChainId.HYPER_EVM),
    hyperBloom: new HyperbloomConnector(HYPERBLOOM_API_KEY),
    liquidSwap: new LiquidSwapConnector(),
    openOcean: new OpenOceanConnector(ChainId.HYPER_EVM),
    kyberSwap: new KyberSwapConnector(ChainId.HYPER_EVM),
    gluex: new GlueXConnector(GLUEX_API_KEY, GLUEX_PID, ChainId.HYPER_EVM),
    lifi: new LiFiConnector(ChainId.HYPER_EVM, LIFI_API_KEY),
    bebop: new BebopConnector(ChainId.HYPER_EVM),
    enso: IS_PROD
      ? undefined
      : new EnsoConnector(ChainId.HYPER_EVM, ENSO_API_KEY),
    eisen: new EisenConnector(ChainId.HYPER_EVM, EISEN_API_KEY),
    hyperflow: new HyperflowConnector(),
  },
}

export function getConnector(
  chainId: AggregatorSupportedChainId,
  name: ChainAggregators<AggregatorSupportedChainId>,
): AggregatorConnector | undefined {
  return CONNECTORS[chainId]?.[name]
}
