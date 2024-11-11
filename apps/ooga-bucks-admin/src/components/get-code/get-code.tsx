import { fetchCode } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { CONFIG } from '@/config/env'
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

  const onSuccess = () => {
    toast({
      variant: 'default',
      description: Toast({
        text: 'Successfully registered the tweet',
        type: 'success',
      }),
    })
  }

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['code'],
    queryFn: async () => {
      try {
        const result = await fetchCode(currentApiKey)
        onSuccess()
        return result
      } catch (_e) {
        toast({
          variant: 'default',
          description: Toast({
            text: 'Error getting the code',
            type: 'error',
          }),
        })
      }
    },
    enabled: false,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (data) {
      rewardsForm.setValue('code', data)
    }
  }, [data])

  const getCode = async () => {
    refetch()
  }
  return (
    <div className="flex flex-row gap-4 items-end">
      <Button className="w-[150px]" onClick={getCode} isLoading={isFetching}>
        Get the code
      </Button>
      <div>
        <p>Link is:</p>
        <CopyLabel
          containerClasses="rounded-lg h-[40px] leading-[40px] border border-border px-[14px] w-fit"
          contentToCopy={data ? `${CONFIG.OB_URL}oogabucks/${data}` : ''}
          copyButtonText="Copy"
          labelText={data ? `${CONFIG.OB_URL}oogabucks/${data}` : ''}
          labelTextClasses="text-[13px] normal"
          isSeparated
        />
      </div>
    </div>
  )
}

export default GetCode
