import {
  Link,
  LinkDataPoint,
  Node,
} from "@/components/token-route/sankey/types";
import { sankeyLinkHorizontal } from "d3-sankey";
import { isNodeInvisible } from "@/components/token-route/sankey/sankey-helpers";

export const getLinkPath = (link: LinkDataPoint) => {
  const sankeyPathGenerator = sankeyLinkHorizontal<Node, Link>();
  const generatedPath = sankeyPathGenerator(link);

  // @ts-ignore
  if (isNodeInvisible(link.target.name) || isNodeInvisible(link.source.name)) {
    const splitGeneratedPath = generatedPath
      ?.split("M")
      .join(",")
      .split("C")
      .join(",")
      .split(",");

    const sourceCenterX =
      //@ts-ignore
      link.source.x1 - (link.source.x1 - link.source.x0) / 2;
    const targetCenterX =
      //@ts-ignore
      link.target.x1 - (link.target.x1 - link.target.x0) / 2;

    return splitGeneratedPath
      ? `M${sourceCenterX - 1},${splitGeneratedPath[2]}C${splitGeneratedPath[3]},${splitGeneratedPath[4]},${splitGeneratedPath[5]},${splitGeneratedPath[6]},${targetCenterX},${splitGeneratedPath[8]}`
      : "";
  } else {
    return generatedPath;
  }
};
