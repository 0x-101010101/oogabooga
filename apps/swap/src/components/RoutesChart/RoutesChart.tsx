import { Chart } from 'react-google-charts'
import { $routesChartValue } from '@/store/routes-chart/model'
import { useUnit } from 'effector-react'

export function RoutesChart() {
  const routesChartValue = useUnit($routesChartValue) // stands for apiTradeData
  const tokens = new Map<string, number>()
  const legs = routesChartValue?.route?.legs

  const sankeyData = [
    ['From', 'To', 'Pool %'],
    ...(legs?.map(({ tokenTo, tokenFrom, absolutePortion }) => {
      const fromShare = tokens.get(tokenFrom.symbol) || 1
      const normalizedShare = fromShare * absolutePortion
      tokens.set(tokenTo.symbol, (tokens.get(tokenTo.symbol) || 0) + normalizedShare)
      return [tokenFrom.symbol, tokenTo.symbol, Math.round(normalizedShare * 10000) / 100]
    }) || [])]

  const linkColors1 = ['#eed22f', '#dcd6f7', '#f71735',
    '#f05d23']
  // const linkColors2 = ['#b2a3b5', '#f85a3e', '#fdca40',
  //   '#898980']
  // const linkColors3 = ['#ff9470', '#fffd82', '#33a1fd',
  //   '#ffcb47']
  // const linkColors4 = ['#f2c41c', '#7ac74f', '#f7b05b',
  //   '#f7934c']

  const options = {
    sankey: {
      node: {
        label: {
          fontName: 'SpaceGrotesk',
          fontSize: 16,
          color: 'black'
        },
        colors: ['#6E4A1B'],
        width: 4,
        labelPadding: 10,
        nodePadding: 30
      },
      link: {
        colorMode: 'gradient',
        colors: linkColors1
      }
    }
  }

  if (sankeyData.length === 0) return null

  return (
    <Chart
      chartType="Sankey"
      width="100%"
      height="62vh"
      data={sankeyData}
      options={options}
    />
  )
}
