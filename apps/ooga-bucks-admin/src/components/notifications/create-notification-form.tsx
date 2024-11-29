import { createNotification } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRewardsFormContext } from '@/hooks/use-rewards-form-context'
import { useToast } from '@/hooks/use-toast'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller } from 'react-hook-form'

const CreateNotificationForm = () => {
  const queryClient = useQueryClient()
  const currentApiKey = useOBPersistedStore.use.apiKey()

  const rewardsForm = useRewardsFormContext()

  const { toast } = useToast()

  const [isFocused, setIsFocused] = useState(false)

  const message = rewardsForm.watch('message')
  const header = rewardsForm.watch('header')

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['getNotifications'] })
    toast({
      variant: 'default',
      description: Toast({
        text: 'Successfully created the notification',
        type: 'success',
      }),
    })
  }

  const { isFetching, refetch } = useQuery({
    queryKey: ['createNotification'],
    queryFn: async () => {
      try {
        const result = await createNotification(currentApiKey, header, message)
        onSuccess()
        return result
      } catch (e) {
        toast({
          variant: 'default',
          description: Toast({
            headerMessage: (e as { message: string }).message,
            text: 'Error during creating notification',
            type: 'error',
          }),
        })
      }
    },
    enabled: false,
  })

  const onCreate = async () => {
    refetch()
  }

  return (
    <div className="flex flex-row gap-2 my-2">
      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden bg-[#404040] w-[300px]`}
      >
        <Controller
          name="header"
          control={rewardsForm.control}
          render={({ field }) => {
            return (
              <Input
                {...field}
                className="rounded-l-none w-[300px] bg-[#404040] border-0"
                placeholder="Header"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            )
          }}
        />
      </div>
      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden bg-[#404040] w-[300px]`}
      >
        <Controller
          name="message"
          control={rewardsForm.control}
          render={({ field }) => {
            return (
              <Input
                {...field}
                placeholder="Message"
                className="rounded-l-none w-[300px] bg-[#404040] border-0"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            )
          }}
        />
      </div>
      <Button
        onClick={onCreate}
        disabled={!message || !header}
        isLoading={isFetching}
      >
        Create Notification
      </Button>
    </div>
  )
}

export default CreateNotificationForm
