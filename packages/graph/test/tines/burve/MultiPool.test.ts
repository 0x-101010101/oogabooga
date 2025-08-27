import { beforeEach, describe, expect, test } from 'vitest'
import { DecimalAdjustor } from '../../../src/tines/burve/DecimalAdjustor'
import { MultiPool } from '../../../src/tines/burve/MultiPool'
import type { VaultMetadata } from '../../../src/tines/burve/types'
import type { RToken } from '../../../src/tines/RPool'
import { testData } from './types'

describe('MultiPool', () => {
  let multiPool: MultiPool
  let adjustor: DecimalAdjustor
  let tokens: RToken[]
  let vaults: VaultMetadata[]

  beforeEach(() => {
    adjustor = new DecimalAdjustor()

    // Use real data from the first pool in test data
    tokens = testData.pool.closure.multiPool.metadata.tokens

    vaults = testData.pool.closure.multiPool.metadata.vaults

    const es = testData.pool.closure.multiPool.es
    const taxes = testData.pool.closure.multiPool.taxes

    multiPool = new MultiPool({
      metadata: {
        address: testData.pool.address,
        tokens,
        vaults,
      },
      adjustor,
      es,
      taxes,
      closures: [],
    })
  })

  test('should create MultiPool with correct metadata', () => {
    expect(multiPool.metadata.address).toBe(
      '0xa1bed164c12cd9479a1049f97bde5b3d6ec21089',
    )
    expect(multiPool.metadata.tokens).toHaveLength(9)
    expect(multiPool.metadata.vaults).toHaveLength(9)
  })

  test('should get token by index', () => {
    const token = multiPool.getToken(0)
    expect(token.symbol).toBe('USDC.e')
    expect(token.decimals).toBe(6)
  })

  test('should get token index by address', () => {
    const index = multiPool.getIdx('0x549943e04f40284185054145c6E4e9568C1D3241')
    expect(index).toBe(0)

    const index2 = multiPool.getIdx(
      '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
    )
    expect(index2).toBe(1)
  })

  test('should return -1 for unknown token address', () => {
    const index = multiPool.getIdx('0x0000000000000000000000000000000000000000')
    expect(index).toBe(-1)
  })

  test('should get tax between tokens', () => {
    const tax = multiPool.getTax(0, 1)
    expect(tax).toBe(0.0007)

    const tax2 = multiPool.getTax(1, 0)
    expect(tax2).toBe(0.0007)
  })

  test('should get vault index by address', () => {
    const index = multiPool.getVaultIdx(
      '0x444868B6e8079ac2c55eea115250f92C2b2c4D14',
    )
    expect(index).toBe(0)
  })

  test('should get vault index by Dolomite market ID', () => {
    const index = multiPool.getVaultIdxByDolomiteMarketId(2n)
    expect(index).toBe(0)

    const index2 = multiPool.getVaultIdxByDolomiteMarketId(5n)
    expect(index2).toBe(1)
  })

  test('should initialize vault withdrawal counter', () => {
    expect(multiPool.vaultWithdrawalCounter).toHaveLength(9)
    multiPool.vaultWithdrawalCounter.forEach((count) => {
      expect(count).toBe(0)
    })
  })

  test('should apply reserve change', () => {
    multiPool.applyReserveChange(0, 100)
    expect(multiPool.getVaultWithdrawalCounter(0)).toBe(100)

    multiPool.applyReserveChange(0, 50)
    expect(multiPool.getVaultWithdrawalCounter(0)).toBe(150)
  })

  test('should clean temporary data', () => {
    multiPool.applyReserveChange(0, 100)
    multiPool.applyReserveChange(1, 200)

    multiPool.cleanTmpData()

    expect(multiPool.getVaultWithdrawalCounter(0)).toBe(0)
    expect(multiPool.getVaultWithdrawalCounter(1)).toBe(0)
  })

  test('should throw error for invalid index in applyReserveChange', () => {
    expect(() => multiPool.applyReserveChange(100, 10)).toThrow()
  })

  test('should throw error for invalid index in getVaultWithdrawalCounter', () => {
    expect(() => multiPool.getVaultWithdrawalCounter(100)).toThrow()
  })

  test('should handle multiple pools from test data', () => {
    // Test with the single pool from the dataset

    const pool = new MultiPool({
      metadata: {
        address: testData.pool.address,
        tokens: testData.pool.closure.multiPool.metadata.tokens,
        vaults: testData.pool.closure.multiPool.metadata.vaults,
      },
      adjustor,
      es: testData.pool.closure.multiPool.es,
      taxes: testData.pool.closure.multiPool.taxes,
      closures: [],
    })

    expect(pool.metadata.address).toBe(testData.pool.address)
    expect(pool.es).toHaveLength(testData.pool.closure.multiPool.es.length)
  })
})
