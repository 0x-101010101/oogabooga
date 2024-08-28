import { NodeDataPoint } from "@/components/token-route/sankey/types";
import { isNodeInvisible } from "@/components/token-route/sankey/sankey-helpers";

export const getNodeCoordinates = (node: NodeDataPoint) => {
  const { x0, x1, y0, y1 } = node;

  const isHiddenNode = isNodeInvisible(node.name);
  const width = x0 !== undefined && x1 !== undefined ? x1 - x0 : undefined;
  const height = y0 !== undefined && y1 !== undefined ? y1 - y0 : undefined;

  if (isHiddenNode) {
    node.x1 = x0;
    node.y1 = y0;
  }

  return {
    x: x0,
    y: y0,
    width: isHiddenNode ? 0 : width,
    height: isHiddenNode ? 0 : (height ?? 0) + 5,
  };
};

export const isFilledSankeyNode = (
  node: NodeDataPoint
): node is Required<NodeDataPoint> => {
  return (
    node.x0 !== undefined &&
    node.x1 !== undefined &&
    node.y0 !== undefined &&
    node.y1 !== undefined
  );
};

const TEXT_ANCHOR = "middle";
export const getTextProps = (
  { x0, x1, y0, y1 }: Required<NodeDataPoint>,
  isIconUrl: boolean
) => {
  const height = y1 - y0;

  const x = (x1 + x0 - (isIconUrl ? 5 : 0)) / 2;
  const y = (y1 + y0 - 10) / 2;

  return {
    height,
    x,
    y,
    textAnchor: TEXT_ANCHOR,
    dy: "10px",
  } as const;
};
