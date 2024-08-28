import { SankeyLink as SankeyLinkType, SankeyNode } from "d3-sankey";

export interface Node {
  name: string;
}

export type Link = {
  source: string;
  target: string;
  value: number;
  poolName: string;
  color?: string;
  liquidityProvider: string;
};

export interface SankeyData {
  nodes: Node[];
  links: Link[];
}

export interface GetSankeyGeneratorParams {
  width: number;
  height: number;
}

export type LinkDataPoint = SankeyLinkType<Node, Link>;
export type NodeDataPoint = SankeyNode<Node, Link>;

export type SankeyLegend = {
  source: string;
  target: string;
  poolName: string;
  index: number;
  color: string;
};
