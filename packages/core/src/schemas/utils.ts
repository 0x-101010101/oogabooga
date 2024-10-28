import { type Hex, isHex } from 'viem'

export function parseHex(value: string): Hex {
  if (isHex(value)) {
    return value as Hex
  }
  throw new Error('Failed to parse string')
}
