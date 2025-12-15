import {
  type BinaryTypeToTSType,
  CUSTOM_BINARY_DATA_TYPE_REGISTRY,
  type CustomRegistryTypeName,
  PRIMITIVE_BINARY_DATA_TYPE_REGISTRY,
  type PrimitiveRegistryTypeName,
} from './schema/BinarySerializerSchema'
import type {
  BinaryTypeName,
  InferConfigFromSchema,
  SchemaDef,
} from './schema/schema.types'
import type { DeserializationContext, SerializationContext } from './types'

export function isPrimitiveBinaryDataType(
  typeName: string,
): typeName is PrimitiveRegistryTypeName {
  return typeName in PRIMITIVE_BINARY_DATA_TYPE_REGISTRY
}

export function isCustomBinaryDataType(
  typeName: string,
): typeName is CustomRegistryTypeName {
  return typeName in CUSTOM_BINARY_DATA_TYPE_REGISTRY
}

export function pairFieldsWithValues<T extends SchemaDef>(
  schema: T,
  values: InferConfigFromSchema<T>,
): Array<{
  name: keyof T
  type: BinaryTypeName
  value: BinaryTypeToTSType[T[keyof T]['type']]
}> {
  return Object.entries(schema).map(([name, fieldDef]) => ({
    name: name as keyof T & string,
    type: fieldDef.type,
    value: values[name as keyof T & string],
  }))
}

export function writeField<T extends BinaryTypeName>(
  ctx: SerializationContext,
  field: { type: T; value: BinaryTypeToTSType[T] },
): void {
  const typeStr = field.type as string
  if (isPrimitiveBinaryDataType(typeStr)) {
    const type = typeStr satisfies PrimitiveRegistryTypeName
    const methods = PRIMITIVE_BINARY_DATA_TYPE_REGISTRY[type]
    methods.write(ctx.stream, field.value as never)
    return
  }

  if (isCustomBinaryDataType(typeStr)) {
    const methods =
      CUSTOM_BINARY_DATA_TYPE_REGISTRY[typeStr as CustomRegistryTypeName]
    methods.write(ctx, field.value, { type: field.type }, (c, f) =>
      writeField(c, {
        type: f.type as BinaryTypeName,
        value: f.value as BinaryTypeToTSType[BinaryTypeName],
      }),
    )
    return
  }

  throw new Error(`Unknown field type: ${JSON.stringify(field)}`)
}

export function readField<T extends BinaryTypeName>(
  ctx: DeserializationContext,
  field: { type: T },
): BinaryTypeToTSType[T] {
  const typeStr = field.type as string
  if (isPrimitiveBinaryDataType(typeStr)) {
    const methods =
      PRIMITIVE_BINARY_DATA_TYPE_REGISTRY[typeStr as PrimitiveRegistryTypeName]
    return methods.read(ctx.stream) as BinaryTypeToTSType[T]
  }

  if (isCustomBinaryDataType(typeStr)) {
    const methods =
      CUSTOM_BINARY_DATA_TYPE_REGISTRY[typeStr as CustomRegistryTypeName]
    return methods.read(ctx, field, readField) as BinaryTypeToTSType[T]
  }

  throw new Error(`Unknown field type: ${JSON.stringify(field)}`)
}

export function serializeFromPoolSchema<T extends SchemaDef>(
  ctx: SerializationContext,
  schema: T,
  config: InferConfigFromSchema<T>,
): void {
  for (const field of pairFieldsWithValues(schema, config)) {
    writeField(ctx, { type: field.type, value: field.value })
  }
}

export function deserializeToPoolSchema<T extends SchemaDef>(
  ctx: DeserializationContext,
  schema: T,
): InferConfigFromSchema<T> {
  const result = {} as {
    [K in keyof T]: InferConfigFromSchema<T>[K]
  }

  for (const key in schema) {
    const fieldDef = schema[key]
    const value = readField(ctx, { type: fieldDef.type })
    result[key] = value as InferConfigFromSchema<T>[typeof key]
  }

  return result
}
