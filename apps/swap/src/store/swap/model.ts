import {
  createEvent, createStore, sample
} from 'effector'

import { SwapperTypes, SwapperValue } from '@/types/swapper'
import { swapperValueInitial } from '@/store/swap/initials'
import { Token } from '@/types/shared'

export const $swapperValue = createStore<SwapperValue>(swapperValueInitial)

export const setOpenedInputType = createEvent<SwapperTypes | null>()

export const $openedInputType = createStore<SwapperTypes | null>(null)
  .on(setOpenedInputType, (_, type) => type)

export const swap = createEvent()

export const fromInputChanged = createEvent<number>()

type TokenChange = {
  token: Token,
  inputType: SwapperTypes | null;
}

export const tokenChanged = createEvent<TokenChange>()

// Handle onSwapEvent: zeroing the amount on swap
sample({
  clock: swap,
  source: $swapperValue,
  fn: (value) => ({
    from: { ...value.to, amount: 0, amountInDollars: 0 },
    to: { ...value.from, amount: 0, amountInDollars: 0 }
  }),
  target: $swapperValue
})

// Handle top/from input changing
sample({
  clock: fromInputChanged,
  source: $swapperValue,
  fn: (swapperValue, inputChangeValue) => ({
    from: { ...swapperValue.from, amount: Number.isNaN(inputChangeValue) ? 0 : inputChangeValue, amountInDollars: Number.isNaN(inputChangeValue * 0.12) ? 0 : inputChangeValue * 0.12 },
    to: { ...swapperValue.to, amount: Number.isNaN(inputChangeValue) ? 0 : inputChangeValue * 1.25, amountInDollars: Number.isNaN(inputChangeValue * 0.12) ? 0 : inputChangeValue * 12 }
  }),
  target: $swapperValue
})

// Handle token changed in token list modal
sample({
  clock: tokenChanged,
  source: $swapperValue,
  fn: (swapperValue, { token, inputType }) => {
    const zeroingAmounts = { token, amount: 0, amountInDollars: 0 }

    switch (inputType) {
      case SwapperTypes.Transfer:
        return {
          from: { ...swapperValue.from, ...zeroingAmounts },
          to: swapperValue.to
        }
      case SwapperTypes.Receive:
        return {
          from: swapperValue.from,
          to: { ...swapperValue.to, ...zeroingAmounts }
        }
      default:
        return swapperValue
    }
  },
  target: $swapperValue
})
