import {
  type BinaryTypeToTSType,
  CUSTOM_BINARY_DATA_TYPE_REGISTRY,
  type CustomRegistryTypeName,
  PRIMITIVE_BINARY_DATA_TYPE_REGISTRY,
  type PrimitiveRegistryTypeName,
} from './schema/BinarySerializerSchema'
import type {
  BinaryTypeName,
  FieldDef,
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

export function isArrayType(typeName: string): boolean {
  return typeName === 'array'
}

export function isObjectType(typeName: string): boolean {
  return typeName === 'object'
}

export function pairFieldsWithValues<T extends SchemaDef>(
  schema: T,
  values: InferConfigFromSchema<T>,
): Array<{
  name: keyof T
  fieldDef: FieldDef
  value: unknown
}> {
  return Object.entries(schema).map(([name, fieldDef]) => ({
    name: name as keyof T & string,
    fieldDef: fieldDef as FieldDef,
    value: values[name as keyof T & string],
  }))
}

export function writeField<T extends BinaryTypeName>(
  ctx: SerializationContext,
  field:
    | { type: T; value: BinaryTypeToTSType[T] }
    | (FieldDef & { value: unknown }),
): void {
  const typeStr = (field as { type: string }).type as string
  if (isPrimitiveBinaryDataType(typeStr)) {
    const type = typeStr satisfies PrimitiveRegistryTypeName
    const methods = PRIMITIVE_BINARY_DATA_TYPE_REGISTRY[type]
    methods.write(ctx.stream, (field as { value: unknown }).value as never)
    return
  }

  // Check if it's a custom type (including array and object)
  if (typeStr in CUSTOM_BINARY_DATA_TYPE_REGISTRY) {
    const methods =
      CUSTOM_BINARY_DATA_TYPE_REGISTRY[typeStr as CustomRegistryTypeName]
    if (!methods) {
      throw new Error(
        `Custom type handler not found for type: ${typeStr}. Available types: ${Object.keys(CUSTOM_BINARY_DATA_TYPE_REGISTRY).join(', ')}`,
      )
    }
    methods.write(
      ctx,
      (field as { value: unknown }).value,
      field as FieldDef,
      (c, f) =>
        writeField(c, {
          ...f,
          value: (f as FieldDef & { value: unknown }).value,
        }),
    )
    return
  }

  throw new Error(`Unknown field type: ${JSON.stringify(field)}`)
}

export function readField<T extends BinaryTypeName>(
  ctx: DeserializationContext,
  field: { type: T } | FieldDef,
): BinaryTypeToTSType[T] {
  const typeStr = (field as { type: string }).type as string
  if (isPrimitiveBinaryDataType(typeStr)) {
    const methods =
      PRIMITIVE_BINARY_DATA_TYPE_REGISTRY[typeStr as PrimitiveRegistryTypeName]
    return methods.read(ctx.stream) as BinaryTypeToTSType[T]
  }

  // Check if it's a custom type (including array and object)
  if (typeStr in CUSTOM_BINARY_DATA_TYPE_REGISTRY) {
    const methods =
      CUSTOM_BINARY_DATA_TYPE_REGISTRY[typeStr as CustomRegistryTypeName]
    if (!methods) {
      throw new Error(
        `Custom type handler not found for type: ${typeStr}. Available types: ${Object.keys(CUSTOM_BINARY_DATA_TYPE_REGISTRY).join(', ')}`,
      )
    }
    return methods.read(
      ctx,
      field as FieldDef,
      readField,
    ) as BinaryTypeToTSType[T]
  }

  throw new Error(`Unknown field type: ${JSON.stringify(field)}`)
}

export function serializeFromPoolSchema<T extends SchemaDef>(
  ctx: SerializationContext,
  schema: T,
  config: InferConfigFromSchema<T>,
): void {
  for (const field of pairFieldsWithValues(schema, config)) {
    writeField(ctx, { ...field.fieldDef, value: field.value })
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
    const value = readField(ctx, fieldDef)
    result[key] = value as InferConfigFromSchema<T>[typeof key]
  }

  return result
}
