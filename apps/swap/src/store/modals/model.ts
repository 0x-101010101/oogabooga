import {
  createEvent, createStore
} from 'effector'

import { useUnit } from 'effector-react'

type ModalsState = {
  isSelectTokenModalOpen: boolean;
}

const modalsInitialState: ModalsState = {
  isSelectTokenModalOpen: false
}

export const setIsSelectTokenModalOpen = createEvent<boolean>()

export const $modals = createStore<ModalsState>(modalsInitialState)
  .on(setIsSelectTokenModalOpen, (state, isOpen) => ({ ...state, isSelectTokenModalOpen: isOpen }))

export const useModals = (): ModalsState => useUnit($modals)
