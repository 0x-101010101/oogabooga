import { useEffect, useMemo, useState } from 'react'
import { useAccount } from 'wagmi'
import AggregatorItem from '@/app/meta-aggregator/components/aggergators-route/aggregator-item'
import type { AggregatorRoute } from '@/app/meta-aggregator/types'
import { useNativePrice } from '@/hooks/use-native-price'
import {
  formatBigIntTokenAmount,
  formatPriceImpact,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'

const MIN_GAS_COST = 0.01

const AGGREGATORS_META_IMG_SIZES = [
  {
    id: 'OogaBooga',
    logoWidth: 65,
    logoHeight: 20,
  },
  {
    id: 'OpenOcean',
    logoWidth: 80,
    logoHeight: 20,
  },
  {
    id: 'lifi',
    logoWidth: 47,
    logoHeight: 20,
  },
  {
    id: 'LiquidSwap',
    logoWidth: 74,
    logoHeight: 18,
  },
  {
    id: 'HyperBloom',
    logoWidth: 104,
    logoHeight: 20,
  },
  {
    id: 'KyberSwap',
    logoWidth: 66,
    logoHeight: 22,
  },
  {
    id: 'GlueX',
    logoWidth: 65,
    logoHeight: 13,
  },
  {
    id: 'bebop',
    logoWidth: 60,
    logoHeight: 12,
  },
  {
    id: 'eisen',
    logoWidth: 60,
    logoHeight: 12,
  },
  {
    id: 'enso',
    logoWidth: 60,
    logoHeight: 12,
  },
  {
    id: 'hyperflow',
    logoWidth: 80,
    logoHeight: 12,
  },
  {
    id: 'fibrous',
    logoWidth: 55,
    logoHeight: 12,
  },
]

const AggregatorsList = () => {
  const toToken = useOBStore.use.toToken()
  const selectedAggregatorId = useOBStore.use.selectedAggregatorId()
  const setSelectedAggregatorId = useOBStore.use.setSelectedAggregatorId()
  const aggregatorsQuote = useOBStore.use.aggregatorsQuote()
  const aggregatorsMeta = useOBStore.use.aggregatorsMeta()
  const isRefreshing = useOBStore.use.isRefreshing()
  const isLoadingTradeData = useOBStore.use.isLoadingTradeData()
  const { nativePrice } = useNativePrice()
  const { address } = useAccount()

  const aggregatorsList = useMemo(
    () =>
      aggregatorsQuote && aggregatorsMeta
        ? Object.keys(aggregatorsQuote)
            .map((key) => {
              const curAggregator = aggregatorsQuote[key]
              const aggInfo = aggregatorsMeta.find(
                (agg) => agg.id.toLowerCase() === key.toLowerCase(),
              )

              const aggImgSizes = AGGREGATORS_META_IMG_SIZES.find(
                (agg) => agg.id.toLowerCase() === key.toLowerCase(),
              )

              if (!aggInfo) {
                return null
              }

              const gasCostInUSD =
                nativePrice && curAggregator.quote.gas
                  ? roundAmount(
                      Number(
                        formatBigIntTokenAmount(
                          BigInt(curAggregator.quote.gas),
                          18,
                        ),
                      ) * nativePrice,
                    )
                  : null

              return {
                id: key,
                name: aggInfo.displayName,
                logo: aggInfo.logoUrl,
                logoWidth: aggImgSizes?.logoWidth ?? 20,
                logoHeight: aggImgSizes?.logoHeight ?? 20,
                multiplier: '',
                outputAmount: formatBigIntTokenAmount(
                  BigInt(curAggregator.quote.amountOut ?? 0),
                  toToken.decimals,
                ),
                simulationAmountOut: formatBigIntTokenAmount(
                  BigInt(curAggregator.quote.simulationAmountOut ?? 0),
                  toToken.decimals,
                ),
                priceImpact: formatPriceImpact(curAggregator.quote.priceImpact),
                gasFee: nativePrice
                  ? gasCostInUSD && gasCostInUSD >= MIN_GAS_COST
                    ? `$${String(gasCostInUSD)}`
                    : `<$${MIN_GAS_COST}`
                  : curAggregator.quote.gas
                    ? formatBigIntTokenAmount(
                        BigInt(curAggregator.quote.gas),
                        18,
                      )
                    : '0',
              }
            })
            .filter((item) => item !== null)
            .sort((a, b) => {
              const aAmount = Number(
                address ? a.simulationAmountOut : a.outputAmount,
              )
              const bAmount = Number(
                address ? b.simulationAmountOut : b.outputAmount,
              )

              if (aAmount === bAmount) {
                if (a.id.toLowerCase() === 'oogabooga') return -1
                if (b.id.toLowerCase() === 'oogabooga') return 1
                return 0
              }

              return bAmount - aAmount
            })
        : [],
    [aggregatorsQuote, toToken.decimals, nativePrice, aggregatorsMeta, address],
  )

  // select best aggregator route by default or user selected aggregator if user selected until it's valid
  const [userSelectedRoute, setUserSelectedRoute] = useState<
    string | undefined
  >(undefined)
  // biome-ignore lint/correctness/useExhaustiveDependencies: <no need>
  useEffect(() => {
    if (!aggregatorsList || !aggregatorsList[0]) return

    const isUserRouteValid =
      userSelectedRoute &&
      aggregatorsList.some((agg) => agg.id === userSelectedRoute)

    if (!userSelectedRoute || !isUserRouteValid) {
      setSelectedAggregatorId(aggregatorsList[0].id)

      if (userSelectedRoute && !isUserRouteValid) {
        setUserSelectedRoute(undefined)
      }
      return
    }
  }, [aggregatorsList])

  const handleSelectRoute = (aggregator: AggregatorRoute) => {
    setUserSelectedRoute(aggregator.id)
    setSelectedAggregatorId(aggregator.id)
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-2 h-full overflow-visible min-h-[400px] max-h-[400px] lg:min-h-[405px] lg:max-h-[405px] xl:min-h-[420px] xl:max-h-[420px] overflow-y-auto sankey-scrollbar">
      {isLoadingTradeData ? (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : (
        aggregatorsList.map((aggregator, i) => (
          <AggregatorItem
            key={aggregator.id}
            aggregator={aggregator}
            isSelected={selectedAggregatorId === aggregator.id}
            toToken={toToken}
            onSelect={handleSelectRoute}
            isBestRoute={i === 0}
            isFetching={isRefreshing}
          />
        ))
      )}
    </div>
  )
}

export default AggregatorsList
