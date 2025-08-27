import type { RToken } from '../RPool'
import type { IAdjustor } from './types'

// Decimal adjustor - adjusts nominal representation to match 18 decimals
export class DecimalAdjustor implements IAdjustor {
  toNominal(token: RToken, real: bigint, roundUp: boolean): bigint {
    if (token.decimals === 18) {
      return real
    }

    // less than 18 decimals shifts up
    if (token.decimals < 18) {
      const diff = 18n - BigInt(token.decimals)
      return real * 10n ** diff
    }

    // more than 18 decimals shifts down
    const diff = BigInt(token.decimals) - 18n
    const divisor = 10n ** diff
    const nominal = real / divisor
    const remainder = real % divisor

    if (roundUp && remainder > 0n) {
      return nominal + 1n
    }
    return nominal
  }

  toReal(token: RToken, nominal: bigint, roundUp: boolean): bigint {
    if (token.decimals === 18) {
      return nominal
    }

    // more than 18 decimals shifts up
    if (token.decimals > 18) {
      const diff = BigInt(token.decimals) - 18n
      return nominal * 10n ** diff
    }

    // less than 18 decimals shifts down
    const diff = 18n - BigInt(token.decimals)
    const divisor = 10n ** diff
    const real = nominal / divisor
    const remainder = nominal % divisor

    if (roundUp && remainder > 0n) {
      return real + 1n
    }
    return real
  }
}
