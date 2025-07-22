import { parseUnits, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { WBERA, WETH } from '../../src/currency'
import { WoofiPoolCore } from '../../src/tines'

describe('WooFi Rpool', () => {
  let poolCore: WoofiPoolCore

  beforeEach(() => {
    poolCore = new WoofiPoolCore(zeroAddress, zeroAddress, zeroAddress, [
      {
        token: WBERA[80094].toRToken,
        router: zeroAddress,
        price: 370918954436n,
        spread: 830924699567102n,
        coeff: 866725656n,
        woFeasible: true,
        reserve: 7870258306266729399n,
        feeRate: 25n,
        maxGamma: 3000000000000000n,
        maxNotionalSwap: 3000000000n,
        capBal: 6966253989443722543104n,
      },
      {
        token: WETH[80094].toRToken,
        router: zeroAddress,
        price: 363770508203n,
        spread: 1392506015812944n,
        coeff: 90000000000000n,
        woFeasible: true,
        reserve: 10136497130454434966n,
        feeRate: 25n,
        maxGamma: 3000000000000000n,
        maxNotionalSwap: 50000000000n,
        capBal: 15000000000000000000n,
      },
    ])
  })

  it('should calcOutByIn TOKEN0->TOKEN1 POOL-CORE', () => {
    const value = poolCore.calcOutByIn(Number(parseUnits('0.001', 18)), 1, 0)
    expect(value).toBe(977433316640667)
  })

  it('should calcOutByIn TOKEN0->TOKEN1 POOL-CORE', () => {
    const value = poolCore.calcOutByIn(Number(parseUnits('0.001', 18)), 0, 1)
    expect(value).toBe(1016219612713393)
  })
})
