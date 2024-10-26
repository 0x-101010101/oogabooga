'use client'
import ApiKeyField from '@/components/api-key-field/api-key-field'
import GetCode from '@/components/get-code/get-code'
import RegisterTweet from '@/components/register-tweet/register-tweet'
import TriggerCronJobs from '@/components/trigger-cron-jobs/trigger-cron-jobs'
import { useOBPersistedStore } from '@/store/persisted-store'

const RewardsForm = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  return (
    <div className="flex flex-col gap-2 justify-start items-start text-left">
      <ApiKeyField />

      {currentApiKey.length > 0 && (
        <>
          <h4 className="text-white font-medium text-[18px] md:text-[20px] w-full mt-8 ">
            Step 1: Get the code
          </h4>
          <GetCode />

          <h4 className="text-white font-medium text-[18px] md:text-[20px] w-full  mt-8  ">
            Step 2: Register tweet
          </h4>
          <RegisterTweet />

          <h4 className="text-white font-medium text-[18px] md:text-[20px] w-full  mt-8  ">
            In case some troubles restart cron task to search for tweets
          </h4>
          <TriggerCronJobs />
        </>
      )}
    </div>
  )
}

export default RewardsForm
