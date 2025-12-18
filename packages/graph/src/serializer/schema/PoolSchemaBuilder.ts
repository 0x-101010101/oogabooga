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
