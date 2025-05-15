import { Value } from '@sinclair/typebox/value'
import { ValidationError, t } from 'elysia'
import { getAddress, isHex, maxUint256 } from 'viem'
import {
  numberToStringLiteral,
  numberToStringLiterals,
  stringLiteralToNumber,
} from '../types'

type TemplateLiteralOptions = Parameters<typeof t.TemplateLiteral>[1]

export const tAddress = (options?: TemplateLiteralOptions) => {
  const schema = t.TemplateLiteral('0x${string}', {
    description: 'EVM Address',
    title: 'EVM Address',
    example: '0x6969696969696969696969696969696969696969',
    ...options,
  })
  return t
    .Transform(schema)
    .Decode((v) => {
      if (v === undefined) {
        return v
      }
      try {
        return getAddress(v)
      } catch {
        throw new ValidationError('property', schema, v)
      }
    })
    .Encode((v) => v)
}

export const tHex = (options?: TemplateLiteralOptions) => {
  const schema = t.TemplateLiteral('0x${string}', {
    description: 'Hex',
    title: 'Hex',
    example:
      '0x095ea7b300000000000000000000000089fe079d1daea2db9cde973e5adaa8e2228938ea0000000000000000000000000000000000000000000000000000000000000001',
    ...options,
  })
  return t
    .Transform(schema)
    .Decode((v) => {
      if (v === undefined) {
        return v
      }
      if (!isHex(v)) throw new ValidationError('property', schema, v)
      return v
    })
    .Encode((v) => v)
}

type NumericOptions = Parameters<typeof t.Number>[0]
export const tBigIntInput = (property?: NumericOptions) => {
  return t
    .Transform(
      t.Union(
        [
          t.String({
            format: 'numeric',
          }),
          t.Number(property),
        ],
        property,
      ),
    )
    .Decode((v) => {
      if (v === undefined) {
        return v
      }
      const schema = t.Number(property)

      if (!Value.Check(schema, +v)) {
        throw new ValidationError('property', schema, v)
      }

      const bigValue = BigInt(v)

      // Safe to assume it will never be greater than maxUint256
      if (bigValue > maxUint256) {
        throw new Error('Value provided is greater than maxUint256')
      }

      return bigValue
    })
    .Encode(String)
}

export const tEnumNumberLiteral = <T extends readonly [number, ...number[]]>(
  numbers: T,
  defaultNumber?: number,
  property?: NumericOptions,
) => {
  const schema = t.UnionEnum(numberToStringLiterals(numbers), {
    ...property,
    default: defaultNumber,
  })

  return t
    .Transform(schema)
    .Decode((v) => stringLiteralToNumber(v))
    .Encode((v) => numberToStringLiteral(v) as any)
}
