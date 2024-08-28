import { SankeyLink } from "d3-sankey";
import { Link } from "@/components/token-route/sankey/types";
import LegendItem from "@/components/token-route/sankey/legend/legend-item";

type LegendProps = {
  links: SankeyLink<Node, Link>[];
  setActiveIndexes: (indexes: number[]) => void;
  setIsLegendHovered(value: boolean): void;
  handleMouseOver: (legend: string) => void;
};

const Legend = ({
  setActiveIndexes,
  setIsLegendHovered,
  handleMouseOver,
  links,
}: LegendProps) => {
  const handleMouseOut = () => {
    setActiveIndexes([]);
    setIsLegendHovered(false);
  };

  const legends = links
    .map((link) => ({
      liquidityProvider: link.liquidityProvider,
      color: link.color,
    }))
    .filter(
      (current, index, self) =>
        index ===
        self.findIndex(
          (item) => item.liquidityProvider === current.liquidityProvider
        )
    );

  if (!legends || !legends.length) return null;

  return (
    <div className="mt-4 grid grid-cols-4 gap-2 ">
      {legends?.map((legend) => (
        <LegendItem
          key={legend.liquidityProvider}
          legend={legend}
          handleMouseOver={handleMouseOver}
          handleMouseOut={handleMouseOut}
        />
      ))}
    </div>
  );
};

export default Legend;
