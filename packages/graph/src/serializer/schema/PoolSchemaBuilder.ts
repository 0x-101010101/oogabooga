import type {
  InferConfigFromSchema,
  SchemaDef,
  ValidatedSchemaDef,
} from './schema.types'

export type { InferConfigFromSchema } from './schema.types'

export function createPoolSchema<
  const T extends SchemaDef & ValidatedSchemaDef<T>,
>(schema: T): T {
  return schema
}

export type SchemaConfig<T extends SchemaDef> = InferConfigFromSchema<T>

export const erc4626BaseSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
  supportedDirection: { type: 'uint8' },
} as const)

export function createERC4626PoolSchema<
  const T extends SchemaDef & ValidatedSchemaDef<T> = Record<string, never>,
>(additionalFields?: T): typeof erc4626BaseSchema & T {
  if (!additionalFields || Object.keys(additionalFields).length === 0) {
    return erc4626BaseSchema as typeof erc4626BaseSchema & T
  }
  return {
    ...erc4626BaseSchema,
    ...additionalFields,
  } as typeof erc4626BaseSchema & T
}
