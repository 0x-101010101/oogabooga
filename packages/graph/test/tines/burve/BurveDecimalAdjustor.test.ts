import type { Address } from 'viem'
import { describe, expect, test } from 'vitest'
import { DecimalAdjustor } from '../../../src/tines/burve'

const tokenBase = (name: string, address: Address, decimals = 18) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

const tokens = [
  tokenBase('0x6', '0x6', 6),
  tokenBase('0x18', '0x18', 18),
  tokenBase('0x24', '0x24', 24),
]

describe('DecimalAdjustor', () => {
  const adjustor: DecimalAdjustor = new DecimalAdjustor()
  // 6 decimal tests

  test('toNominal < 18', () => {
    const nominal = adjustor.toNominal(tokens[0], 10n ** 6n, false)
    expect(nominal).toBe(10n ** 18n)
  })

  test('toReal < 18', () => {
    const real = adjustor.toReal(tokens[0], 10n ** 18n, true)
    expect(real).toBe(10n ** 6n)
  })

  test('toReal < 18 rounding up', () => {
    const nominal = 10n ** 24n + 1n
    const realUp = adjustor.toReal(tokens[0], nominal, true)
    const realDown = adjustor.toReal(tokens[0], nominal, false)
    expect(realUp).toBe(10n ** 12n + 1n)
    expect(realDown).toBe(10n ** 12n)
  })

  test('toReal < 18 rounding down', () => {
    const nominal = 10n ** 24n - 1n
    const realUp = adjustor.toReal(tokens[0], nominal, true)
    const realDown = adjustor.toReal(tokens[0], nominal, false)
    expect(realUp).toBe(10n ** 12n)
    expect(realDown).toBe(10n ** 12n - 1n)
  })

  // 18 decimal tests

  test('toNominal = 18', () => {
    const nominal = adjustor.toNominal(tokens[1], 10n ** 18n, false)
    expect(nominal).toBe(10n ** 18n)
  })

  test('toReal = 18', () => {
    const real = adjustor.toReal(tokens[1], 10n ** 18n, true)
    expect(real).toBe(10n ** 18n)
  })

  // 24 decimal tests

  test('toNominal = 24', () => {
    const nominal = adjustor.toNominal(tokens[2], 10n ** 12n, false)
    expect(nominal).toBe(10n ** 6n)
  })

  test('toReal = 24', () => {
    const real = adjustor.toReal(tokens[2], 10n ** 6n, true)
    expect(real).toBe(10n ** 12n)
  })

  test('toNominal = 24 rounding up', () => {
    const real = 10n ** 30n + 1n
    const nominalUp = adjustor.toNominal(tokens[2], real, true)
    const nominalDown = adjustor.toNominal(tokens[2], real, false)
    expect(nominalUp).toBe(10n ** 24n + 1n)
    expect(nominalDown).toBe(10n ** 24n)
  })

  test('toNominal = 24 rounding down', () => {
    const real = 10n ** 30n - 1n
    const nominalUp = adjustor.toNominal(tokens[2], real, true)
    const nominalDown = adjustor.toNominal(tokens[2], real, false)
    expect(nominalUp).toBe(10n ** 24n)
    expect(nominalDown).toBe(10n ** 24n - 1n)
  })
})
