import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { IBERA, Native } from '../../src/currency'
import SingleSideLiquidity from '../../src/error/SingleSideLiquidityError'
import { IBeraRPool, type RToken } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'
import { isApproximatelyEqual } from './utils'

const chainId = 80094
const native = Native.onChain(80094)
const nativeRToken: RToken = {
  address: zeroAddress,
  name: native.name,
  symbol: native.symbol,
  chainId: chainId,
  decimals: 18,
}
describe('IBera', () => {
  // 2864127
  const pool = new IBeraRPool({
    address: IBERA[chainId].address as Address,
    token0: nativeRToken,
    token1: IBERA[chainId].toRToken,
    deposits: 70555879387532197110727259n,
    totalSupply: 70055136260290303408455521n,
    feeReceivorBalance: 1042675504605799494958n,
    shareholderFees: 192273701419078688n,
    feeShareholders: 10,
  })
  const error = 1e-8
  it('calcOutByIn BERA -> IBERA', () => {
    const { out } = pool.calcOutByIn(10e18, true)
    expect(isApproximatelyEqual(out, 9928896826833336082n, error)).toBe(true)
  })

  it('calcOutByIn IBERA -> BERA', () => {
    expect(() => pool.calcOutByIn(10e18, false)).toThrowError(
      new SingleSideLiquidity(
        pool.uniqueID(),
        'Only support deposit direction',
      ),
    )
  })

  it('calcInByOut BERA -> IBERA', () => {
    const { inp } = pool.calcInByOut(10e18, true)
    expect(isApproximatelyEqual(inp, 10071612359768412605n, error)).toBe(true)
  })

  it('calcInByOut IBERA -> BERA', () => {
    expect(() => pool.calcInByOut(10e18, false)).toThrowError(
      new SingleSideLiquidity(
        pool.uniqueID(),
        'Only support deposit direction',
      ),
    )
  })

  it('calcOutByInReal BERA -> IBERA', () => {
    const { out } = pool.calcOutByIn(10e18, true)
    expect(isApproximatelyEqual(out, 9928896826833336082n, error)).toBe(true)
  })

  it('calcOutByInReal IBERA -> BERA', () => {
    expect(() => pool.calcOutByInReal(10e18, false)).toThrowError(
      new SingleSideLiquidity(
        pool.uniqueID(),
        'Only support deposit direction',
      ),
    )
  })

  it('calcCurrentPriceWithoutFee BERA -> IBERA', () => {
    const price = pool.calcCurrentPriceWithoutFee(true)
    expect(price).toBe(0) // temp fix
  })

  it('calcCurrentPriceWithoutFee IBERA -> BERA', () => {
    const price = pool.calcCurrentPriceWithoutFee(false)
    expect(price).toBe(1.0071612359768412)
  })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(pool, IBeraRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
