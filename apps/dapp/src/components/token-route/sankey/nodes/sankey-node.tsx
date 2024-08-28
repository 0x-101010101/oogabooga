import React from "react";

interface SankeyNodeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
}

export const SankeyNode = ({ color, ...rectProps }: SankeyNodeProps) => {
  if (
    rectProps.y &&
    rectProps.height &&
    rectProps.height > 0 &&
    rectProps.height < 18
  ) {
    rectProps.y -= 5;
    rectProps.height = 18;
  } else {
    rectProps.y = (rectProps.y ?? 0) - 2.5;
  }

  return <rect {...rectProps} fill={color} rx="3" ry="3" stroke="none" />;
};
