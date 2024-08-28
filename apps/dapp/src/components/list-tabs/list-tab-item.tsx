import React from "react";
import { TabItem } from "@/components/swap-settings/tabs/settings-tabs";

type ListTabItemProps = {
  tab: TabItem;
  stepName: number;
  isActive: boolean;
  onClick: (value: string) => void;
};

const ListTabItem = ({
  tab,
  stepName,
  isActive,
  onClick,
}: ListTabItemProps) => {
  return (
    <div
      className={`${isActive ? "" : "opacity-60"} flex flex-row items-center gap-2 cursor-pointer py-[12px]`}
      onClick={() => onClick(tab.value)}
    >
      <div className="bg-[#404040] w-[20px] h-[20px] rounded-[20px] text-center leading-[20px] text-[10px] font-medium">
        {stepName}
      </div>
      <p className="text-[13px] font-medium	">{tab.name}</p>
    </div>
  );
};

export default ListTabItem;
