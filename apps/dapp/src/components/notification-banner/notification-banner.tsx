'use client'
import type { NotificationBannerType } from '@/lib/types'
import { getNotificationBannerBg } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import React, { useEffect, useState } from 'react'

const currentNotificationBanners: NotificationBannerType[] = [
  {
    visible: true,
    type: 'warning',
    message:
      'The official wBTC address has been updated and reflected on Ooga Booga’s token list',
  },
]

const NotificationBanner = () => {
  const notificationBanners = useOBPersistedStore.use.notificationBanners()
  const updateNotificationBanners =
    useOBPersistedStore.use.updateNotificationBanners()
  const setNotificationBannerVisible =
    useOBPersistedStore.use.setNotificationBannerVisible()
  const [animationClass, setAnimationClass] = useState('')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    updateNotificationBanners(currentNotificationBanners)
  }, [currentNotificationBanners])

  const firstVisibleBanner = notificationBanners.find(
    (notificationBanner) => notificationBanner.visible,
  )

  const handleClose = (message: string) => {
    setAnimationClass('banner-slide-up')
    setTimeout(() => {
      setNotificationBannerVisible(message, false)
      setAnimationClass('banner-slide-down')
    }, 500)
  }

  return (
    <>
      {firstVisibleBanner && (
        <div
          key={firstVisibleBanner.message}
          className={`banner p-2 ${getNotificationBannerBg(firstVisibleBanner.type)} flex justify-between items-center border-b border-b-gray-[#404040] px-[14px] ${animationClass}`}
        >
          <div>
            <p className="text-white font-bold">{firstVisibleBanner.header}</p>
            <p className="text-[12px] text-white">
              {firstVisibleBanner.message}
            </p>
          </div>

          <button
            onClick={() => handleClose(firstVisibleBanner.message)}
            className="text-white leading-3"
          >
            x
          </button>
        </div>
      )}
    </>
  )
}

export default NotificationBanner
