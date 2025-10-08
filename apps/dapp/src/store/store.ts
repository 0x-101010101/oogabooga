import type { AuthenticationStatus } from '@rainbow-me/rainbowkit'
import type { Hash } from 'viem'
import { create } from 'zustand'
import type { AggregatorMeta, Token, TradeToken } from '@/api/ob-api/types'
import type { DcaControlTypes } from '@/app/twap/lib/types'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants/constants'
import { getThemeByChainId, getThemeClassName } from '@/lib/theme'
import type {
  AggregatorQuote,
  AppTheme,
  Competitor,
  PermitData,
  PriceData,
  Route,
  StreamAggregatorQuote,
  SwapReceipt,
  TokenAmountControlTypes,
} from '@/lib/types'
import { createSelectors } from '@/store/create-selectors'

export type RouteData = {
  tokens: TradeToken[]
  route: Route[]
  competitors: Competitor[]
}

interface OBState {
  fromToken: Token
  toToken: Token
  amountControlType: TokenAmountControlTypes | DcaControlTypes | undefined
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
  isFrozenTradeData: boolean
  isLoadingTradeData: boolean
  isRefreshing: boolean
  theme: AppTheme
  selectedAggregatorId: string | null
  aggregatorsQuote: {
    [aggregator: string]: AggregatorQuote
  } | null
  aggregatorsMeta: AggregatorMeta[]
  showZeroFeesPopup: boolean
  isUserOutOfTab: boolean
  disableForm: boolean
  sliderValue: number[]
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
  setIsFrozenTradeData: (isFreezeTradeData: boolean) => void
  setIsLoadingTradeData: (isLoading: boolean) => void
  setIsRefreshing: (isRefreshing: boolean) => void
  setTheme: (theme: AppTheme) => void
  getThemeClassName: () => string
  initializeTheme: () => void
  setSelectedAggregatorId: (aggregatorId: string | null) => void
  setAggregatorQuote: (data: StreamAggregatorQuote) => void
  removeAllAggregatorQuotes: () => void
  removeOldAggregatorQuotes: (timestamp: number) => void
  setAggregatorsMeta: (aggregatorsMeta: AggregatorMeta[]) => void
  setShowZeroFeesPopup: (show: boolean) => void
  setIsUserOutOfTab: (isUserOutOfTab: boolean) => void
  setDisableForm: (disable: boolean) => void
  setSliderValue: (value: number[]) => void
}

export const useStore = create<OBState & OBAction>(
  (set, get) =>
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
      isFrozenTradeData: false,
      isLoadingTradeData: false,
      isRefreshing: false,
      theme: getThemeByChainId(DEFAULT_CHAIN_ID),
      selectedAggregatorId: null,
      aggregatorsQuote: null,
      aggregatorsMeta: [],
      showZeroFeesPopup: false,
      isUserOutOfTab: false,
      disableForm: false,
      sliderValue: [0],

      setSliderValue: (value: number[]) => set(() => ({ sliderValue: value })),
      setIsRefreshing: (isRefreshing: boolean) => set(() => ({ isRefreshing })),
      setDisableForm: (disable: boolean) =>
        set(() => ({ disableForm: disable })),
      setIsUserOutOfTab: (isUserOutOfTab: boolean) =>
        set(() => ({ isUserOutOfTab })),
      setShowZeroFeesPopup: (show: boolean) =>
        set(() => ({ showZeroFeesPopup: show })),
      setAggregatorsMeta: (aggregatorsMeta: AggregatorMeta[]) =>
        set(() => ({ aggregatorsMeta })),
      setAggregatorQuote: (data: StreamAggregatorQuote) => {
        set((state) => {
          const currentQuote = state.aggregatorsQuote?.[data.aggregator]

          if (!currentQuote || data.timestamp > currentQuote.timestamp) {
            return {
              aggregatorsQuote: {
                ...state.aggregatorsQuote,
                [data.aggregator]: {
                  quote: data.quote,
                  timestamp: data.timestamp,
                },
              },
            }
          }

          return state
        })
      },
      removeAllAggregatorQuotes: () => {
        set(() => ({ aggregatorsQuote: null }))
      },
      removeOldAggregatorQuotes: (timestamp: number) => {
        set((state) => {
          if (!state.aggregatorsQuote) {
            return state
          }

          const updatedQuotes: { [aggregator: string]: AggregatorQuote } = {}

          for (const [aggregator, quote] of Object.entries(
            state.aggregatorsQuote,
          )) {
            if (quote.timestamp >= timestamp) {
              updatedQuotes[aggregator] = quote
            }
          }

          return {
            aggregatorsQuote:
              Object.keys(updatedQuotes).length > 0 ? updatedQuotes : null,
          }
        })
      },
      setIsFrozenTradeData: (isFrozenTradeData: boolean) =>
        set(() => ({ isFrozenTradeData })),
      setIsLoadingTradeData: (isLoadingTradeData: boolean) =>
        set(() => ({ isLoadingTradeData })),
      setFromToken: (fromToken: Token) => set(() => ({ fromToken })),
      setToToken: (toToken: Token) => set(() => ({ toToken })),
      setIsSelectTokenDialogOpen: (isSelectTokenDialogOpen: boolean) =>
        set(() => ({ isSelectTokenDialogOpen })),
      setAmountControlType: (
        amountControlType:
          | TokenAmountControlTypes
          | DcaControlTypes
          | undefined,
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
      setTheme: (theme: AppTheme) => {
        set(() => ({ theme }))
        if (typeof document !== 'undefined') {
          const html = document.documentElement
          html.className = html.className.replace(/theme-\w+/g, '').trim()
          html.classList.add(getThemeClassName(theme))
        }
      },
      getThemeClassName: () => getThemeClassName(get().theme),
      initializeTheme: () => {
        const theme = getThemeByChainId(DEFAULT_CHAIN_ID)
        get().setTheme(theme)
      },
      setSelectedAggregatorId: (selectedAggregatorId: string | null) =>
        set(() => ({ selectedAggregatorId })),
    }) as const,
)

export const useOBStore = createSelectors(useStore)
