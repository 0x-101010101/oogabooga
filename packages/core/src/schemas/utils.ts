import { type Hex, isHex } from 'viem'
import { z } from 'zod'

export function parseHex(value: string): Hex {
  if (isHex(value)) {
    return value as Hex
  }
  throw new Error('Failed to parse string')
}

export const zEVMPrivateKey = z
  .string()
  .regex(/^(0x)?[a-fA-F0-9]{64}$/)
  .transform((val) =>
    val.startsWith('0x') ? (val as Hex) : (`0x${val}` as Hex),
  )
  .refine(
    (val) => val.length === 66 && val.startsWith('0x'),
    'Invalid Ethereum private key format',
  )

export const zNumericLiteral = <T extends number>(number: T) =>
  z.coerce.number().pipe(z.literal(number))

export const zHex = z
  .string()
  .regex(/^(0x)?[a-fA-F0-9]+$/)
  .transform((val) =>
    val.startsWith('0x') ? (val as Hex) : (`0x${val}` as Hex),
  )
  .refine((val) => val.startsWith('0x'), 'Invalid Hex string format')
