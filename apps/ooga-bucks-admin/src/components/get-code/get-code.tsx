import { fetchCode } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import CopyLabel from '@/copy-label/copy-label'
import { useRewardsFormContext } from '@/hooks/use-rewards-form-context'
import { useToast } from '@/hooks/use-toast'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Button } from '../ui/button'

const GetCode = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  const rewardsForm = useRewardsFormContext()
  const { toast } = useToast()

  const onSuccess = (code: string) => {
    const formattedText = `Congratulations!\n\nThanks for your post about Ooga Booga!\n\nYou are eligible for 6.9 Ooga Bucks.\n\nUse this code to access your Ooga Bucks through the link in our bio!\n\n${code}`

    navigator.clipboard.writeText(data ? formattedText : '')
    toast({
      variant: 'default',
      description: Toast({
        text: 'Successfully copied the code',
        type: 'success',
      }),
    })
  }

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['code'],
    queryFn: async () => {
      try {
        const result = await fetchCode(currentApiKey)
        onSuccess(result)
        return result
      } catch (e) {
        toast({
          variant: 'default',
          description: Toast({
            headerMessage: (e as { message: string }).message,
            text: 'Error fetching the code',
            type: 'error',
          }),
        })
      }
    },
    enabled: false,
  })
  const formattedText = `Congratulations!\n\nThanks for your post about Ooga Booga!\n\nYou are eligible for 6.9 Ooga Bucks.\n\nUse this code to access your Ooga Bucks through the link in our bio!\n\n${data}`

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (data) {
      rewardsForm.setValue('code', data)
    }
  }, [data])

  const getCode = async () => {
    await refetch()
  }

  return (
    <div className="flex flex-row gap-4 items-end">
      <Button className="w-[150px]" onClick={getCode} isLoading={isFetching}>
        Get the code
      </Button>
      <div>
        <CopyLabel
          containerClasses="rounded-lg h-[40px] leading-[40px] border border-border px-[14px] w-fit"
          contentToCopy={data ? formattedText : ''}
          copyButtonText="Copy"
          labelText={data ? data : ''}
          labelTextClasses="text-[13px] normal"
          isSeparated
        />
      </div>
    </div>
  )
}

export default GetCode
