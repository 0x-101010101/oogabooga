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

  const linkColors = ['#a6cee3', '#b2df8a', '#fb9a99', '#fdbf6f',
    '#cab2d6', '#ffff99', '#1f78b4', '#33a02c']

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
        colors: linkColors,
        opacity: 0.3
      }
    }
  }

  // const options = {
  //   sankey: {
  //     link: { color: { fill: '#513615' } },
  //     node: {
  //       colors: ['#6e4a1b'],
  //       label: { color: 'white' }
  //     }
  //   }
  // }

  console.log(sankeyData)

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
