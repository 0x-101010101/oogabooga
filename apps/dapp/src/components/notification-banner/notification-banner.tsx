'use client'
import { getNotificationBanners } from '@/api/ob-api/ob-api'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { MAX_LOADING_DURATION } from '@/lib/constants'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

const DEFAULT_HEADER_MESSAGE = 'Notification'

const NotificationBanner = () => {
  const { toast } = useToast()

  const notificationBanners = useOBPersistedStore.use.notificationBanners()
  const updateNotificationBanners =
    useOBPersistedStore.use.updateNotificationBanners()
  const setNotificationBannerVisible =
    useOBPersistedStore.use.setNotificationBannerVisible()

  const { data } = useQuery({
    queryKey: ['notificationBanners'],
    queryFn: getNotificationBanners,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!data) return

    updateNotificationBanners(
      data.map((banner) => ({ ...banner, visible: true })),
    )
  }, [data])

  const firstVisibleBanner = notificationBanners.find(
    (notificationBanner) => notificationBanner.visible,
  )

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (firstVisibleBanner) {
      toast({
        description: Toast({
          type: 'notification',
          headerMessage: firstVisibleBanner.header ?? DEFAULT_HEADER_MESSAGE,
          text: firstVisibleBanner.message,
        }),
        duration: MAX_LOADING_DURATION,
        onClose: () => {
          setNotificationBannerVisible(firstVisibleBanner.message, false)
        },
      })
    }
  }, [firstVisibleBanner])

  return <></>
}

export default NotificationBanner
