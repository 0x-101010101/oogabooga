import { sankeyLinkHorizontal } from 'd3-sankey'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import type {
  Link,
  LinkDataPoint,
  Node,
} from '@/components/token-route/sankey/types'

export const getLinkPath = (link: LinkDataPoint) => {
  const sankeyPathGenerator = sankeyLinkHorizontal<Node, Link>()
  const generatedPath = sankeyPathGenerator(link)

  if (!generatedPath) return ''

  const splitGeneratedPath = generatedPath
    .split('M')
    .join(',')
    .split('C')
    .join(',')
    .split(',')

  const sourceCenterX =
    //@ts-ignore
    link.source.x1 - (link.source.x1 - link.source.x0) / 2
  const targetCenterX =
    //@ts-ignore
    link.target.x1 - (link.target.x1 - link.target.x0) / 2

  const sourceControlX = sourceCenterX + (targetCenterX - sourceCenterX) * 0.1
  const targetControlX = sourceCenterX + (targetCenterX - sourceCenterX) * 0.9

  //@ts-ignore
  if (isNodeInvisible(link.target.name) || isNodeInvisible(link.source.name)) {
    return `M${sourceCenterX - 1},${splitGeneratedPath[2]}C${sourceControlX},${splitGeneratedPath[4]},${targetControlX},${splitGeneratedPath[6]},${targetCenterX},${splitGeneratedPath[8]}`
  } else {
    return `M${sourceCenterX},${splitGeneratedPath[2]}C${sourceControlX},${splitGeneratedPath[4]},${targetControlX},${splitGeneratedPath[6]},${targetCenterX},${splitGeneratedPath[8]}`
  }
}
