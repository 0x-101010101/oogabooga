import type { LiquidityProvidersType } from '@/api/ob-api/types'
import type { NotificationBannerType } from '@/lib/types'
import { createSelectors } from '@/store/create-selectors'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ObPersistedState {
  isSound: boolean
  liquidityProviders: LiquidityProvidersType
  selectedLiquidityProviders: LiquidityProvidersType
  notificationBanners: NotificationBannerType[]
  sankeyPalette: number
}

interface ObPersistedActions {
  toggleSound: () => void
  setLiquidityProviders: (providers: LiquidityProvidersType) => void
  setSelectedLiquidityProviders: (providers: LiquidityProvidersType) => void
  setNotificationBannerVisible: (message: string, visible: boolean) => void
  updateNotificationBanners: (
    notificationBanners: NotificationBannerType[],
  ) => void
  setSankeyPalette: (palette: number) => void
}

export const useStore = create<ObPersistedState & ObPersistedActions>()(
  persist(
    (set, get) => ({
      isSound: true,
      liquidityProviders: [],
      selectedLiquidityProviders: [],
      notificationBanners: [],
      sankeyPalette: 0,

      setSankeyPalette: (palette) => set({ sankeyPalette: palette }),
      toggleSound: () => set({ isSound: !get().isSound }),
      setLiquidityProviders: (providers) =>
        set({ liquidityProviders: providers }),
      setSelectedLiquidityProviders: (providers) =>
        set({ selectedLiquidityProviders: providers }),
      setNotificationBannerVisible: (message: string, visible: boolean) => {
        set((state) => {
          const notificationBanners = state.notificationBanners.map((banner) =>
            banner.message === message ? { ...banner, visible } : banner,
          )

          return { notificationBanners }
        })
      },
      updateNotificationBanners: (
        notificationBanners: NotificationBannerType[],
      ) => {
        set((state) => {
          const remainingBanners = state.notificationBanners.filter(
            (existingBanner) =>
              notificationBanners.some(
                (newBanner) => newBanner.message === existingBanner.message,
              ),
          )

          const newBanners = notificationBanners.filter(
            (newBanner) =>
              !state.notificationBanners.some(
                (existingBanner) =>
                  existingBanner.message === newBanner.message,
              ),
          )

          return {
            notificationBanners: remainingBanners.concat(newBanners),
          }
        })
      },
    }),
    {
      name: 'ObPersistedStore',
    },
  ),
)

export const useOBPersistedStore = createSelectors(useStore)
