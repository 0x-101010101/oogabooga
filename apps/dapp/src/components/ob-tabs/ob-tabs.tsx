import UpdateTwapHistoryButton from '@/app/strategies/components/orders-tracker/refresh-trades-button'
import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import Tab from '@/components/swap-settings/tabs/tab'
import { useOBPersistedStore } from '@/store/persisted-store'
import type { TimeUnit } from '@oogabooga/indexer/types'
import * as Switch from '@radix-ui/react-switch'
import type {} from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const ToggleUsd = () => {
  const isUsd = useOBPersistedStore.use.isUsd()
  const toggleUsd = useOBPersistedStore.use.toggleShowUsd()

  return (
    <Switch.Root
      className=" w-[40px] h-[20px] rounded-full bg-[#404040] px-1 py-0.5 data-[state=checked]:bg-[#514a2f] hidden lg:flex"
      onCheckedChange={toggleUsd}
      checked={isUsd}
    >
      <Switch.Thumb className="bg-primary block w-[13px] h-[13px] my-0.5 rounded-full shadow-sm transform transition-transform data-[state=checked]:translate-x-5" />
    </Switch.Root>
  )
}

type ObTabsProps = {
  tabs: TabItem[]
  activeTab?: string
  handleTabChange?: (tab: TimeUnit) => void
  containerClasses?: string
  buttonClasses?: string
  nameClasses?: string
  showTwap?: boolean
}

const ObTabs = ({
  tabs,
  activeTab,
  handleTabChange,
  containerClasses,
  buttonClasses,
  nameClasses,
  showTwap = false,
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
      {showTwap && (
        <div className="flex items-center justify-center gap-2">
          <p className="text-xs text-[#787878]">Show USD</p>
          <ToggleUsd />
          <UpdateTwapHistoryButton />
        </div>
      )}
    </div>
  )
}

export default ObTabs
