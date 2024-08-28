import React from "react";
import { TabItem } from "@/components/swap-settings/tabs/settings-tabs";
import ListTabItem from "./list-tab-item";

type ListTabsProps = {
  tabs: TabItem[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
};

const ListTabs = ({ tabs, activeTab, setActiveTab }: ListTabsProps) => {
  return (
    <div className="flex flex-row justify-between">
      {tabs.map((tab, index) => (
        <ListTabItem
          key={index}
          tab={tab}
          stepName={index + 1}
          isActive={tab.value === activeTab}
          onClick={setActiveTab}
        />
      ))}
    </div>
  );
};

export default ListTabs;
