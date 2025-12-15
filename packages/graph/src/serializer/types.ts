import type { ChainId } from '../chain/constants'
import type { ChainLiquidityProviders } from '../router/liquidity-providers'
import type { RToken } from '../tines/types'
import type { BinReadStream, BinWriteStream } from './BinarySerialization'
import type { FieldDef } from './schema/schema.types'

export type SerializationContext = {
  stream: BinWriteStream
  tokenIndex: Map<string, number>
  liquidityProvider: ChainLiquidityProviders<ChainId>
}

export type DeserializationContext = {
  stream: BinReadStream
  tokensArray: RToken[]
  liquidityProvider: ChainLiquidityProviders<ChainId>
}

export interface SerializationCtx {
  stream: BinWriteStream
  tokenIndex: Map<string, number>
  liquidityProvider: ChainLiquidityProviders<ChainId>
}

export interface DeserializationCtx {
  stream: BinReadStream
  tokensArray: RToken[]
  liquidityProvider: ChainLiquidityProviders<ChainId>
}

export type ContextWriteMethod = (
  ctx: SerializationCtx,
  value: unknown,
  field: FieldDef,
  writeField: (
    ctx: SerializationCtx,
    field: FieldDef & { value: unknown },
  ) => void,
) => void

export type ContextReadMethod<T> = (
  ctx: DeserializationCtx,
  field: FieldDef,
  readField: (ctx: DeserializationCtx, field: FieldDef) => unknown,
) => T

export interface ContextSerializerMethods<T> {
  write: ContextWriteMethod
  read: ContextReadMethod<T>
}
