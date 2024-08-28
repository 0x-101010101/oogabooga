"use client";

import { ReactNode, useState } from "react";
import Tab from "@/components/swap-settings/tabs/tab";

const CUSTOM_TAB_VALUE: string = "Custom";

export type TabItem = {
  name: string;
  value: string;
};

type SettingsTabsProps = {
  tabs: TabItem[];
  measure: string;
  handleChange: (value: string) => void;
  customField?: ReactNode;
  defaultValue?: string;
  columns?: number;
};

const SettingsTabs = ({
  tabs,
  measure,
  handleChange,
  customField,
  defaultValue,
  columns = 3,
}: SettingsTabsProps) => {
  const defaultActiveTab = defaultValue
    ? tabs.some((tab) => tab.value === defaultValue)
      ? defaultValue
      : CUSTOM_TAB_VALUE
    : tabs[0].value;

  const [activeTab, setActiveTab] = useState<string>(defaultActiveTab);

  const handleTabClick = (tab: TabItem | string) => {
    if (typeof tab !== "string") {
      handleChange(tab.value);
      setActiveTab(tab.value);
    } else {
      setActiveTab(CUSTOM_TAB_VALUE);
    }
  };

  return (
    <div>
      <div
        className={`grid grid-cols-${columns} border p-1 rounded-lg flex flex-row gap-2`}
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      >
        {tabs.map((tab, index) => (
          <Tab
            key={index}
            tab={tab}
            handleTabClick={handleTabClick}
            isActive={tab.value === activeTab}
            showValue
          />
        ))}
        {customField && (
          <Tab
            key={CUSTOM_TAB_VALUE}
            isActive={activeTab === CUSTOM_TAB_VALUE}
            tab={CUSTOM_TAB_VALUE}
            handleTabClick={handleTabClick}
            measure={measure}
            customValueComponent={customField}
            showValue
          />
        )}
      </div>
    </div>
  );
};

export default SettingsTabs;
