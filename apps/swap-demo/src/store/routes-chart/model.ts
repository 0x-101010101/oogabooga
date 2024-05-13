import type { UseTradeReturn } from '@sushiswap/react-query'
import { createEvent, createStore } from 'effector'

export const setRoutesChartValue = createEvent<UseTradeReturn>()

const initialRoutesChartValue: UseTradeReturn = {
  swapPrice: undefined,
  priceImpact: undefined,
  amountIn: undefined,
  amountOut: undefined,
  minAmountOut: undefined,
  gasSpent: undefined,
  gasSpentUsd: undefined,
  functionName: 'transferValueAndprocessRoute',
  writeArgs: undefined,
  route: undefined,
  tokenTax: undefined,
}

export const $routesChartValue = createStore<UseTradeReturn>(
  initialRoutesChartValue,
).on(setRoutesChartValue, (_, value) => value)
