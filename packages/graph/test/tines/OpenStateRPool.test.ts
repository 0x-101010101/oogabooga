import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { OpenStateRPool } from '../../src/tines'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('OsBGTRPool Below Max Withdraw', () => {
  let pool: OpenStateRPool

  beforeEach(() => {
    // Approx Block: Bera 3521282
    pool = new OpenStateRPool(
      tokenBase('asset'),
      tokenBase('vault'),
      '0xe5CAB105E2dC57bf0c27670D1aED543Dd526B68b',
      5427944371181578255506336n,
      2785281901027735560426331n,
      0,
      0,
      false,
      54430553198053241624290n,
    )
  })

  it('should calcOutByIn asset->vault', () => {
    const value = pool.calcOutByIn(100000000000000, true)
    expect(value.out).toBe(Number(99999999999999n))
  })

  it('should calcOutByIn vault->asset', () => {
    const value = pool.calcOutByIn(100000000000000, false)
    expect(value.out).toBe(Number(100000000000000))
  })

  it('should calcOutByInReal asset->vault', () => {
    const value = pool.calcOutByInReal(100000000000000, true)
    expect(value).toBe(Number(99999999999999n))
  })

  it('should calcOutByInReal vault->asset', () => {
    const value = pool.calcOutByInReal(100000000000000, false)
    expect(value).toBe(Number(100000000000000))
  })

  it('should calcInByOut asset->vault', () => {
    const value = pool.calcInByOut(100000000000000, true)
    expect(value.inp).toBe(Number(99999999999999))
  })

  it('should calcInByOut vault->asset', () => {
    const value = pool.calcInByOut(100000000000000, false)
    expect(value.inp).toBe(Number(100000000000000))
  })

  it('should calcCurrentPriceWithoutFee asset->vault', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1)
  })

  it('should calcCurrentPriceWithoutFee vault->asset', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1)
  })
})

describe('OsBGTRPool Exceed Max Withdraw', () => {
  let pool: OpenStateRPool

  beforeEach(() => {
    pool = new OpenStateRPool(
      tokenBase('asset'),
      tokenBase('vault'),
      '0xe5CAB105E2dC57bf0c27670D1aED543Dd526B68b',
      5318625813193528313396328n,
      2733118586015163359633559n,
      0,
      0,
      false,
      8066525278102n,
    )
  })

  it('should calcOutByIn asset->vault', () => {
    const value = pool.calcOutByIn(100000000000000, true)
    expect(value.out).toBe(Number(99999999999999n))
  })

  it('should calcOutByIn vault->asset', () => {
    // biome-ignore lint/correctness/noPrecisionLoss: <explanation>
    expect(() => pool.calcOutByIn(897126622357636736, false)).toThrowError(
      'OpenState: amount exceeds max limit',
    )
  })
})
