'use-client'
import { type SankeyLayout, sankey, sankeyJustify } from 'd3-sankey'
import * as htmlToImage from 'html-to-image'
import {
  DEFAULT_SANKEY_WIDTH,
  MOBILE_SANKEY_HEIGHT,
  SANKEY_HEIGHT,
  SMALL_SCREEN_SANKEY_WIDTH,
} from '@/components/token-route/sankey/constant'
import type {
  GetSankeyGeneratorParams,
  Link,
  Node,
  SankeyData,
} from '@/components/token-route/sankey/types'
import { Breakpoints } from '@/lib/constants/constants'
import type { RouteData } from '@/store/store'

export const getSankeyGenerator = ({
  width,
  height,
}: GetSankeyGeneratorParams): SankeyLayout<SankeyData, Node, Link> => {
  return sankey<Node, Link>()
    .nodeId((d) => d.name)
    .nodeWidth(getSankeyNodeWidth(width))
    .nodePadding(10)
    .nodeAlign(sankeyJustify)
    .extent([
      [0, 5],
      [width, height - 20],
    ])
}

export const getSankeyData = (routeData: RouteData, palette: string[]) => {
  const tokensList = routeData.tokens

  // Add token data to routes array
  const tokenRoutes = routeData.route.map((route) => ({
    ...route,
    tokenTo: tokensList[route.tokenTo],
    tokenFrom: tokensList[route.tokenFrom],
  }))

  // get links array
  const colors = new Map<string, string>() // liquidity provider color
  const linksWithDifferentShareRate =
    tokenRoutes?.map((link) => {
      if (!colors.has(link.liquidityProvider)) {
        colors.set(
          link.liquidityProvider,
          palette[colors.size % palette.length],
        )
      }

      const poolFee = (link.poolFee || 0) * 100
      const lowestDisplayedFee = 1e-4

      return {
        source: link.tokenFrom.address,
        target: link.tokenTo.address,
        value: link.share,
        poolName: `${link.liquidityProvider}${poolFee ? (poolFee < lowestDisplayedFee ? ` <${lowestDisplayedFee}%` : ` ${Number.parseFloat(poolFee.toFixed(4))}%`) : ''}`,
        sourceName: link.tokenFrom.symbol,
        targetName: link.tokenTo.symbol,
        liquidityProvider: link.liquidityProvider,
        color: colors.get(link.liquidityProvider),
      }
    }) ?? []

  // normalize share for links in tree
  const tokens = new Map<string, { share: number; height: number }>()
  let currHeight = 1
  const normalizedLinkData = linksWithDifferentShareRate.map((link) => {
    let fromShare = tokens.get(link.source)

    if (!fromShare) {
      tokens.set(link.source, { share: 1, height: 1 })
      fromShare = { share: 1, height: 1 }
    }

    const normalizedShare = fromShare.share * link.value
    currHeight = Math.max(currHeight, fromShare.height + 1)

    tokens.set(link.target, {
      share: (tokens.get(link.target)?.share ?? 0) + normalizedShare,
      height: currHeight,
    })

    const newValue = Math.round(normalizedShare * 10000) / 100

    return {
      ...link,
      value: newValue,
    }
  })

  // generating extra nodes for data aligning and colors to make sure it doesn't change
  const linkDataWithInvisibleNodes =
    normalizedLinkData.flatMap((edge, index) => {
      const { source, target } = edge
      const fromTokenAddress = tokens.get(source.toString())
      const toTokenAddress = tokens.get(target.toString())
      const hoverId = edge.source + edge.target + edge.value + index

      if (!toTokenAddress || !fromTokenAddress) {
        return [{ ...edge }]
      }

      const diff = toTokenAddress?.height - fromTokenAddress?.height - 1

      if (!diff) {
        return [{ ...edge }]
      }
      let arr = [
        {
          ...edge,
          source,
          target: `${source.toString()}-${diff}1` as `0x${string}`,
          hoverId,
        },
      ]

      arr = arr.concat(
        [...Array(Math.max(diff - 1, 0))].map((_, i) => ({
          ...edge,
          source:
            `${source.toString()}-${diff.toString()}${(i + 1).toString()}` as `0x${string}`,
          target:
            `${source.toString()}-${diff.toString()}${(i + 2).toString()}` as `0x${string}`,
          hoverId,
        })),
      )

      arr.push({
        ...edge,
        source: arr.at(-1)!.target as `0x${string}`,
        target,
        hoverId,
      })
      return arr
    }) ?? []

  //Get nodes
  const nodesData = [
    ...new Set([
      ...(linkDataWithInvisibleNodes?.flatMap((link) => [
        link.source,
        link.target,
      ]) ?? []),
    ]),
  ].map((node) => ({
    name: node,
    symbol: tokensList.findLast((t) => t.address === node)?.symbol,
  }))

  //max length of the path
  const maxHeight = Array.from(tokens.values()).reduce(
    (max, { height }) => Math.max(max, height),
    0,
  )

  return {
    maxHeight,
    nodes: [...nodesData],
    links: [...linkDataWithInvisibleNodes],
  }
}

export const isNodeInvisible = (nodeName?: string): boolean =>
  nodeName?.includes('-') ?? true

export const getSankeyWidth = (breakpoint: string) => {
  switch (breakpoint) {
    case Breakpoints.XS:
      return SMALL_SCREEN_SANKEY_WIDTH
    case Breakpoints.SM:
      return SMALL_SCREEN_SANKEY_WIDTH
    case Breakpoints.MD:
      return SMALL_SCREEN_SANKEY_WIDTH
    case Breakpoints.LG:
      return SMALL_SCREEN_SANKEY_WIDTH
    case Breakpoints.XL:
      return DEFAULT_SANKEY_WIDTH
    default:
      return DEFAULT_SANKEY_WIDTH
  }
}

export const getSankeyHeight = (breakpoint: string) => {
  switch (breakpoint) {
    case Breakpoints.XS:
      return MOBILE_SANKEY_HEIGHT
    case Breakpoints.SM:
      return MOBILE_SANKEY_HEIGHT
    case Breakpoints.MD:
      return MOBILE_SANKEY_HEIGHT
    case Breakpoints.LG:
      return SANKEY_HEIGHT
    case Breakpoints.XL:
      return SANKEY_HEIGHT
    default:
      return SANKEY_HEIGHT
  }
}

export const getSankeyNodeWidth = (width: number) =>
  width > SMALL_SCREEN_SANKEY_WIDTH
    ? 70
    : width >= SMALL_SCREEN_SANKEY_WIDTH
      ? 50
      : 30

export const takeSvgScreenShot = async (node: HTMLDivElement | null) => {
  if (!node) return

  return await htmlToImage.toSvg(node, {
    // @ts-expect-error
    fontEmbedCSS: false,
    style: {
      background: '#262626',
    },
  })
}
