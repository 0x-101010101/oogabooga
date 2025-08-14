import type { AddressMap } from '@oogabooga/core'
import type {
  ChainLiquidityProviders,
  ValantisPoolCode,
} from '@oogabooga/graph'
import type { ValantisV2ChainId } from '@oogabooga/graph/config'
import type {
  ValantisKHypeState,
  ValantisSTHypeState,
} from '@oogabooga/graph/tines'
import type { EventType } from 'src/Bex'
import type { TokenManager } from 'src/TokenManager'
import type { Address, Log, PublicClient } from 'viem'

export interface FactoryValantisBase {
  liquidityProvider: ChainLiquidityProviders<ValantisV2ChainId>
  sovereignPool: Address
  feeModule: Address
  withdrawalModule: Address
}

export interface FactoryValantisKHype extends FactoryValantisBase {
  liquidityProvider: 'ValantisKhype'
  stakingAccountant: Address
  validatorManager: Address
  vaultAsset: Address
}

export interface FactoryValantisSTHype extends FactoryValantisBase {
  liquidityProvider: 'ValantisSThype'
}

export type FactoryValantis = FactoryValantisSTHype | FactoryValantisKHype

export interface IValantisPoolTracker<
  T extends ValantisKHypeState | ValantisSTHypeState,
> {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly pools: AddressMap<T>
  start(): Promise<void>
  processLog(log: Log): EventType
  getPoolsState(): T[]
  getCurrentPoolCodes(): ValantisPoolCode[]
}
