'use client'

import ApiKeyField from '@/components/api-key-field/api-key-field'
import Notifications from '@/components/notifications/notifications'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import RewardsForm from '@/components/rewards-form/rewards-form'
import type { TabItem } from '@/lib/types'
import { useState } from 'react'

export const OB_ADMIN_TABS: TabItem[] = [
  { name: 'Ooga Bucks', value: 'ob' },
  { name: 'Notifications', value: 'notifications' },
]

const AdminPage = () => {
  const [currentTab, setCurrentTab] = useState(OB_ADMIN_TABS[0].value)
  return (
    <>
      <div className="flex flex-row justify-between">
        <ObTabs
          activeTab={currentTab}
          tabs={OB_ADMIN_TABS}
          handleTabChange={setCurrentTab}
          containerClasses="border-none bg-black w-fit-content"
          buttonClasses="min-h-[26px] text-[13px] leading-[36px]"
          nameClasses="text-[13px] font-medium leading-[36px]"
        />
        <ApiKeyField />
      </div>
      {currentTab === 'ob' && <RewardsForm />}
      {currentTab === 'notifications' && <Notifications />}
    </>
  )
}

export default AdminPage
