import { Value } from '@sinclair/typebox/value'
import { ValidationError, t } from 'elysia'

type TemplateLiteralOptions = Parameters<typeof t.TemplateLiteral>[1]
export const tAddress = (options?: TemplateLiteralOptions) =>
  t.TemplateLiteral('0x${string}', {
    description: 'EVM Address',
    title: 'EVM Address',
    examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
    ...options,
  })

export const tHex = (options?: TemplateLiteralOptions) =>
  t.TemplateLiteral('0x${string}', {
    description: 'Hex',
    title: 'Hex',
    examples: [
      '0x095ea7b300000000000000000000000089fe079d1daea2db9cde973e5adaa8e2228938ea0000000000000000000000000000000000000000000000000000000000000001',
    ],
    ...options,
  })

type NumericOptions = Parameters<typeof t.Number>[0]
export const tBigIntInput = (property?: NumericOptions) => {
  return t
    .Transform(
      t.Union(
        [
          t.String({
            format: 'numeric',
            default: 0,
          }),
          t.Number(property),
        ],
        property,
      ),
    )
    .Decode((v) => {
      const schema = t.Number(property)

      if (!Value.Check(schema, +v)) {
        throw new ValidationError('property', schema, v)
      }

      return BigInt(v)
    })
    .Encode(String)
}

type StringOptions = Parameters<typeof t.String>[0]
export const tBigIntAmount = (options?: StringOptions) =>
  t.String({
    examples: ['1000000000000000'],
    ...options,
  })
