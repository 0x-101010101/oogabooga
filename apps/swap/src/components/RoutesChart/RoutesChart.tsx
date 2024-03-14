import { Chart } from 'react-google-charts'
import { $routesChartValue } from '@/store/routes-chart/model'
import { useUnit } from 'effector-react'

export function RoutesChart() {
  const routesChartValue = useUnit($routesChartValue) // stands for apiTradeData
  const tokens = new Map<string, number>()
  const legs = routesChartValue?.route?.legs
  const sankeyData = [
    ['From', 'To', 'Weight'],
    ...(legs?.map(({ tokenTo, tokenFrom, absolutePortion }) => {
      const fromShare = tokens.get(tokenFrom.symbol) || 1
      const normalizedShare = fromShare * absolutePortion
      tokens.set(tokenTo.symbol, (tokens.get(tokenTo.symbol) || 0) + normalizedShare)
      return [tokenFrom.symbol, tokenTo.symbol, normalizedShare]
    }) || [])]

  if (sankeyData.length === 0) return null

  return (
    <Chart
      chartType="Sankey"
      width="100%"
      height="400px"
      data={sankeyData}
      options={{
        sankey: {
          node: {
            nodePadding: 10
          }
        }
      }}
    />
  )
}
