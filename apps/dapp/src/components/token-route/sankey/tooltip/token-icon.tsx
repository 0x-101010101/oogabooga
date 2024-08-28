import React from "react";
import { logger } from "@/lib/pino";
import { useQuery } from "@tanstack/react-query";
import { convertBlobToDataURL } from "@/lib/utils";

type TokenIconProps = {
  url: string | undefined;
  width: number;
  height: number;
  x: number;
  y: number;
};

const fetchImageData = async (url: string): Promise<string> => {
  const response = await fetch(url);
  const blob = await response.blob();
  return convertBlobToDataURL(blob);
};

const TokenIcon = ({ url, width, height, y, x }: TokenIconProps) => {
  const { data, error } = useQuery({
    queryKey: [`fetchImage${url}`],
    queryFn: () => fetchImageData(url!),
    enabled: !!url,
  });

  const clipPathId = `clip-circle-${x}-${y}`;

  if (error) logger.error("Error fetching and converting image:", error);

  return (
    <>
      {data ? (
        <>
          <defs>
            <clipPath id={clipPathId}>
              <circle cx={x + width / 2} cy={y + width / 2} r={width / 2} />
            </clipPath>
          </defs>
          <image
            href={data}
            width={width}
            height={height}
            x={x}
            y={y}
            clipPath={`url(#${clipPathId})`}
            preserveAspectRatio="none"
          />
        </>
      ) : null}
    </>
  );
};

export default TokenIcon;
