import { useEffect, useState } from "react";
import { DEFAULT_TOKEN_ICON } from "@/components/token-route/constant";

type UseSwgImageUrlProps = {
  url?: string;
};

export const useSvgImageUrl = ({ url }: UseSwgImageUrlProps) => {
  const [imgSrc, setImgSrc] = useState(url ? url : DEFAULT_TOKEN_ICON);

  const handleError = () => {
    setImgSrc(DEFAULT_TOKEN_ICON);
  };

  useEffect(() => {
    if (url) {
      setImgSrc(url);
    }
  }, [url]);

  return { imgSrc, setImgSrc, handleError };
};
