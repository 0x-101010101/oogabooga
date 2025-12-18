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

/**
 * Binary type name - union of all registry type names
 */
export type BinaryTypeName =
  | PrimitiveRegistryTypeName
  | CustomRegistryTypeName
  | 'array'
  | 'object'

/**
 * Recursively validates that a FieldDef uses only valid BinaryTypeName values
 * This ensures type safety in nested schemas (arrays and objects)
 */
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

/**
 * Recursively validates that a SchemaDef uses only valid FieldDef values
 * This type is structurally compatible with SchemaDef but ensures type safety
 * The intersection with SchemaDef ensures assignability
 */
export type ValidatedSchemaDef<T extends SchemaDef> = {
  readonly [K in keyof T]: ValidatedFieldDef<T[K]>
} & {
  readonly [K in string]: FieldDef
}

/**
 * Field definition for object-based schema
 * Each field is: { type: BinaryTypeName } or nested types for arrays/objects
 */
export type FieldDef =
  | { readonly type: PrimitiveRegistryTypeName | CustomRegistryTypeName }
  | { readonly type: 'array'; readonly elementType: FieldDef }
  | { readonly type: 'object'; readonly schema: SchemaDef }

/**
 * Schema definition: object where keys are field names and values are FieldDef
 * Example: { address: { type: 'address' }, fee: { type: 'uint24' } }
 */
export type SchemaDef = {
  readonly [K in string]: FieldDef
}

/**
 * Legacy array-based field definition (kept for backward compatibility during migration)
 */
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

/**
 * Infers the TypeScript type from a field definition
 * Uses BinaryTypeToTSType for direct mapping, with recursive support for arrays and objects
 */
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

/**
 * Infers the config object type from an object-based schema
 * Maps each schema key to its inferred TypeScript type
 * Properties are mutable (not readonly) to allow updates
 */
export type InferConfigFromSchema<T extends SchemaDef> = {
  -readonly [K in keyof T]: InferFieldType<T[K]>
}

/**
 * Legacy: Infers config from array-based schema (for backward compatibility)
 */
export type InferObjectFromFields<T extends readonly LegacyFieldDef[]> = {
  [K in T[number] as K['name']]: InferFieldType<{ type: K['type'] }>
}

export type InferConfigFromLegacySchema<T extends readonly LegacyFieldDef[]> =
  InferObjectFromFields<T>
