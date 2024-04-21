import { createGate } from 'effector-react'
import { createEffect, createStore, sample } from 'effector'
import { Token } from '@/types/shared'

export const SwapGate = createGate()

// const json: Token[] = []

export const getTokenListEffect = createEffect<void, Token[], any>('get list of tokens', {
  handler: async () => {
    const response = await fetch('https://token-list-production.up.railway.app/')

    return response.json()
  }
})

export const $tokenList = createStore<Token[]>([])
  .on(getTokenListEffect.done, (_, { result }) => result)

sample({
  clock: SwapGate.open,
  target: getTokenListEffect
})
