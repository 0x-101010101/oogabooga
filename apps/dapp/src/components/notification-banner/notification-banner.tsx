'use client'
import { getNotificationBanners } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { MAX_LOADING_DURATION } from '@/lib/constants'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

const DEFAULT_HEADER_MESSAGE = 'Notification'

const NotificationBanner = () => {
  const { toast } = useToast()

  const { data } = useQuery({
    queryKey: ['notificationBanners'],
    queryFn: getNotificationBanners,
  })

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (data) {
      data.forEach((notification) => {
        toast({
          description: Toast({
            type: 'notification',
            headerMessage: notification.header ?? DEFAULT_HEADER_MESSAGE,
            text: notification.message,
          }),
          duration: MAX_LOADING_DURATION,
        })
      })
    }
  }, [data])

  return <></>
}

export default NotificationBanner
