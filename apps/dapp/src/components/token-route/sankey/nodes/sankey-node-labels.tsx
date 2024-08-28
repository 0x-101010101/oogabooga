import React from "react";
import { isNodeInvisible } from "@/components/token-route/sankey/sankey-helpers";
import { NodeDataPoint } from "@/components/token-route/sankey/types";
import { SankeyNodeLabel } from "@/components/token-route/sankey/nodes/sankey-node-label";
import {
  getTextProps,
  isFilledSankeyNode,
} from "@/components/token-route/sankey/nodes/helpers";
import { useTokenIcons } from "@/hooks/use-token-icons";

interface SankeyNodeLabelsProps {
  nodes: NodeDataPoint[];
  sankeyWidth: number;
}

export const SankeyNodeLabels = ({
  nodes,
  sankeyWidth,
}: SankeyNodeLabelsProps) => {
  const { data } = useTokenIcons();
  return (
    <g>
      {nodes.map((node) => {
        if (!isFilledSankeyNode(node) || isNodeInvisible(node.name))
          return null;

        //@ts-ignore
        const text = node.symbol ?? "";
        const iconUrl = data?.find(
          (token) => token.symbol.toLowerCase() === text.toLowerCase()
        )?.iconUrl;

        const textProps = getTextProps(node, !!iconUrl);

        return (
          <SankeyNodeLabel
            {...textProps}
            text={text}
            key={node.name}
            iconUrl={iconUrl}
            sankeyWidth={sankeyWidth}
          />
        );
      })}
    </g>
  );
};
