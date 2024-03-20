import { createGate } from 'effector-react'
import { createEffect, createStore, sample } from 'effector'
import { Token } from '@/types/shared'

export const SwapGate = createGate()

export const getTokenListEffect = createEffect<void, Token[], any>('get list of tokens', {
  handler: async () => {
    const response = await fetch('https://token-list-production.up.railway.app/')
    const json = await response.json()
    return json
  }
})

export const $tokenList = createStore<Token[]>([])
  .on(getTokenListEffect.done, (_, { result }) => result)

sample({
  clock: SwapGate.open,
  target: getTokenListEffect
})
