import { sankeyLinkHorizontal } from 'd3-sankey'
import { isNodeInvisible } from '@/components/token-route/sankey/sankey-helpers'
import type {
  Link,
  LinkDataPoint,
  Node,
} from '@/components/token-route/sankey/types'

// Constants for link path calculation
const CURVE_FACTORS = {
  INVISIBLE_NODES: 0.25,
  VISIBLE_NODES: 0.1,
} as const

const NODE_CENTER_DIVISOR = 2
const INVISIBLE_NODE_OFFSET = 2

// Path splitting constants
const PATH_DELIMITERS = {
  MOVE: 'M',
  CURVE: 'C',
  SEPARATOR: ',',
} as const

// Path coordinate indices after splitting
const PATH_INDICES = {
  Y_START: 2,
  Y_CONTROL_1: 4,
  Y_CONTROL_2: 6,
  Y_END: 8,
} as const

export const getLinkPath = (link: LinkDataPoint) => {
  const sankeyPathGenerator = sankeyLinkHorizontal<Node, Link>()
  const generatedPath = sankeyPathGenerator(link)

  if (!generatedPath) return ''

  const splitGeneratedPath = generatedPath
    .split(PATH_DELIMITERS.MOVE)
    .join(PATH_DELIMITERS.SEPARATOR)
    .split(PATH_DELIMITERS.CURVE)
    .join(PATH_DELIMITERS.SEPARATOR)
    .split(PATH_DELIMITERS.SEPARATOR)

  const sourceCenterX =
    //@ts-expect-error
    link.source.x1 - (link.source.x1 - link.source.x0) / NODE_CENTER_DIVISOR
  const targetCenterX =
    //@ts-expect-error
    link.target.x1 - (link.target.x1 - link.target.x0) / NODE_CENTER_DIVISOR

  const hasInvisibleNodes =
    //@ts-expect-error
    isNodeInvisible(link.target.name) || isNodeInvisible(link.source.name)

  const curveFactor = hasInvisibleNodes
    ? CURVE_FACTORS.INVISIBLE_NODES
    : CURVE_FACTORS.VISIBLE_NODES
  const sourceControlX =
    sourceCenterX + (targetCenterX - sourceCenterX) * curveFactor
  const targetControlX =
    sourceCenterX + (targetCenterX - sourceCenterX) * (1 - curveFactor)

  if (hasInvisibleNodes) {
    return `M${sourceCenterX - INVISIBLE_NODE_OFFSET},${splitGeneratedPath[PATH_INDICES.Y_START]}C${sourceControlX},${splitGeneratedPath[PATH_INDICES.Y_CONTROL_1]},${targetControlX},${splitGeneratedPath[PATH_INDICES.Y_CONTROL_2]},${targetCenterX + INVISIBLE_NODE_OFFSET},${splitGeneratedPath[PATH_INDICES.Y_END]}`
  } else {
    return `M${sourceCenterX},${splitGeneratedPath[PATH_INDICES.Y_START]}C${sourceControlX},${splitGeneratedPath[PATH_INDICES.Y_CONTROL_1]},${targetControlX},${splitGeneratedPath[PATH_INDICES.Y_CONTROL_2]},${targetCenterX},${splitGeneratedPath[PATH_INDICES.Y_END]}`
  }
}
