import {
  createEvent, createStore, sample
} from 'effector'

import { SwapperTypes, SwapperValue } from '@/types/swapper'
import { swapperValueInitial } from '@/store/swap/initials'
import { Token } from '@/types/shared'

export const $swapperValue = createStore<SwapperValue>(swapperValueInitial)

export const swap = createEvent()

export const fromInputChanged = createEvent<number>()

type TokenChange = {
  token: Token,
  inputType: SwapperTypes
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

// Handle top (from) input changing
sample({
  clock: fromInputChanged,
  source: fromInputChanged,
  fn: (value) => console.log(value)
})

// Handle token changed in token list modal
sample({
  clock: tokenChanged,
  source: $swapperValue,
  fn: (swapperValue, tokenChangeValue) => {
    if (tokenChangeValue.inputType === SwapperTypes.Transfer) {
      return {
        from: { amount: swapperValue.from.amount, amountInDollars: swapperValue.from.amountInDollars, token: tokenChangeValue.token },
        to: { ...swapperValue.to }
      }
    }
    return {
      from: { ...swapperValue.from },
      to: { amount: swapperValue.to.amount, amountInDollars: swapperValue.to.amountInDollars, token: tokenChangeValue.token }
    }
  },
  target: $swapperValue
})
