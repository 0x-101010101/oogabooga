import type { TimeUnit } from '@oogabooga/indexer/types'
import { useEffect, useState } from 'react'
import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import Tab from '@/components/swap-settings/tabs/tab'

type ObTabsProps = {
  tabs: TabItem[]
  activeTab?: string
  handleTabChange?: (tab: TimeUnit) => void
  containerClasses?: string
  buttonClasses?: string
  nameClasses?: string
}

const ObTabs = ({
  tabs,
  activeTab,
  handleTabChange,
  containerClasses,
  buttonClasses,
  nameClasses,
}: ObTabsProps) => {
  const [currentTab, setCurrentTab] = useState<string>(
    activeTab ?? tabs[0].value,
  )

  const handleTabClick = (tab: TabItem | string) => {
    if (typeof tab === 'string') return

    handleTabChange?.(tab.value as TimeUnit)
    setCurrentTab(tab.value)
  }

  useEffect(() => {
    if (activeTab) {
      setCurrentTab(activeTab)
    }
  }, [activeTab])

  const cols = tabs.length

  return (
    <div className="flex justify-between">
      <div
        className={`grid grid-cols-${cols} border p-1 rounded-lg flex-row gap-2 ${containerClasses}`}
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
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
    </div>
  )
}

export default ObTabs
