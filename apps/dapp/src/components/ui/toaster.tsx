'use client'

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/toast'
import { useToast } from '@/components/ui/use-toast'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'

export function Toaster() {
  const { toasts, dismiss } = useToast()
  const { isMobile } = usePageSize()

  const isDelegationPopupOpen = useOBStore.use.showDelegationPopup()

  if (isDelegationPopupOpen) return null

  return (
    <ToastProvider swipeDirection="right">
      {toasts.map(({ id, title, description, action, ...props }) => (
        <Toast
          key={id}
          {...props}
          className="mt-1"
          onClick={() => {
            if (isMobile) dismiss(id)
          }}
        >
          <div className="grid gap-1">
            {title && <ToastTitle>{title}</ToastTitle>}
            {description && <ToastDescription>{description}</ToastDescription>}
          </div>
          {action}
          <ToastClose />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  )
}
