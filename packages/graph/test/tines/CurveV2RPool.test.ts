import type { Address } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { CurveV2RPool } from '../../src/tines/curve/CurveV2RPool'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 999,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('CurveV2RPool', () => {
  let pool: CurveV2RPool

  beforeEach(() => {
    // blockNumber: 8736200
    const A = 400000n
    const gamma = 145000000000000n
    const packedAGamma = (A << 128n) | gamma

    pool = new CurveV2RPool(
      '0x3bfD9b2bC7F536CDC1179371AF9d46Abd1A457be',
      tokenBase('PURR', '0x9b498C3c8A0b8CD8BA1D9851d40D186F1872b44E', 18),
      tokenBase('WHYPE', '0x5555555555555555555555555555555555555555', 18),
      6204403693855636820555203n, // PURR balance at block 8736200
      25586083015244548089517n, // WHYPE balance at block 8736200
      12173966470283912355198803n, // D (invariant) at block 8736200
      233337991507524625344n, // price_scale
      3000000n, // mid_fee (0.03%)
      70000000n, // out_fee (0.7%)
      230000000000000n, // fee_gamma
      packedAGamma, // initial_A_gamma (packed)
      packedAGamma, // future_A_gamma (packed)
      0n, // initial_A_gamma_time
      0n, // future_A_gamma_time
      158_531, // swapGasCostBuy
      158_531, // swapGasCostSell
    )
  })

  it('should calcOutByIn PURR -> HYPE', () => {
    const value = pool.calcOutByIn(1e18, true)

    expect(value.out).toBe(4188935923351854)
  })

  it('should calcOutByIn HYPE -> PURR', () => {
    const value = pool.calcOutByIn(1e18, false)

    expect(value.out).toBe(Number(236604930634462164893n))
  })

  it('should calcInByOut PURR -> HYPE', () => {
    const value = pool.calcInByOut(1e18, true)

    expect(value.inp).toBe(Number(238735077288494290152n))
  })

  it('should calcInByOut HYPE -> PURR', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(Number(4226315285790701n))
  })

  it('should calcCurrentPriceWithoutFee PURR -> HYPE', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.004207584207821315)
  })

  it('should calcCurrentPriceWithoutFee HYPE -> PURR', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(237.66606931862202)
  })
})
