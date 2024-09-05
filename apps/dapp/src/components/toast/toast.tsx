import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import ObLoader from '@/components/ob-loader/ob-loader'
import { TOAST_LABELS } from '@/lib/constants'
import type { ToastType, Token } from '@/lib/types'
import { getExplorerLink } from '@/lib/utils'
import Image from 'next/image'
import Link from 'next/link'
import React, { type ReactNode } from 'react'

type ToastProps = {
  hash?: `0x${string}`
  type: ToastType
  isLoader?: boolean
  text?: string
  headerMessage?: string
  tokenInfo?: Token
  action?: () => void
}

const Toast = ({
  hash,
  type,
  text,
  headerMessage,
  tokenInfo,
  action,
}: ToastProps): ReactNode => {
  return (
    <div className="flex flex-row gap-2 justify-center">
      {(type === 'error' || type === 'apiError') && (
        <Image
          src="/icons/statuses/error.svg"
          width={30}
          height={30}
          alt="error"
        />
      )}
      {type === 'success' && (
        <Image
          src="/icons/statuses/success.svg"
          width={30}
          height={30}
          alt="error"
        />
      )}
      {type === 'warning' && (
        <Image
          src="/icons/statuses/warning.svg"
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
              src="/icons/notification.png"
              alt="Notification"
              width={20}
              height={20}
            />
          )}
          <p
            className={`min-w-[310px] max-w-[310px] font-medium ${type === 'notification' || !headerMessage ? 'text-[15px]' : 'text-[12px]'}`}
          >
            {headerMessage ? headerMessage : TOAST_LABELS[type]}
          </p>
          {tokenInfo && type === 'success' && (
            <AddToWallet
              address={tokenInfo.address}
              decimals={tokenInfo.decimals}
              symbol={tokenInfo.symbol}
              image={tokenInfo.tokenURI}
            />
          )}
        </div>
        {text && (
          <p
            className={`text-[#787878] ${type === 'notification' ? 'text-[13px] mt-2' : 'text-[10px]'}`}
          >
            {text}
          </p>
        )}

        {hash && (
          <Link
            href={getExplorerLink(hash)}
            target="_blank"
            className="flex flex-row gap-2"
          >
            <p className="text-[10px]">View in explorer</p>{' '}
            <Image
              src="/target-blank-sm.svg"
              alt="Target blank"
              width={10}
              height={10}
            />
          </Link>
        )}
      </div>

      {action && (
        <Image
          src="/icons/share.svg"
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
