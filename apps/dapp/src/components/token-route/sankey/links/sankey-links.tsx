import React from "react";
import { LinkDataPoint } from "@/components/token-route/sankey/types";
import { getLinkPath } from "@/components/token-route/sankey/links/helpers";
import { SankeyLink } from "@/components/token-route/sankey/links/sankey-link";
import { LINK_HOVER_COLORS } from "@/components/token-route/sankey/constant";

type SankeyLinksProps = {
  links: LinkDataPoint[];
  activeIndexes?: number[];
  setActiveIndexes: (indexes: number[]) => void;
  onMouseMove: (event: React.MouseEvent<SVGPathElement, MouseEvent>) => void;
  handleMouseOver: (i: number) => void;
};

export const SankeyLinks = ({
  links,
  activeIndexes,
  setActiveIndexes,
  handleMouseOver,
  onMouseMove,
}: SankeyLinksProps) => {
  return (
    <g fill="none" cursor="crosshair">
      {links.map((link, i) => {
        const d = getLinkPath(link);

        if (!d) return null;

        const strokeWidth = Math.max(1, link.width || 0);

        const { source, target } = link;
        // @ts-ignore
        const key = source.name + i + target.name + i;

        return (
          <SankeyLink
            key={key}
            d={d}
            color={
              activeIndexes?.includes(i)
                ? //@ts-ignore
                  LINK_HOVER_COLORS[link.color]
                : //@ts-ignore
                  link.color
            }
            strokeWidth={strokeWidth}
            onMouseOver={handleMouseOver}
            index={i}
            onMouseOut={() => {
              setActiveIndexes([]);
            }}
            onMouseMove={onMouseMove}
          />
        );
      })}
    </g>
  );
};
