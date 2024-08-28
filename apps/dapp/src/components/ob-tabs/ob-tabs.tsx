import React, { useEffect, useState } from "react";
import Tab from "@/components/swap-settings/tabs/tab";
import { TabItem } from "@/components/swap-settings/tabs/settings-tabs";

type ObTabsProps = {
  tabs: TabItem[];
  activeTab?: string;
  handleTabChange?: (tab: string) => void;
  containerClasses?: string;
  buttonClasses?: string;
  nameClasses?: string;
};

const ObTabs = ({
  tabs,
  activeTab,
  handleTabChange,
  containerClasses,
  buttonClasses,
  nameClasses,
}: ObTabsProps) => {
  const [currentTab, setCurrentTab] = useState<string>(
    activeTab ?? tabs[0].value
  );

  const handleTabClick = (tab: TabItem | string) => {
    if (typeof tab === "string") return;

    handleTabChange && handleTabChange(tab.value);
    setCurrentTab(tab.value);
  };

  useEffect(() => {
    if (activeTab) {
      setCurrentTab(activeTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <div
      className={`grid grid-cols-3} border p-1 rounded-lg flex flex-row gap-2 ${containerClasses}`}
      style={{ gridTemplateColumns: `repeat(3, 1fr)` }}
    >
      {tabs.map((tab, index) => (
        <Tab
          key={index}
          tab={tab}
          handleTabClick={handleTabClick}
          isActive={tab.value === currentTab}
          classes={buttonClasses}
          nameClasses={nameClasses}
        />
      ))}
    </div>
  );
};

export default ObTabs;
