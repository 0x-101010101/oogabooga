import type { GasTiers } from '@oogabooga/gas-estimator'
import type { Address } from 'viem'
import { berachain } from 'viem/chains'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LiquidityProvidersType, Token } from '@/api/ob-api/types'
import type { HeaderBanners } from '@/components/header/constant'
import { RPC_LIST } from '@/config/env'
import { DEFAULT_SLIPPAGE } from '@/lib/constants/constants'
import type { PriceData, Rpc } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { createSelectors } from '@/store/create-selectors'

interface ObPersistedState {
  isSound: boolean
  isUsd: boolean
  liquidityProviders: LiquidityProvidersType
  selectedLiquidityProviders: LiquidityProvidersType
  sankeyPalette: number
  userTokens: (Token & PriceData)[]
  concurrentTransactionsMode: boolean
  isAutoHideTxReceipt: boolean
  isShowBanner: Record<HeaderBanners, boolean>
  gasSpeed: GasTiers
  slippage: string //0.5% for user, 0.005 for api
  isDontShowDelegatePopup: boolean
  currentRpc: Rpc
}

interface ObPersistedActions {
  toggleSound: () => void
  toggleShowUsd: () => void
  setLiquidityProviders: (providers: LiquidityProvidersType) => void
  setSelectedLiquidityProviders: (providers: LiquidityProvidersType) => void
  setSankeyPalette: (palette: number) => void
  addUserToken: (token: Token & PriceData) => void
  removeMainListDuplicates: (mainList: (Token & PriceData)[]) => void
  setConcurrentTransactionsMode: (mode: boolean) => void
  setIsAutoHideTxReceipt: (mode: boolean) => void
  setIsShowBanner: (bannerType: HeaderBanners, mode: boolean) => void
  setGasSpeed: (speed: GasTiers) => void
  deleteUserToken: (address: Address) => void
  setSlippage: (slippage: string) => void
  setIsDontShowDelegatePopup: (mode: boolean) => void
  setCurrentRpc: (rpc: Rpc) => void
}

export const useStore = create<ObPersistedState & ObPersistedActions>()(
  persist(
    (set, get) => ({
      isSound: true,
      isUsd: false,
      liquidityProviders: [],
      selectedLiquidityProviders: [],
      sankeyPalette: 0,
      userTokens: [],
      concurrentTransactionsMode: false,
      isAutoHideTxReceipt: true,
      isShowBanner: {
        bonding: false,
      },
      gasSpeed: 'standard',
      slippage: DEFAULT_SLIPPAGE,
      isDontShowDelegatePopup: false,
      currentRpc: RPC_LIST[berachain.id][0],

      setCurrentRpc: (rpc) => set({ currentRpc: rpc }),
      setIsDontShowDelegatePopup: (mode) =>
        set({ isDontShowDelegatePopup: mode }),
      setSlippage: (slippage) => set({ slippage }),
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
      toggleShowUsd: () => set({ isUsd: !get().isUsd }),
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
