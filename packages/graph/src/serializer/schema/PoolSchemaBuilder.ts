import type {
  BinaryTypeName,
  InferConfigFromSchema,
  SchemaDef,
} from './schema.types'

export type { InferConfigFromSchema } from './schema.types'

export function createPoolSchema<
  const T extends SchemaDef & {
    readonly [K in keyof T]: T[K] extends { type: BinaryTypeName }
      ? T[K]
      : never
  },
>(schema: T): T {
  return schema
}

export type SchemaConfig<T extends SchemaDef> = InferConfigFromSchema<T>
