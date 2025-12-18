import type { Address } from 'viem'
import { describe, expect, it } from 'vitest'
import { BoringVaultRPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('BoringVaultRPool', () => {
  let pool: BoringVaultRPool

  // todo: maybe USDT0 should not dynamically update price
  it('should calcOutByIn USDT0->hwHLP', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1026651,
      depositGasEstimate: 0,
    })
    const value = pool.calcOutByIn(10e6, true)
    expect(value.out).toBe(9740408)
  })

  // todo: maybe USDT0 should not dynamically update price
  it('should calcOutByIn USDeOFT->hwHLP', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDeOFT',
        '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
        18,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1026651000000000000,
      depositGasEstimate: 0,
    })
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(9740408)
  })
  it('should calcOutByIn WHYPE->hwHYPE', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'WHYPE',
        '0x5555555555555555555555555555555555555555',
        18,
      ),
      token1: tokenBase(
        'hwHYPE',
        '0x4DE03cA1F02591B717495cfA19913aD56a2f5858',
        18,
      ),
      quoteRate: 1005456935514585200,
      depositGasEstimate: 0,
    })
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(Number('9945726810151324000'))
  })
  it('should calcOutByIn USDHL->hwHLP', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDHL',
        '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5',
        6,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1027164,
      depositGasEstimate: 0,
    })
    const value = pool.calcOutByIn(10e6, true)
    expect(value.out).toBe(9735543)
  })

  // it('should calcInByOut USDeOFT->bbHLP', () => {
  //   pool = new BlueberryRPool(
  //     zeroAddress, // router
  //     tokenBase('USDeOFT', '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34', 18),
  //     tokenBase(
  //       'Blueberry HLP',
  //       '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
  //       18,
  //     ),
  //     0.9888836396526167,
  //     386089228867769850520n, // maxRedeemable
  //     10000000000000000000n, // minDeposit
  //   )
  //   const value = pool.calcInByOut(10e18, true)
  //   expect(value.inp).toBe(10112413229440102000)
  // })

  // it('should calcInByOut USDHL->bbHLP', () => {
  //   pool = new BlueberryRPool(
  //     zeroAddress, // router
  //     tokenBase('USDHL', '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5', 6),
  //     tokenBase(
  //       'Blueberry HLP',
  //       '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
  //       18,
  //     ),
  //     0.9882908429858253,
  //     386089228867769850520n, // maxRedeemable
  //     10000000000000000000n, // minDeposit
  //   )
  //   const value = pool.calcInByOut(10e18, true)
  //   expect(value.inp).toBe(Number('10118478.857689291'))
  // })
  // it('should calcInByOut USDT0->bbHLP', () => {
  //   pool = new BlueberryRPool(
  //     zeroAddress, // router
  //     tokenBase('USDT0', '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb', 6),
  //     tokenBase(
  //       'Blueberry HLP',
  //       '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
  //       18,
  //     ),
  //     0.9882908429858253,
  //     386089228867769850520n, // maxRedeemable
  //     10000000000000000000n, // minDeposit
  //   )
  //   const value = pool.calcInByOut(10e18, true)
  //   expect(value.inp).toBe(Number('10118478.857689291'))
  // })
  // it('should calcInByOut bbHLP->USDT0', () => {
  //   pool = new BlueberryRPool(
  //     zeroAddress, // router
  //     tokenBase(
  //       'Blueberry HLP',
  //       '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
  //       18,
  //     ),
  //     tokenBase('USDT0', '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb', 6),
  //     1.0118470000000002,
  //     386089228867769850520n, // maxRedeemable
  //     10000000000000000000n, // minDeposit
  //   )
  //   const value = pool.calcInByOut(10e6, true)
  //   expect(value.inp).toBe(9882917081337395000)
  // })

  it('should calcCurrentPriceWithoutFee USDT0->hwHLP', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1026651,
      depositGasEstimate: 0,
    })
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1026651)
  })

  it('should calcCurrentPriceWithoutFee USDeOFT->hwHLP', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDeOFT',
        '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
        18,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1026651000000000000,
      depositGasEstimate: 0,
    })
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1026651000000000000)
  })

  it('should serialize and deserialize correctly', () => {
    pool = new BoringVaultRPool({
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'hwHLP',
        '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
        6,
      ),
      quoteRate: 1026651,
      depositGasEstimate: 0,
    })
    const result = testPoolSerializationRoundTrip(pool, BoringVaultRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
