import type { LiquidityProvidersType, Token } from '@/api/ob-api/types'
import type { NotificationBannerType, PriceData } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { createSelectors } from '@/store/create-selectors'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ObPersistedState {
  isSound: boolean
  liquidityProviders: LiquidityProvidersType
  selectedLiquidityProviders: LiquidityProvidersType
  notificationBanners: NotificationBannerType[]
  sankeyPalette: number
  userTokens: (Token & PriceData)[]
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
  addUserToken: (token: Token & PriceData) => void
  removeMainListDuplicates: (mainList: (Token & PriceData)[]) => void
}

export const useStore = create<ObPersistedState & ObPersistedActions>()(
  persist(
    (set, get) => ({
      isSound: true,
      liquidityProviders: [],
      selectedLiquidityProviders: [],
      notificationBanners: [],
      sankeyPalette: 0,
      userTokens: [],

      addUserToken: (token) => {
        set((state) => {
          const userTokens = state.userTokens.some(
            (t) => t.address === token.address,
          )
            ? state.userTokens
            : state.userTokens.concat(token)

          return { userTokens }
        })
      },
      removeMainListDuplicates: (mainList) => {
        set((state) => {
          const userTokens = state.userTokens.filter(
            (token) =>
              !mainList.some((t) => isEqualAddress(t.address, token.address)),
          )

          return { userTokens }
        })
      },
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
