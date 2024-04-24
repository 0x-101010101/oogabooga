import { $routesChartValue } from '@/store/routes-chart/model'
import { useUnit } from 'effector-react'
import { useMemo } from 'react'
import { Chart } from 'react-google-charts'
import styles from './RoutesChart.module.scss'

import { useCallback } from 'react'
import './index.css'

export function RoutesChart() {
  const routesChartValue = useUnit($routesChartValue) // stands for apiTradeData
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tokens = new Map<string, number>()
  const legs = routesChartValue?.route?.legs

  const customTooltip = useCallback((data: any) => {
    const { tokenFrom, tokenTo, poolPercentage, poolName } = data
    return `
      <div style="padding: 5px 10px; border-radius: 12px; color: #fff; font-size: 13px; background-color: #48575b;">
        <div style="font-size: 13px; margin-bottom: 4px;">${poolName}</div>
        <div style="font-size: 18px; display: flex; align-items: center; margin-bottom: 4px;">
          ${tokenFrom}${'   '}
          <text
            id="tooltip-arrowText"
             style="color: #fb9a99; font-size: 17px; margin: 0 5px;"
          >➤</text>${'   '}
          ${tokenTo}
        </div>
        <div>Pool: ${poolPercentage}%</div>
      </div>
    `
  }, [])

  const sankeyData = useMemo(
    () =>
      [
        [
          'From',
          'To',
          'Chart Weight',
          'Pool %',
          { role: 'tooltip', p: { html: true } },
        ],
        ...(legs?.map(({ tokenTo, tokenFrom, absolutePortion, poolName }) => {
          const fromShare = tokens.get(tokenFrom.symbol) || 1
          const normalizedShare = fromShare * absolutePortion
          tokens.set(
            tokenTo.symbol,
            (tokens.get(tokenTo.symbol) || 0) + normalizedShare,
          )
          const tooltipProps = {
            tokenFrom: tokenFrom.symbol,
            tokenTo: tokenTo.symbol,
            poolPercentage: Math.round(normalizedShare * 10000) / 100,
            poolName,
          }

          return [
            tokenFrom.symbol,
            tokenTo.symbol,
            Math.round(normalizedShare * 10000) / 100,
            Math.round(normalizedShare * 10000) / 100,
            customTooltip(tooltipProps),
          ]
        }) || []),
      ].map((chartRow, i) => {
        if (!i) return chartRow
        // chartRow[2] /= initialData.length
        // @ts-ignore
        // eslint-disable-next-line no-param-reassign
        if (chartRow[2] < 5) chartRow[2] = 5
        // if (chartRow[2] > 100) chartRow[2] = 100

        return chartRow
      }),
    [legs, tokens, customTooltip],
  )

  // const linkColors1 = ['#eed22f', '#dcd6f7', '#f71735',
  //   '#f05d23']
  // const linkColors2 = ['#b2a3b5', '#f85a3e', '#fdca40',
  //   '#898980']
  // const linkColors3 = ['blue', 'green', 'red',
  //   'yellow', 'white']
  // const linkColors4 = ['#f2c41c', '#7ac74f', '#f7b05b',
  //   '#f7934c']
  // const links = ['#7ac74f', '#ffd166', '#118ab2', '#06d6a0', '#073b4c']
  // const linkColors = ['#7ac74f', '#f05d23', '#33a1fd', '#f71735',
  //   '#2ecc71']
  // const linkColors = ['#4325DD', '#0BBB14', '#c81d25', '#B821D0', '#FFB60A']
  // const links = ['#ef476f', '#118ab2', '#8ac926', '#06d6a0', '#480ca8']
  // const links = ['#e0ac2b', '#e85252', '#6689c6', '#9a6fb0', '#a53253']
  const links = [
    '#1f78b4',
    '#a5de73',
    '#fb9a99',
    '#fdbf6f',
    '#bf9bd1',
    '#ffff99',
    '#a6cee3',
    '#33a02c',
  ]
  const options = {
    tooltip: {
      isHtml: true,
    },
    sankey: {
      node: {
        nodePadding: 80,
        label: {
          fontName: 'SpaceGrotesk',
          fontSize: 22,
          color: '#262114',
        },
        colors: links,
        width: 2,
        labelPadding: 10,
      },
      link: {
        color: {
          stroke: '#ffffff', // Color of the link border.
          strokeWidth: 1, // Thickness of the link border (default 0).
          fill: '#84C1FF',
          fillOpacity: 0.3,
        },

        colorMode: 'gradient',
        colors: links,
      },
    },
  }

  if (!sankeyData.length) return null

  return (
    <Chart
      className={styles.chart}
      chartType="Sankey"
      width="100%"
      height="62vh"
      data={sankeyData}
      options={options}
    />
  )
}
