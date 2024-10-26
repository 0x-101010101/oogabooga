import { createSelectors } from '@/store/create-selectors'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ObPersistedState {
  apiKey: string
}

interface ObPersistedActions {
  setApiKey: (apiKey: string) => void
}

export const useStore = create<ObPersistedState & ObPersistedActions>()(
  persist(
    (set, _get) => ({
      apiKey: '',

      setApiKey: (apiKey) => set({ apiKey }),
    }),
    {
      name: 'ObPersistedStore',
    },
  ),
)

export const useOBPersistedStore = createSelectors(useStore)
