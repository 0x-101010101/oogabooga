import React from "react";

type SankeyLinkProps = {
  d: string;
  strokeWidth?: number;
  color?: string;
  onMouseOver: (i: number) => void;
  onMouseOut: () => void;
  onMouseMove: (event: React.MouseEvent<SVGPathElement, MouseEvent>) => void;
  index: number;
};

export const SankeyLink = ({
  d,
  color,
  strokeWidth,
  onMouseOver,
  onMouseOut,
  onMouseMove,
  index,
}: SankeyLinkProps) => {
  return (
    <g>
      <path
        d={d}
        stroke={color}
        strokeWidth={
          strokeWidth && strokeWidth > 6 ? strokeWidth - 5 : strokeWidth
        }
        onMouseMove={onMouseMove}
        onMouseOver={() => onMouseOver(index)}
        onMouseOut={onMouseOut}
      />
    </g>
  );
};
