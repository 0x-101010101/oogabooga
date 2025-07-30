'use client'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getNotificationBanners } from '@/api/ob-api/ob-api'
import type { Notification } from '@/api/ob-api/types'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import {
  DEFAULT_HEADER_MESSAGE,
  MAX_LOADING_DURATION,
} from '@/lib/constants/constants'

const HIDDEN_NOTIFICATION_MESSAGE =
  "We're aware of minor visual bugs affecting the Sankey diagram due to a recent Chrome update. We're actively working on a fix!"

const NotificationBanner = () => {
  const { toast } = useToast()
  const { chainId } = useObConfig()
  const { isMobile } = usePageSize()

  const [currentNotifications, setCurrentNotifications] = useState<
    Notification[]
  >([])

  const { data } = useQuery({
    queryKey: ['notificationBanners', chainId],
    queryFn: () => getNotificationBanners(chainId ?? DEFAULT_CHAIN_ID),
    enabled: !!chainId,
  })

  //biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (data) {
      const newNotifications = data.filter(
        (notification) =>
          !currentNotifications.some((n) => n.id === notification.id),
      )

      if (newNotifications.length) {
        newNotifications.forEach((notification) => {
          if (
            notification.message !== HIDDEN_NOTIFICATION_MESSAGE ||
            !isMobile
          ) {
            toast({
              description: Toast({
                type: 'notification',
                headerMessage: notification.header ?? DEFAULT_HEADER_MESSAGE,
                text: notification.message,
              }),
              duration: MAX_LOADING_DURATION,
            })
          }
        })

        setCurrentNotifications((prevNotifications) => [
          ...prevNotifications,
          ...newNotifications,
        ])
      }
    }
  }, [data])

  return null
}

export default NotificationBanner
