import type { Token, TradeToken } from '@/api/ob-api/types'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants'
import type {
  Competitor,
  PermitData,
  PriceData,
  Route,
  SwapReceipt,
  TokenAmountControlTypes,
} from '@/lib/types'
import { createSelectors } from '@/store/create-selectors'
import type { IGasFee } from '@oogabooga/gas-estimator'
import type { AuthenticationStatus } from '@rainbow-me/rainbowkit'
import type { Hash } from 'viem'
import { create } from 'zustand'

export type RouteData = {
  tokens: TradeToken[]
  route: Route[]
  competitors: Competitor[]
}

export type GasFees = {
  slow: IGasFee
  standard: IGasFee
  fast: IGasFee
  rapid: IGasFee
}

interface OBState {
  fromToken: Token
  toToken: Token
  amountControlType: TokenAmountControlTypes | undefined
  isSelectTokenDialogOpen: boolean
  authStatus: AuthenticationStatus
  permit: PermitData | undefined
  routeData: RouteData
  tokenList: (Token & PriceData)[]
  isConfettiVisible: boolean
  maxPathLength: number
  isTradeAnalysisModalVisible: boolean
  tradeAnalysisSwapReceipt: SwapReceipt | undefined
  swapReceipts: SwapReceipt[]
  shownSwapReceiptIndex: number
  gasFees: GasFees | undefined
  isFrozenTradeData: boolean
  isRefreshing: boolean
  isSimulationFailed: boolean
}

type OBAction = {
  setFromToken: (fromToken: OBState['fromToken']) => void
  setToToken: (toToken: OBState['toToken']) => void
  setAmountControlType: (
    openAmountControlType: OBState['amountControlType'],
  ) => void
  setIsSelectTokenDialogOpen: (open: boolean) => void
  setAuthStatus: (authStatus: AuthenticationStatus) => void
  setPermit: (signature: PermitData | undefined) => void
  setRouteData: (routeData: RouteData) => void
  setTokenList: (tokenList: (Token & PriceData)[]) => void
  setConfettiVisible: (visible: boolean) => void
  setMaxPathLength: (length: number) => void
  setIsTradeAnalysisModalVisible: (visible: boolean) => void
  setTradeAnalysisSwapReceipt: (swapReceipt: SwapReceipt | undefined) => void
  addSwapReceipt: (swapReceipt: SwapReceipt) => void
  updateSwapReceipt: (swapReceipt: SwapReceipt) => void
  toggleSwapReceiptPending: (hash: Hash) => void
  toggleSwapReceiptConfirmed: (hash: Hash) => void
  setShownSwapReceiptIndex: (index: number) => void
  setGasFees: (gasFees: OBState['gasFees']) => void
  setIsFrozenTradeData: (isFreezeTradeData: boolean) => void
  setIsRefreshing: (isRefreshing: boolean) => void
  setIsSimulationFailed: (isSimulationFailed: boolean) => void
}

export const useStore = create<OBState & OBAction>(
  (set) =>
    ({
      fromToken: DEFAULT_FROM_TOKEN,
      toToken: DEFAULT_TO_TOKEN,
      amountControlType: undefined,
      isSelectTokenDialogOpen: false,
      authStatus: 'unauthenticated',
      routeData: {
        tokens: [],
        route: [],
        competitors: [],
      },
      permit: undefined,
      tokenList: [],
      isConfettiVisible: false,
      maxPathLength: 0,
      isTradeAnalysisModalVisible: false,
      tradeAnalysisSwapReceipt: undefined,
      swapReceipts: [],
      shownSwapReceiptIndex: -1,
      gasFees: undefined,
      isFrozenTradeData: false,
      isRefreshing: false,
      isSimulationFailed: false,

      setIsSimulationFailed: (isSimulationFailed: boolean) =>
        set(() => ({ isSimulationFailed })),
      setIsRefreshing: (isRefreshing: boolean) => set(() => ({ isRefreshing })),
      setIsFrozenTradeData: (isFrozenTradeData: boolean) =>
        set(() => ({ isFrozenTradeData })),
      setGasFees: (gasFees: OBState['gasFees']) => set(() => ({ gasFees })),
      setFromToken: (fromToken: Token) => set(() => ({ fromToken })),
      setToToken: (toToken: Token) => set(() => ({ toToken })),
      setIsSelectTokenDialogOpen: (isSelectTokenDialogOpen: boolean) =>
        set(() => ({ isSelectTokenDialogOpen })),
      setAmountControlType: (
        amountControlType: TokenAmountControlTypes | undefined,
      ) => set(() => ({ amountControlType })),
      setAuthStatus: (authStatus: AuthenticationStatus) =>
        set(() => ({ authStatus })),
      setPermit: (permit: PermitData | undefined) => set(() => ({ permit })),
      setRouteData: (routeData: RouteData) => set(() => ({ routeData })),
      setTokenList: (tokenList: OBState['tokenList']) =>
        set(() => ({ tokenList })),
      setConfettiVisible: (isConfettiVisible: boolean) =>
        set(() => ({ isConfettiVisible })),
      setMaxPathLength: (maxPathLength: number) =>
        set(() => ({ maxPathLength })),
      setIsTradeAnalysisModalVisible: (isTradeAnalysisModalVisible: boolean) =>
        set(() => ({ isTradeAnalysisModalVisible })),
      setTradeAnalysisSwapReceipt: (
        tradeAnalysisSwapReceipt: SwapReceipt | undefined,
      ) => set(() => ({ tradeAnalysisSwapReceipt })),
      addSwapReceipt: (swapReceipt: SwapReceipt) =>
        set((state) => ({
          swapReceipts: [...state.swapReceipts, swapReceipt],
        })),
      updateSwapReceipt: (swapReceipt: SwapReceipt) => {
        set((state) => {
          const updatedSwapReceipts = state.swapReceipts.map((receipt) =>
            receipt.hash === swapReceipt.hash
              ? { ...receipt, ...swapReceipt }
              : receipt,
          )
          return { swapReceipts: updatedSwapReceipts }
        })
      },
      toggleSwapReceiptConfirmed: (hash: Hash) => {
        set((state) => ({
          swapReceipts: state.swapReceipts.map((receipt) =>
            receipt.hash === hash
              ? { ...receipt, isConfirmed: !receipt.isConfirmed }
              : receipt,
          ),
        }))
      },
      setShownSwapReceiptIndex: (shownSwapReceiptIndex: number) =>
        set(() => ({ shownSwapReceiptIndex })),
      toggleSwapReceiptPending: (hash: Hash) => {
        set((state) => ({
          swapReceipts: state.swapReceipts.map((receipt) =>
            receipt.hash === hash
              ? { ...receipt, isPending: !receipt.isPending }
              : receipt,
          ),
        }))
      },
    }) as const,
)

export const useOBStore = createSelectors(useStore)
