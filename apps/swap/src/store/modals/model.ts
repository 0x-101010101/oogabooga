import {
  createEvent, createStore
} from 'effector'

import { useUnit } from 'effector-react'

type ModalsState = {
  isSelectTokenModalOpen: boolean;
  isHomeMobileMenuModalOpen: boolean;
}

const modalsInitialState: ModalsState = {
  isSelectTokenModalOpen: false,
  isHomeMobileMenuModalOpen: false
}

export const setIsSelectTokenModalOpen = createEvent<boolean>()
export const setIsHomeMobileMenuModalOpen = createEvent<boolean>()

export const $modals = createStore<ModalsState>(modalsInitialState)
  .on(setIsSelectTokenModalOpen, (state, isOpen) => ({ ...state, isSelectTokenModalOpen: isOpen }))
  .on(setIsHomeMobileMenuModalOpen, (state, isOpen) => ({ ...state, isHomeMobileMenuModalOpen: isOpen }))

export const useModals = (): ModalsState => useUnit($modals)
