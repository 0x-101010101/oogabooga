import ObLoader from '@/components/ob-loader/ob-loader'
import Image from 'next/image'
import type { ReactNode } from 'react'

const TOAST_LABELS: Record<
  'notification' | 'success' | 'pending' | 'error' | 'apiError' | 'warning',
  string
> = {
  success: 'Success!',
  pending: 'Transaction pending',
  error: 'Transaction Error',
  apiError: 'Fetching error',
  warning: 'Warning',
  notification: 'Notification',
}

type ToastProps = {
  type:
    | 'success'
    | 'error'
    | 'warning'
    | 'pending'
    | 'apiError'
    | 'notification'
  isLoader?: boolean
  text?: string
  headerMessage?: string
  action?: () => void
}

const Toast = ({
  type,
  text,
  headerMessage,
  action,
}: ToastProps): ReactNode => {
  return (
    <div className="flex flex-row gap-2 justify-center">
      {(type === 'error' || type === 'apiError') && (
        <Image src="/statuses/error.svg" width={30} height={30} alt="error" />
      )}
      {type === 'success' && (
        <Image src="/statuses/success.svg" width={30} height={30} alt="error" />
      )}
      {type === 'warning' && (
        <Image
          src="/statuses/warning.svg"
          width={30}
          height={30}
          alt="warning"
        />
      )}
      {type === 'pending' && <ObLoader />}

      <div>
        <div className="flex flex-row gap-1 items-center w-full">
          {type === 'notification' && (
            <Image
              src="/notification.png"
              alt="Notification"
              width={20}
              height={20}
            />
          )}
          <p
            className={`!pb-0 sankey-scrollbar ${action ? 'min-w-[250px] max-w-[250px]' : 'min-w-[310px] max-w-[310px]'} font-medium ${type === 'notification' || !headerMessage ? 'text-[15px]' : 'text-[12px]'}`}
          >
            {headerMessage ? headerMessage : TOAST_LABELS[type]}
          </p>
        </div>
        {text && (
          <p
            className={`text-[#787878] ${type === 'notification' ? 'text-[13px] mt-2' : 'text-[10px]'}`}
          >
            {text}
          </p>
        )}
      </div>

      {action && (
        <Image
          src="/share.svg"
          width={30}
          height={30}
          alt="Trade analytics"
          className="cursor-pointer hover:opacity-70 mr-[20px]"
          onClick={action}
        />
      )}
    </div>
  )
}

export default Toast
