import { z } from '@oogabooga/core/zod'
import type { PandaPoolCode } from '@oogabooga/graph'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

const poolSchema = z.object({
  id: zAddress,
  baseToken: z.object({ id: zAddress }),
  pandaToken: z.object({ id: zAddress }),
})

export const responseSchema = z.object({
  data: z.object({
    basePools: z.array(poolSchema),
  }),
})

export type PandaPoolMetaData = {
  id: Address
  baseToken: {
    id: Address
  }
  pandaToken: {
    id: Address
  }
}

export type PandaPoolInfo = {
  pool: Address
  pandaToken: Address
  baseToken: Address
  minTradeSize: bigint
  buyFee: number
  sellFee: number
  liquidity: bigint
  sqrtPa: bigint
  sqrtPb: bigint
  pandaReserve: bigint
  baseReserve: bigint
  totalRaise: bigint
  vestingPeriod: bigint
  graduated: boolean
}

export type FactoryPanda = {
  factory: Address
  subgraphUrl: string
}

export type PandaPoolTracker = {
  poolCode: PandaPoolCode
  graduated: boolean
  hasVesting: boolean
}
