import {
  createEvent, createStore, sample
} from 'effector'

import { SwapperTypes, SwapperValue } from '@/types/swapper'
import { swapperValueInitial } from '@/store/swap/initials'
import { Token } from '@/types/shared'

export const $swapperValue = createStore<SwapperValue>(swapperValueInitial)
$swapperValue.watch((value) => console.log('value: ', value))

export const setOpenedInputType = createEvent<SwapperTypes | null>()

setOpenedInputType.watch((value) => console.log('setOpenedInputType: ', value))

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
    fromToken: { ...value.toToken },
    toToken: { ...value.fromToken }
  }),
  target: $swapperValue
})

// Handle token changed in token list modal
sample({
  clock: tokenChanged,
  source: $swapperValue,
  fn: (swapperValue, { token, inputType }) => {
    switch (inputType) {
      case SwapperTypes.Transfer:
        return {
          fromToken: token,
          toToken: swapperValue.toToken
        }
      case SwapperTypes.Receive:
        return {
          fromToken: swapperValue.fromToken,
          toToken: token
        }
      default:
        return swapperValue
    }
  },
  target: $swapperValue
})
