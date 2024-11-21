import { postTweet } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRewardsFormContext } from '@/hooks/use-rewards-form-context'
import { useToast } from '@/hooks/use-toast'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Controller } from 'react-hook-form'

const RegisterTweet = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  const rewardsForm = useRewardsFormContext()

  const { toast } = useToast()

  const [isFocused, setIsFocused] = useState(false)

  const code = rewardsForm.watch('code')
  const tweetLink = rewardsForm.watch('tweetLink')

  const tweetId = useMemo(
    () => tweetLink.match(/status\/(\d+)/)?.[1] || '',
    [tweetLink],
  )

  const onSuccess = () => {
    toast({
      variant: 'default',
      description: Toast({
        text: 'Successfully fetched the code',
        type: 'success',
      }),
    })
  }

  const { isFetching, refetch } = useQuery({
    queryKey: ['register-tweet'],
    queryFn: async () => {
      try {
        const result = await postTweet(currentApiKey, code, tweetId)
        onSuccess()
        return result
      } catch (e) {
        toast({
          variant: 'default',
          description: Toast({
            headerMessage: (e as { message: string }).message,
            text: 'Error during tweet registration',
            type: 'error',
          }),
        })
      }
    },
    enabled: false,
  })

  const registerTweet = async () => {
    refetch()
    rewardsForm.setValue('tweetLink', '')
  }

  return (
    <div className="flex flex-row gap-2">
      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden bg-[#404040] w-[300px]`}
      >
        <Controller
          name="code"
          control={rewardsForm.control}
          render={({ field }) => {
            return (
              <Input
                {...field}
                className="rounded-l-none w-[300px] bg-[#404040] border-0"
                placeholder="Code"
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
          name="tweetLink"
          control={rewardsForm.control}
          render={({ field }) => {
            return (
              <Input
                {...field}
                placeholder="Tweet Link"
                className="rounded-l-none w-[300px] bg-[#404040] border-0"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            )
          }}
        />
      </div>
      <Button
        onClick={registerTweet}
        disabled={!code || !tweetLink}
        isLoading={isFetching}
      >
        Register Tweet
      </Button>
    </div>
  )
}

export default RegisterTweet
