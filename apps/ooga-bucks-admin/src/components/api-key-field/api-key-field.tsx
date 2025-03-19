import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRewardsFormContext } from '@/hooks/use-rewards-form-context'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'

const ApiKeyField = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  const setApiKey = useOBPersistedStore.use.setApiKey()

  const [isFocused, setIsFocused] = useState(false)
  const rewardsForm = useRewardsFormContext()

  const apiKey = rewardsForm.watch('apiKey')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    rewardsForm.setValue('apiKey', currentApiKey)
  }, [currentApiKey])

  const saveApiKey = () => {
    setApiKey(apiKey)
  }
  return (
    <div className="flex flex-row gap-2">
      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden bg-[#404040] w-[300px]`}
      >
        <Controller
          name="apiKey"
          control={rewardsForm.control}
          render={({ field }) => {
            return (
              <Input
                {...field}
                placeholder="Enter api key"
                className="rounded-l-none w-[300px] bg-[#404040] border-0"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            )
          }}
        />
      </div>
      <Button
        onClick={saveApiKey}
        variant={currentApiKey === apiKey ? 'ghost' : 'default'}
        disabled={currentApiKey === apiKey}
      >
        {currentApiKey === apiKey ? 'Saved' : 'Save'}
      </Button>
    </div>
  )
}

export default ApiKeyField
