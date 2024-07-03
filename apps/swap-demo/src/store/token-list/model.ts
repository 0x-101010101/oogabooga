import type { Token } from '@/types/shared'
import { createEffect, createStore, sample } from 'effector'
import { createGate } from 'effector-react'

export const SwapGate = createGate()

// const json: Token[] = []

export const getTokenListEffect = createEffect<void, Token[], any>(
  'get list of tokens',
  {
    handler: async () => {
      const response = await fetch(
        'https://token-list-production.up.railway.app/',
      )

      return response.json()
    },
  },
)

export const $tokenList = createStore<Token[]>([]).on(
  getTokenListEffect.done,
  (_, { result }) => result,
)

sample({
  clock: SwapGate.open,
  target: getTokenListEffect,
})
