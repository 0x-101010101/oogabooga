import type { Address, Hex } from 'viem'
import { bytesToHex, hexToBytes } from 'viem'
import { SplitByteStream } from '../../router/ByteStreamSplitter'
import type { MarketState } from '../../tines/pendle/types'
import type { RToken } from '../../tines/types'
import type { BinReadStream, BinWriteStream } from '../BinarySerialization'
import type { ContextSerializerMethods } from '../types'

export const PRIMITIVE_BINARY_DATA_TYPE_REGISTRY = {
  uint8: {
    write: (stream: BinWriteStream, value: number) => stream.uint8(value),
    read: (stream: BinReadStream) => stream.uint8(),
  },
  uint16: {
    write: (stream: BinWriteStream, value: number) => stream.uint16(value),
    read: (stream: BinReadStream) => stream.uint16(),
  },
  uint24: {
    write: (stream: BinWriteStream, value: number) => stream.uint24(value),
    read: (stream: BinReadStream) => stream.uint24(),
  },
  uint32: {
    write: (stream: BinWriteStream, value: number) => stream.uint32(value),
    read: (stream: BinReadStream) => stream.uint32(),
  },
  uint64: {
    write: (stream: BinWriteStream, value: number) => stream.uint64(value),
    read: (stream: BinReadStream) => stream.uint64(),
  },
  int24: {
    write: (stream: BinWriteStream, value: number) => stream.int24(value),
    read: (stream: BinReadStream) => stream.int24(),
  },
  bigUInt: {
    write: (stream: BinWriteStream, value: bigint) => stream.bigUInt(value),
    read: (stream: BinReadStream) => stream.bigUInt(),
  },
  bigInt: {
    write: (stream: BinWriteStream, value: bigint) => stream.bigInt(value),
    read: (stream: BinReadStream) => stream.bigInt(),
  },
  float64: {
    write: (stream: BinWriteStream, value: number) => stream.float64(value),
    read: (stream: BinReadStream) => stream.float64(),
  },
  address: {
    write: (stream: BinWriteStream, value: Address) => stream.address(value),
    read: (stream: BinReadStream) => stream.address(),
  },
  bytes32: {
    write: (stream: BinWriteStream, value: Hex) => stream.bytes32(value),
    read: (stream: BinReadStream) => stream.bytes32(),
  },
  str16: {
    write: (stream: BinWriteStream, value: string) => stream.str16(value),
    read: (stream: BinReadStream) => stream.str16(),
  },
  tokenIndex: {
    write: (stream: BinWriteStream, value: number) => stream.tokenIndex(value),
    read: (stream: BinReadStream) => stream.tokenIndex(),
  },
  // Variant types with built-in transforms
  // uint24_fee_bps: stores decimal values as integers (multiplies by 10_000_000 on write, divides on read)
  uint24_fee_bps: {
    write: (stream: BinWriteStream, value: number) => {
      stream.uint24(Math.floor(value * 10_000_000))
    },
    read: (stream: BinReadStream) => {
      return stream.uint24() / 10_000_000
    },
  },
  uint24_fee_bps_small: {
    write: (stream: BinWriteStream, value: number) => {
      stream.uint16(Math.floor(value * 10_000))
    },
    read: (stream: BinReadStream) => {
      return stream.uint16() / 10_000
    },
  },
} as const

export const CUSTOM_BINARY_DATA_TYPE_REGISTRY = {
  token: {
    write: (ctx, value, _field, _writeField) => {
      ctx.stream.token(ctx.tokenIndex, value as RToken)
    },
    read: (ctx, _field, _readField) => {
      return ctx.stream.token(ctx.tokensArray)
    },
  } as ContextSerializerMethods<RToken>,
  hexChunked: {
    write: (ctx, value, _field, _writeField) => {
      const hexValue = value as Hex
      const [chunks, originalLength] = SplitByteStream.splitBytes(hexValue)
      ctx.stream.uint24(chunks.length)
      ctx.stream.uint24(originalLength)
      for (const chunk of chunks) {
        ctx.stream.bytes32(bytesToHex(chunk))
      }
    },
    read: (ctx, _field, _readField) => {
      const chunksLength = ctx.stream.uint24()
      const originalLength = ctx.stream.uint24()
      const chunks: Uint8Array[] = []
      for (let i = 0; i < chunksLength; i++) {
        const hexChunk = ctx.stream.bytes32()
        chunks.push(hexToBytes(hexChunk))
      }
      return SplitByteStream.joinBytesHex(chunks, originalLength)
    },
  } as ContextSerializerMethods<Hex>,
  pendleMarketState: {
    write: (ctx, value, _field, _writeField) => {
      const marketState = value as MarketState
      ctx.stream.bigUInt(marketState.totalPt)
      ctx.stream.bigUInt(marketState.totalSy)
      ctx.stream.bigInt(marketState.scalarRoot)
      ctx.stream.uint32(Number(marketState.expiry))
      ctx.stream.bigUInt(marketState.lnFeeRateRoot)
      ctx.stream.uint8(marketState.reserveFeePercent)
      ctx.stream.bigUInt(marketState.lastLnImpliedRate)
    },
    read: (ctx, _field, _readField) => {
      const marketState: MarketState = {
        totalPt: ctx.stream.bigUInt(),
        totalSy: ctx.stream.bigUInt(),
        scalarRoot: ctx.stream.bigInt(),
        expiry: BigInt(ctx.stream.uint32()),
        lnFeeRateRoot: ctx.stream.bigUInt(),
        reserveFeePercent: ctx.stream.uint8(),
        lastLnImpliedRate: ctx.stream.bigUInt(),
      }
      return marketState
    },
  } as ContextSerializerMethods<MarketState>,
  array: {
    write: (ctx, value, field, writeField) => {
      if (!Array.isArray(value)) {
        throw new Error(`Expected array, got ${typeof value}`)
      }
      if (field.type !== 'array' || !('elementType' in field)) {
        throw new Error('Invalid array field definition')
      }
      ctx.stream.uint24(value.length)
      for (const element of value) {
        writeField(ctx, {
          ...field.elementType,
          value: element,
        })
      }
    },
    read: (ctx, field, readField) => {
      if (field.type !== 'array' || !('elementType' in field)) {
        throw new Error('Invalid array field definition')
      }
      const length = ctx.stream.uint24()
      const result: unknown[] = []
      for (let i = 0; i < length; i++) {
        const element = readField(ctx, field.elementType)
        result.push(element)
      }
      return result
    },
  } as ContextSerializerMethods<unknown[]>,
  object: {
    write: (ctx, value, field, writeField) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error(`Expected object, got ${typeof value}`)
      }
      if (field.type !== 'object' || !('schema' in field)) {
        throw new Error('Invalid object field definition')
      }
      for (const key in field.schema) {
        const fieldDef = field.schema[key]
        const fieldValue = (value as Record<string, unknown>)[key]
        writeField(ctx, {
          ...fieldDef,
          value: fieldValue,
        })
      }
    },
    read: (ctx, field, readField) => {
      if (field.type !== 'object' || !('schema' in field)) {
        throw new Error('Invalid object field definition')
      }
      const result: Record<string, unknown> = {}
      for (const key in field.schema) {
        const fieldDef = field.schema[key]
        result[key] = readField(ctx, fieldDef)
      }
      return result
    },
  } as ContextSerializerMethods<Record<string, unknown>>,
} as const

export type PrimitiveRegistryTypeName =
  keyof typeof PRIMITIVE_BINARY_DATA_TYPE_REGISTRY

export type CustomRegistryTypeName =
  keyof typeof CUSTOM_BINARY_DATA_TYPE_REGISTRY

export type AllRegistryTypeName =
  | PrimitiveRegistryTypeName
  | CustomRegistryTypeName

export type PrimitiveTypeMap = {
  [K in PrimitiveRegistryTypeName]: ReturnType<
    (typeof PRIMITIVE_BINARY_DATA_TYPE_REGISTRY)[K]['read']
  >
}

export type CustomTypeMap = {
  [K in CustomRegistryTypeName]: ReturnType<
    (typeof CUSTOM_BINARY_DATA_TYPE_REGISTRY)[K]['read']
  >
}

export type BinaryTypeToTSType = PrimitiveTypeMap & CustomTypeMap
