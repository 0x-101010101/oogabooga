import type { LiquidityProvidersType, Token } from '@/api/ob-api/types'
import type { HeaderBanners } from '@/components/header/constant'
import { DEFAULT_SLIPPAGE } from '@/lib/constants'
import type { PriceData } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { createSelectors } from '@/store/create-selectors'
import { GAS_FEE_TIERS } from '@oogabooga/gas-estimator/src/config/constants'
import type { Address } from 'viem'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ObPersistedState {
  isSound: boolean
  liquidityProviders: LiquidityProvidersType
  selectedLiquidityProviders: LiquidityProvidersType
  sankeyPalette: number
  userTokens: (Token & PriceData)[]
  concurrentTransactionsMode: boolean
  isAutoHideTxReceipt: boolean
  isShowBanner: Record<HeaderBanners, boolean>
  gasSpeed: keyof typeof GAS_FEE_TIERS
  persistedSlippage: number
  isDontShowDelegatePopup: boolean
}

interface ObPersistedActions {
  toggleSound: () => void
  setLiquidityProviders: (providers: LiquidityProvidersType) => void
  setSelectedLiquidityProviders: (providers: LiquidityProvidersType) => void
  setSankeyPalette: (palette: number) => void
  addUserToken: (token: Token & PriceData) => void
  removeMainListDuplicates: (mainList: (Token & PriceData)[]) => void
  setConcurrentTransactionsMode: (mode: boolean) => void
  setIsAutoHideTxReceipt: (mode: boolean) => void
  setIsShowBanner: (bannerType: HeaderBanners, mode: boolean) => void
  setGasSpeed: (speed: keyof typeof GAS_FEE_TIERS) => void
  deleteUserToken: (address: Address) => void
  setPersistedSlippage: (slippage: number) => void
  setIsDontShowDelegatePopup: (mode: boolean) => void
}

export const useStore = create<ObPersistedState & ObPersistedActions>()(
  persist(
    (set, get) => ({
      isSound: true,
      liquidityProviders: [],
      selectedLiquidityProviders: [],
      sankeyPalette: 0,
      userTokens: [],
      concurrentTransactionsMode: false,
      isAutoHideTxReceipt: true,
      isShowBanner: {
        staking: true,
      },
      gasSpeed: GAS_FEE_TIERS.standard,
      persistedSlippage: DEFAULT_SLIPPAGE,
      isDontShowDelegatePopup: false,

      setIsDontShowDelegatePopup: (mode) =>
        set({ isDontShowDelegatePopup: mode }),
      setPersistedSlippage: (slippage) => set({ persistedSlippage: slippage }),
      deleteUserToken: (address) => {
        set((state) => ({
          userTokens: state.userTokens.filter(
            (token) => !isEqualAddress(token.address, address),
          ),
        }))
      },
      setGasSpeed: (speed) => set({ gasSpeed: speed }),
      setIsShowBanner: (bannerType, mode) => {
        set((state) => {
          const isShowBanner = { ...state.isShowBanner }
          isShowBanner[bannerType] = mode
          return { isShowBanner }
        })
      },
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
      setIsAutoHideTxReceipt: (mode) => set({ isAutoHideTxReceipt: mode }),
      setConcurrentTransactionsMode: (mode) =>
        set({ concurrentTransactionsMode: mode }),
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
    }),
    {
      name: 'ObPersistedStore',
    },
  ),
)

export const useOBPersistedStore = createSelectors(useStore)
