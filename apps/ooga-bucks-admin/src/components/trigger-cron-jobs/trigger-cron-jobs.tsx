import { triggerCronTask } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery } from '@tanstack/react-query'

const TriggerCronJobs = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  const { toast } = useToast()
  const onSuccess = () => {
    toast({
      variant: 'default',
      description: Toast({
        text: 'Successfully triggered cron jobs',
        type: 'success',
      }),
    })
  }

  const { isFetching, refetch } = useQuery({
    queryKey: ['trigger-cron-jobs'],
    queryFn: async () => {
      try {
        await triggerCronTask(currentApiKey)
        onSuccess()
      } catch (e) {
        toast({
          variant: 'default',
          description: Toast({
            headerMessage: (e as { message: string }).message,
            text: 'Error trigger cron jobs',
            type: 'error',
          }),
        })
      }
    },
    enabled: false,
  })

  const triggerCronJobs = async () => {
    refetch()
  }

  return (
    <Button onClick={triggerCronJobs} isLoading={isFetching}>
      Trigger Cron Jobs
    </Button>
  )
}

export default TriggerCronJobs
