'use client'

import ApiKeyField from '@/components/api-key-field/api-key-field'
import Notifications from '@/components/notifications/notifications'

// export const OB_ADMIN_TABS: TabItem[] = [
//   { name: 'Ooga Bucks', value: 'ob' },
//   { name: 'Notifications', value: 'notifications' },
// ]

const AdminPage = () => {
  // const [currentTab, setCurrentTab] = useState(OB_ADMIN_TABS[0].value)
  return (
    <>
      <div className="flex flex-row justify-end">
        {/*<ObTabs*/}
        {/*  activeTab={currentTab}*/}
        {/*  tabs={OB_ADMIN_TABS}*/}
        {/*  handleTabChange={setCurrentTab}*/}
        {/*  containerClasses="border-none bg-black w-fit-content"*/}
        {/*  buttonClasses="min-h-[26px] text-[13px] leading-[36px]"*/}
        {/*  nameClasses="text-[13px] font-medium leading-[36px]"*/}
        {/*/>*/}
        <ApiKeyField />
        {/*<p>sd//</p>*/}
      </div>
      <Notifications />
    </>
  )
}

export default AdminPage
