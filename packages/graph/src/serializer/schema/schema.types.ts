import type { Address, Hex } from 'viem'
import type { RToken } from '../../tines/types'
import type { BinReadStream, BinWriteStream } from '../BinarySerialization'
import type {
  BinaryTypeToTSType,
  CustomRegistryTypeName,
  PrimitiveRegistryTypeName,
} from './BinarySerializerSchema'

type WriterMethodNames = {
  // biome-ignore lint/suspicious/noExplicitAny: any is required for extracting method names from BinWriteStream
  [K in keyof BinWriteStream]: BinWriteStream[K] extends (...args: any[]) => any
    ? K
    : never
}[keyof BinWriteStream]

type SerializationMethodNames = Exclude<
  WriterMethodNames,
  | 'getSerializedData'
  | 'ensurePlace'
  | 'reserveUint16'
  | 'setLengthUint16'
  | 'str16UTF8'
  | 'str16UTF16'
>

/* biome-ignore lint/suspicious/noExplicitAny: any is required for extracting return types from method signatures */
type ExtractReadReturnType<T> = T extends (...args: any[]) => infer R
  ? R
  : never

export type InferredPrimitiveTypeMap = {
  [K in SerializationMethodNames]: K extends keyof BinReadStream
    ? ExtractReadReturnType<BinReadStream[K]>
    : never
}

export interface SerializerTypeMap extends InferredPrimitiveTypeMap {
  token: RToken
}

export type PrimitiveSerializerTypeName = keyof SerializerTypeMap
export type SerializerTypeName =
  | PrimitiveSerializerTypeName
  | 'array'
  | 'object'

export type BinaryTypeName =
  | PrimitiveRegistryTypeName
  | CustomRegistryTypeName
  | 'array'
  | 'object'

export type ValidatedFieldDef<T extends FieldDef> = T extends {
  type: 'array'
  elementType: infer ElementType
}
  ? ElementType extends FieldDef
    ? {
        readonly type: 'array'
        readonly elementType: ValidatedFieldDef<ElementType>
      }
    : never
  : T extends { type: 'object'; schema: infer ObjectSchema }
    ? ObjectSchema extends SchemaDef
      ? {
          readonly type: 'object'
          readonly schema: ValidatedSchemaDef<ObjectSchema>
        }
      : never
    : T extends { type: infer Type }
      ? Type extends PrimitiveRegistryTypeName | CustomRegistryTypeName
        ? T
        : never
      : never

export type ValidatedSchemaDef<T extends SchemaDef> = {
  readonly [K in keyof T]: ValidatedFieldDef<T[K]>
} & {
  readonly [K in string]: FieldDef
}

export type FieldDef =
  | { readonly type: PrimitiveRegistryTypeName | CustomRegistryTypeName }
  | { readonly type: 'array'; readonly elementType: FieldDef }
  | { readonly type: 'object'; readonly schema: SchemaDef }

export type SchemaDef = {
  readonly [K in string]: FieldDef
}

export type LegacyFieldDef = {
  readonly name: string
  readonly type: BinaryTypeName
}

export type PrimitiveFieldType =
  | { type: 'uint8' }
  | { type: 'uint16' }
  | { type: 'uint24' }
  | { type: 'uint32' }
  | { type: 'uint64' }
  | { type: 'int24' }
  | { type: 'bigUInt' }
  | { type: 'bigInt' }
  | { type: 'float64' }
  | { type: 'address' }
  | { type: 'str16' }
  | { type: 'bytes32' }
  | { type: 'tokenIndex' }

export type FieldType = PrimitiveFieldType | { type: 'token' }

export type FieldWithValue =
  | { type: 'uint8'; name: string; value: number }
  | { type: 'uint16'; name: string; value: number }
  | { type: 'uint24'; name: string; value: number }
  | { type: 'uint32'; name: string; value: number }
  | { type: 'uint64'; name: string; value: number }
  | { type: 'int24'; name: string; value: number }
  | { type: 'bigUInt'; name: string; value: bigint }
  | { type: 'bigInt'; name: string; value: bigint }
  | { type: 'float64'; name: string; value: number }
  | { type: 'address'; name: string; value: Address }
  | { type: 'tokenIndex'; name: string; value: number }
  | { type: 'str16'; name: string; value: string }
  | { type: 'bytes32'; name: string; value: Hex }
  | { type: 'token'; name: string; value: RToken }

export type InferFieldType<T extends FieldDef> = T extends {
  type: 'array'
  elementType: infer ElementType
}
  ? ElementType extends FieldDef
    ? InferFieldType<ElementType>[]
    : never
  : T extends { type: 'object'; schema: infer ObjectSchema }
    ? ObjectSchema extends SchemaDef
      ? InferConfigFromSchema<ObjectSchema>
      : never
    : T extends { type: infer Type }
      ? Type extends PrimitiveRegistryTypeName | CustomRegistryTypeName
        ? BinaryTypeToTSType[Type]
        : never
      : never

export type InferConfigFromSchema<T extends SchemaDef> = {
  -readonly [K in keyof T]: InferFieldType<T[K]>
}

export type InferObjectFromFields<T extends readonly LegacyFieldDef[]> = {
  [K in T[number] as K['name']]: InferFieldType<{ type: K['type'] }>
}

export type InferConfigFromLegacySchema<T extends readonly LegacyFieldDef[]> =
  InferObjectFromFields<T>
