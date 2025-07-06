import { create } from 'zustand'
import { createSelectors } from '@/store/create-selectors'

interface OBState {
  code: string
}

type OBAction = {
  setCode: (code: string) => void
}

export const useStore = create<OBState & OBAction>(
  (set) =>
    ({
      code: '',

      setCode: (code) => set({ code }),
    }) as const,
)

export const useOBStore = createSelectors(useStore)
