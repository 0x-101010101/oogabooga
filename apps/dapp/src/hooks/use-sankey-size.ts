import { usePageSize } from "@/hooks/use-page-size";
import { useOBStore } from "@/store/store";
import { useMemo } from "react";
import {
  getSankeyHeight,
  getSankeyWidth,
} from "@/components/token-route/sankey/sankey-helpers";
import { MAX_TOKEN_PATH_LENGTH } from "@/components/token-route/constant";

export const useSankeySize = () => {
  const { breakpoint } = usePageSize();

  const maxPathLength = useOBStore.use.maxPathLength();

  const bpWidth = getSankeyWidth(breakpoint);
  const width = useMemo(
    () =>
      maxPathLength > MAX_TOKEN_PATH_LENGTH ? maxPathLength * 100 : bpWidth,
    [maxPathLength, bpWidth]
  );

  const height = getSankeyHeight(breakpoint);

  return { width, height, breakpoint };
};
