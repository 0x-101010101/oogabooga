import { deleteNotification, getNotificationsList } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useOBPersistedStore } from '@/store/persisted-store'
import ObLoader from '@oogabooga/dapp/src/components/ob-loader/ob-loader'
import { useQuery, useQueryClient } from '@tanstack/react-query'

const NotificationsList = () => {
  const currentApiKey = useOBPersistedStore.use.apiKey()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data, isLoading } = useQuery({
    queryKey: ['getNotifications'],
    queryFn: () => getNotificationsList(),
  })

  const onDelete = (id: number) => {
    deleteNotification(currentApiKey, id).then(() => {
      queryClient.invalidateQueries({ queryKey: ['getNotifications'] })
      toast({
        variant: 'default',
        description: Toast({
          text: 'Successfully created the notification',
          type: 'success',
        }),
      })
    })
  }

  return (
    <div className="mt-2">
      {isLoading ? (
        <div className="flex flex-row w-full h-full justify-center items-center">
          <ObLoader />
        </div>
      ) : (
        <div className="flex flex-col w-full">
          <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium mb-2">
            <div className="h-[20px] flex-1">Id</div>
            <div className="h-[20px] flex-1 text-right">Header</div>
            <div className="h-[20px] flex-1 text-right">Message</div>
            <div className="h-[20px] flex-1 text-right">Action</div>
          </div>
          {data?.map((item) => (
            <div
              key={item.id}
              className="text-[14px] flex  flex-row items-center justify-between mb-4"
            >
              <div className="flex-1">{item.id}</div>
              <div className="flex-1 text-right">{item.header}</div>
              <div className="flex-1 text-right">{item.message}</div>
              <div className="flex-1 text-right">
                <Button size="sm" onClick={() => onDelete(item.id)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default NotificationsList
