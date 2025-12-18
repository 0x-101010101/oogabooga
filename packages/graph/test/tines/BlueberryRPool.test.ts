import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { BlueberryRPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('BlueberryRPool', () => {
  let pool: BlueberryRPool

  it('should calcOutByIn USDeOFT->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDeOFT',
        '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
        18,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9888821404652249,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(9888821404652250000)
  })

  it('should calcOutByIn USDHL->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDHL',
        '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcOutByIn(10e6, true)
    expect(value.out).toBe(9882908429858253000)
  })
  it('should calcOutByIn USDT0->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcOutByIn(10e6, true)
    expect(value.out).toBe(9882908429858253000)
  })
  it('should calcOutByIn bbHLP->USDT0', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      token1: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      rate: 1.0118470000000002,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcOutByIn(10e18, true)
    expect(value.out).toBe(Number('10118470.000000002'))
  })

  it('should throw error calcOutByIn bbHLP->USDT0 amount > maxRedeemable', () => {
    const maxRedeemable = BigInt('386089228867769850520')
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      token1: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      rate: 1.0118470000000002,
      maxRedeemable: maxRedeemable,
      minDeposit: 10000000000000000000n,
    })
    // Calculate amountIn that will result in out > maxRedeemable
    expect(() => pool.calcOutByIn(Number(maxRedeemable) + 1, true)).toThrow()
  })

  it('should calcInByOut USDeOFT->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDeOFT',
        '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
        18,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9888836396526167,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcInByOut(10e18, true)
    expect(value.inp).toBe(10112413229440102000)
  })

  it('should calcInByOut USDHL->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDHL',
        '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcInByOut(10e18, true)
    expect(value.inp).toBe(Number('10118478.857689291'))
  })
  it('should calcInByOut USDT0->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcInByOut(10e18, true)
    expect(value.inp).toBe(Number('10118478.857689291'))
  })
  it('should calcInByOut bbHLP->USDT0', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      token1: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      rate: 1.0118470000000002,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcInByOut(10e6, true)
    expect(value.inp).toBe(9882917081337395000)
  })

  it('should calcCurrentPriceWithoutFee USDT0->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(988290842985.8253)
  })

  it('should calcCurrentPriceWithoutFee USDeOFT->bbHLP', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDeOFT',
        '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
        18,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9888836396526167,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.9888836396526167)
  })
  it('should calcCurrentPriceWithoutFee bbHLP->USDT0', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      token1: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      rate: 1.0118470000000002,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1.011847e-12)
  })

  it('should serialize and deserialize correctly', () => {
    pool = new BlueberryRPool({
      address: zeroAddress,
      token0: tokenBase(
        'USDT0',
        '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        6,
      ),
      token1: tokenBase(
        'Blueberry HLP',
        '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
        18,
      ),
      rate: 0.9882908429858253,
      maxRedeemable: 386089228867769850520n,
      minDeposit: 10000000000000000000n,
    })
    const result = testPoolSerializationRoundTrip(pool, BlueberryRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
