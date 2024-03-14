import {
  createEvent, createStore
} from 'effector'

import { useUnit } from 'effector-react'

type ModalsState = {
  isSelectTokenModalOpen: boolean;
  isHomeMobileMenuModalOpen: boolean;
  isRoutesChartModalOpen: boolean;
}

const modalsInitialState: ModalsState = {
  isSelectTokenModalOpen: false,
  isHomeMobileMenuModalOpen: false,
  isRoutesChartModalOpen: false
}

export const setIsSelectTokenModalOpen = createEvent<boolean>()
export const setIsHomeMobileMenuModalOpen = createEvent<boolean>()
export const setIsRoutesChartModalOpen = createEvent<boolean>()

export const $modals = createStore<ModalsState>(modalsInitialState)
  .on(setIsSelectTokenModalOpen, (state, isOpen) => ({ ...state, isSelectTokenModalOpen: isOpen }))
  .on(setIsHomeMobileMenuModalOpen, (state, isOpen) => ({ ...state, isHomeMobileMenuModalOpen: isOpen }))
  .on(setIsRoutesChartModalOpen, (state, isOpen) => ({ ...state, isRoutesChartModalOpen: isOpen }))

export const useModals = (): ModalsState => useUnit($modals)
