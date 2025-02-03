import BigNumber from 'bignumber.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { vi } from 'vitest'
import { GWEI_PRECISION } from '../config/constants'
import { GasEstimatorProvider } from '../provider'
import type { GasPrice } from '../types/legacyTypes'
import type { GasProviderOptions } from '../types/provider'

let oracle: GasEstimatorProvider
const options: GasProviderOptions = {
  chainId: 80084,
  percentile: 5,
  blocksCount: 10,
  defaultRpc: 'https://bera-testnet.nodeinfra.com',
  blockTime: 10,
  shouldCache: false,
  timeout: 10000000,
}
const INJECTED_CHAIN_ID = 80084
const INJECTED_RPC_URL = 'https://bera-testnet.nodeinfra.com'

beforeAll(async () => {
  oracle = new GasEstimatorProvider(options)
  const gasPrice = await oracle.legacy.gasPrices()
  console.log('legacy gasPrice - ', { gasPrice })
})

// beforeEach(() => {
//   // Reinitialize oracle before each test to ensure clean state
//   oracle = new GasEstimatorProvider()
// })

describe('GasEstimatorProvider Tests', async () => {
  describe('Fetching data', async () => {
    describe('should work with unexpected chainId', async () => {
      it('legacy', async () => {
        const newOracle = new GasEstimatorProvider(options)

        const gas = (await newOracle.gasPrices({
          isLegacy: true,
        })) as unknown as GasPrice

        if ('instant' in gas) {
          expect(gas.instant).toBeTypeOf('number')
          expect(gas.fast).toBeTypeOf('number')
          expect(gas.standard).toBeTypeOf('number')
          expect(gas.low).toBeTypeOf('number')
        }

        expect(newOracle.legacy.configuration.defaultRpc).toBe(INJECTED_RPC_URL)
        expect(newOracle.legacy.configuration.chainId).toBe(INJECTED_CHAIN_ID)
      })

      it('without selected strategy', async () => {
        const newOracle = new GasEstimatorProvider(options)
        const gasPrice = await newOracle.gasPrices({})

        if ('baseFee' in gasPrice && gasPrice.baseFee) {
          expect(gasPrice.baseFee).toBeTypeOf('number')
          expect(gasPrice.maxFeePerGas).toBeGreaterThanOrEqual(gasPrice.baseFee)

          const estimatedMaxFee = new BigNumber(gasPrice.baseFee)
            .plus(gasPrice.maxPriorityFeePerGas)
            .decimalPlaces(GWEI_PRECISION)
            .toNumber()

          expect(gasPrice.maxFeePerGas).toBe(estimatedMaxFee)
        }

        if ('maxFeePerGas' in gasPrice) {
          expect(gasPrice.maxFeePerGas).toBeTypeOf('number')
          expect(gasPrice.maxPriorityFeePerGas).toBeTypeOf('number')
        }

        if ('instant' in gasPrice) {
          expect(gasPrice.instant).toBeTypeOf('number')
          expect(gasPrice.fast).toBeTypeOf('number')
          expect(gasPrice.standard).toBeTypeOf('number')
          expect(gasPrice.low).toBeTypeOf('number')
        }

        expect(newOracle.legacy.configuration.defaultRpc).toBe(INJECTED_RPC_URL)
        expect(newOracle.legacy.configuration.chainId).toBe(INJECTED_CHAIN_ID)
      })
    })
  })
})

afterAll(() => {
  vi.restoreAllMocks()
})
