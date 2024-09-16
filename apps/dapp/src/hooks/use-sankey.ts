import { SANKEY_PALETTES } from '@/components/token-route/color-settings/palette'
import {
  getSankeyData,
  getSankeyGenerator,
} from '@/components/token-route/sankey/sankey-helpers'
import type {
  Link,
  Node,
  SankeyData,
} from '@/components/token-route/sankey/types'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import type { SankeyLink, SankeyNode } from 'd3-sankey'
import { useEffect, useMemo, useState } from 'react'

type UseSankeyProps = {
  width: number
  height: number
}

type UseSankeyResult = {
  nodes: SankeyNode<Node, Link>[] | undefined
  links: SankeyLink<Node, Link>[] | undefined
}

export const useSankey = ({
  width,
  height,
}: UseSankeyProps): UseSankeyResult => {
  const routeData = useOBStore.use.routeData()
  const setMaxPathLength = useOBStore.use.setMaxPathLength()
  const palette = useOBPersistedStore.use.sankeyPalette()

  const [data, setData] = useState<SankeyData | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const sankeyData = getSankeyData(routeData, SANKEY_PALETTES[palette])
    setData(sankeyData)
    setMaxPathLength(sankeyData.maxHeight)
  }, [routeData, palette])

  const sankeyGenerator = useMemo(
    () => getSankeyGenerator({ width, height }),
    [width, height],
  )

  const { nodes, links } = useMemo(() => {
    if (!data || !data.links.length || !data.nodes.length)
      return { nodes: undefined, links: undefined }
    return sankeyGenerator(data)
  }, [data, sankeyGenerator])

  return { nodes, links }
}
