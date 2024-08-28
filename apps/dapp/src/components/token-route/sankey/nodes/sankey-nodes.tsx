import React from "react";
import { Node } from "@/components/token-route/sankey/types";
import { getNodeCoordinates } from "@/components/token-route/sankey/nodes/helpers";
import { NODE_COLOR } from "@/components/token-route/sankey/constant";
import { SankeyNode } from "@/components/token-route/sankey/nodes/sankey-node";

interface SankeyNodesProps {
  nodes: Node[];
}

export const SankeyNodes = ({ nodes }: SankeyNodesProps) => {
  return (
    <g>
      {nodes.map((node) => {
        const coords = getNodeCoordinates(node);
        return <SankeyNode {...coords} key={node.name} color={NODE_COLOR} />;
      })}
    </g>
  );
};
