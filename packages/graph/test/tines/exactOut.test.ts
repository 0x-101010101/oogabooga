import { type Address, getAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import type { RouterConfig } from '../../src/config/router-config-types.js'
import {
  ConstantProductRPool,
  closeValues,
  findMultiRouteExactIn,
  findMultiRouteExactOut,
  getBigInt,
  type RPool,
  type RToken,
} from '../../src/tines/index.js'
import { defaultRouterConfig } from './utils.js'

const gasPrice = 1 * 200 * 1e-9

const MOCK_ROUTER_CONFIG: RouterConfig = {
  useAllTokenAsBase: true,
  blacklistPools: [
    '0x02e5f501d658dded33af7a6f6c330a4be21f5a82',
    '0x71651368C85916710C4CB6E464a456c4e00273e8',
    '0x4a055aaee9066cd39923d401e27ff942a35f3dec',
  ].map((x) => getAddress(x)),
  gasLimit: undefined,
  gasMargin: 40,
  pricingMode: 'stable',
  poolLiquidityFilter: defaultRouterConfig.poolLiquidityFilter,
}

function getPool(
  tokens: RToken[],
  t0: number,
  t1: number,
  price: number[],
  reserve: number,
  fee = 0.003,
  imbalance = 0,
) {
  return new ConstantProductRPool({
    address: `pool-${t0}-${t1}-${reserve}-${fee}` as Address,
    token0: { ...tokens[t0] },
    token1: { ...tokens[t1] },
    fee,
    reserve0: getBigInt(reserve),
    reserve1: getBigInt(
      Math.round(reserve / (price[t1] / price[t0]) - imbalance),
    ),
    swapGasCostBuy: 0,
    swapGasCostSell: 0,
  })
}

// ====================== Env 1 ==================
const price = [1, 1, 1, 1, 1]
const tokens = price.map((_, i) => ({
  name: `${i + 1}`,
  address: `0xtoken_addres ${i + 1}` as Address,
  symbol: `${i + 1}`,
  decimals: 18,
}))

//const testPool0_1 = getPool(tokens, 0, 1, price, 1_500_0)
// const testPool0_2 = getPool(tokens, 0, 2, price, 1_000_0)
// const testPool1_2 = getPool(tokens, 1, 2, price, 1_000_000_000)
// const testPool1_3 = getPool(tokens, 1, 3, price, 1_000_0)
// const testPool2_3 = getPool(tokens, 2, 3, price, 1_500_0)

// const testPools = [testPool0_1, testPool0_2, testPool1_3, testPool2_3, testPool1_2]

function checkExactOut(
  tokensFrom: RToken,
  tokensTo: RToken,
  amountIn: number,
  poolList: RPool[],
  tokenBase: RToken,
  gasPrice: number,
) {
  const resOut = findMultiRouteExactIn(
    tokensFrom,
    tokensTo,
    amountIn,
    poolList,
    tokenBase,
    defaultRouterConfig,
    gasPrice,
  )

  expect(resOut).toBeDefined()
  expect(resOut?.status).toEqual('Success')

  const resIn = findMultiRouteExactOut(
    tokensFrom,
    tokensTo,
    resOut.amountOut,
    poolList,
    tokenBase,
    MOCK_ROUTER_CONFIG,
    gasPrice,
  )

  expect(resIn).toBeDefined()
  expect(resIn?.status).toEqual('Success')
  expect(resIn?.legs.length).toEqual(1)
  expect(
    closeValues(resIn.amountIn as number, resOut.amountIn as number, 1e-12),
  ).toBeTruthy()
  expect(
    closeValues(resIn.amountOut as number, resOut.amountOut as number, 1e-12),
  ).toBeTruthy()
  expect(
    closeValues(
      resIn.priceImpact as number,
      resOut.priceImpact as number,
      1e-12,
    ),
  ).toBeTruthy()
  expect(
    closeValues(
      resIn.primaryPrice as number,
      resOut.primaryPrice as number,
      1e-12,
    ),
  ).toBeTruthy()
  expect(
    closeValues(resIn.swapPrice as number, resOut.swapPrice as number, 1e-12),
  ).toBeTruthy()
}

describe('ExactOut', () => {
  it('1 CP pool direction=true', () => {
    const pool = getPool(tokens, 0, 1, price, 1_500_0)
    checkExactOut(tokens[0], tokens[1], 10000, [pool], tokens[1], gasPrice)
  })

  it('1 CP pool direction=false', () => {
    const pool = getPool(tokens, 1, 0, price, 1_500_0)
    checkExactOut(tokens[0], tokens[1], 10000, [pool], tokens[1], gasPrice)
  })
})
