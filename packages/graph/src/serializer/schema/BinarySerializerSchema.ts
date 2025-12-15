import type { Address, Hex } from 'viem'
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
  // uint24_univ2: stores decimal values as integers (multiplies by 10_000_000 on write, divides on read)
  uint24_univ2: {
    write: (stream: BinWriteStream, value: number) => {
      stream.uint24(Math.floor(value * 10_000_000))
    },
    read: (stream: BinReadStream) => {
      return stream.uint24() / 10_000_000
    },
  },
} as const

export const CUSTOM_BINARY_DATA_TYPE_REGISTRY = {
  token: {
    write: (ctx, value) => {
      ctx.stream.token(ctx.tokenIndex, value as RToken)
    },
    read: (ctx) => {
      return ctx.stream.token(ctx.tokensArray)
    },
  } as ContextSerializerMethods<RToken>,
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
