import { type ReactNode, useState } from 'react'
import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import Value from '@/components/swap-settings/tabs/value'
import { usePageSize } from '@/hooks/use-page-size'

type TabProps = {
  isActive: boolean
  tab: TabItem | string
  handleTabClick: (tab: TabItem | string) => void
  measure?: string
  customValueComponent?: ReactNode
  showValue?: boolean
  classes?: string
  nameClasses?: string
}

const Tab = ({
  isActive,
  tab,
  handleTabClick,
  measure,
  customValueComponent,
  showValue,
  classes,
  nameClasses,
}: TabProps) => {
  const [isClicked, setIsClicked] = useState(false)
  const { isTinyMobile } = usePageSize()

  return (
    <div
      className={`${isTinyMobile ? 'px-0' : 'px-4'} py-1 cursor-pointer text-center ${
        isActive ? 'bg-primary' : 'bg-transparent'
      } rounded-md ${isClicked ? ' button-clicked' : ''} ${classes ? classes : ''}`}
      onClick={() => handleTabClick(tab)}
      onMouseDown={() => setIsClicked(true)}
      onMouseUp={() => setIsClicked(false)}
    >
      <p
        className={`text-[10px] ${isActive ? 'text-primary-foreground! font-medium!' : 'text-mainblack-foreground'} ${nameClasses ? nameClasses : ''}`}
      >
        {typeof tab === 'string' ? tab : tab.name}
      </p>

      {showValue && (
        <Value
          isActive={isActive}
          customValueComponent={customValueComponent}
          tab={tab}
          measure={measure}
        />
      )}
    </div>
  )
}

export default Tab
