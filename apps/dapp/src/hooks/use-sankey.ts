import { useEffect, useMemo, useState } from "react";
import { Link, Node, SankeyData } from "@/components/token-route/sankey/types";
import {
  getSankeyData,
  getSankeyGenerator,
} from "@/components/token-route/sankey/sankey-helpers";
import { SankeyLink, SankeyNode } from "d3-sankey";
import { useOBStore } from "@/store/store";

type UseSankeyProps = {
  width: number;
  height: number;
};

type UseSankeyResult = {
  nodes: SankeyNode<Node, Link>[] | undefined;
  links: SankeyLink<Node, Link>[] | undefined;
};

export const useSankey = ({
  width,
  height,
}: UseSankeyProps): UseSankeyResult => {
  const routeData = useOBStore.use.routeData();
  const setMaxPathLength = useOBStore.use.setMaxPathLength();

  const [data, setData] = useState<SankeyData | null>(null);

  useEffect(() => {
    const sankeyData = getSankeyData(routeData);
    setData(sankeyData);
    setMaxPathLength(sankeyData.maxHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeData]);

  const sankeyGenerator = useMemo(
    () => getSankeyGenerator({ width, height }),
    [width, height]
  );

  const { nodes, links } = useMemo(() => {
    if (!data || !data.links.length || !data.nodes.length)
      return { nodes: undefined, links: undefined };
    return sankeyGenerator(data);
  }, [data, sankeyGenerator]);

  return { nodes, links };
};
