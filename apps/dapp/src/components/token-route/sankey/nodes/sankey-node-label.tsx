import React from "react";
import {
  MOBILE_SANKEY_WIDTH,
  SMALL_SCREEN_SANKEY_WIDTH,
} from "@/components/token-route/sankey/constant";
import TokenIcon from "@/components/token-route/sankey/tooltip/token-icon";

interface SankeyNodeLabelProps {
  x: number;
  y: number;
  dy: string;
  text: string;
  height: number;
  iconUrl?: string;
  sankeyWidth: number;
}

export const SankeyNodeLabel = ({
  text,
  iconUrl,
  sankeyWidth,
  ...textProps
}: SankeyNodeLabelProps) => {
  const isMobile = sankeyWidth === MOBILE_SANKEY_WIDTH;
  const isSmallScreen = sankeyWidth === SMALL_SCREEN_SANKEY_WIDTH;

  const isLargeIcon = textProps.height > 18;
  const iconSize = isLargeIcon ? 16 : 12;

  let imgOffsetX = textProps.x;

  let iconOffsetY = isLargeIcon ? -2 : 0;

  let textOffsetX;
  let textOffsetY = 0;

  const label = text.length > 8 ? text.slice(0, 8) + "..." : text;

  if (text.length <= 2) {
    textOffsetX = 7;
  } else if (text.length <= 3) {
    textOffsetX = 11;
  } else if (text.length <= 4) {
    textOffsetX = 12;
  } else {
    textOffsetX = 13;
  }

  if (isMobile) {
    if (textProps.height <= 30) {
      if (iconSize === 16) {
        imgOffsetX -= 5;
        iconOffsetY -= 2;
      } else {
        imgOffsetX -= 4;
        iconOffsetY += 1;
      }
    } else {
      if (iconSize === 16) {
        imgOffsetX -= 5;
      } else {
        imgOffsetX -= 4;
      }
    }
  } else if (isSmallScreen) {
    imgOffsetX -= 5;
    iconOffsetY -= 8;

    if (!(isSmallScreen && textProps.height < 50)) {
      textOffsetY = 9;
    }

    if (text.length <= 2) {
      textOffsetX -= 4;
    } else if (text.length <= 3) {
      textOffsetX -= 8;
    } else if (text.length <= 4) {
      textOffsetX -= 8;
    } else {
      textOffsetX -= 9;
    }
  } else if (text.length <= 3) {
    imgOffsetX -= 20;
  } else if (text.length <= 4) {
    imgOffsetX -= 22;
  } else if (text.length > 8) {
    imgOffsetX -= 29;
  } else {
    imgOffsetX -= 25;
  }

  return (
    <>
      {!(isSmallScreen && textProps.height < 50) && (
        <TokenIcon
          url={iconUrl}
          width={iconSize}
          height={iconSize}
          x={imgOffsetX}
          y={textProps.y + iconOffsetY}
        />
      )}

      {!isMobile && (
        <text
          {...textProps}
          y={textProps.y + textOffsetY}
          x={textProps.x + textOffsetX}
          fill="#FFF"
          fontSize={`${text.length > 5 ? 8 : 10}px`}
        >
          {label}
        </text>
      )}
    </>
  );
};
