import Image from 'next/image'
import type { ReactNode } from 'react'
import type { Token } from '@/api/ob-api/types'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import ObLoader from '@/components/ob-loader/ob-loader'
import { TOAST_LABELS } from '@/lib/constants'
import type { ToastType } from '@/lib/types'

type ToastProps = {
  hash?: `0x${string}`
  type: ToastType
  isLoader?: boolean
  text?: string
  headerMessage?: string
  tokenInfo?: Token
  action?: () => void
  customChainId?: number
  startImg?: string
  startImgHeight?: number
  startImgWidth?: number
  startImgSpacing?: number
}

const Toast = ({
  hash,
  type,
  text,
  headerMessage,
  tokenInfo,
  action,
  customChainId,
  startImg,
  startImgHeight,
  startImgWidth,
  startImgSpacing,
}: ToastProps): ReactNode => {
  return (
    <div className="flex flex-row gap-2 justify-center items-start">
      {startImg && (
        <Image
          src={startImg}
          width={75}
          height={75}
          alt="Image"
          style={{
            height: startImgHeight ?? 75,
            width: startImgWidth ?? 75,
            marginRight: startImgSpacing ?? 0,
            marginLeft: startImgSpacing ?? 0,
          }}
        />
      )}
      {(type === 'error' || type === 'apiError') && (
        <Image
          src="/icons/statuses/error.svg"
          width={30}
          height={30}
          alt="error"
          className="rounded-lg"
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
        <div
          className={`flex flex-row gap-1 ${tokenInfo && type === 'success' ? 'items-start' : 'items-center'} w-full`}
        >
          {type === 'notification' && (
            <Image
              src="/icons/notification.png"
              alt="Notification"
              width={20}
              height={20}
            />
          )}
          <p
            className={`pb-0! sankey-scrollbar ${action ? 'min-w-[250px] max-w-[250px]' : 'min-w-[310px] max-w-[310px]'} font-medium ${type === 'notification' || !headerMessage ? 'text-[15px]' : 'text-[12px]'}`}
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
            className={`text-[#787878] ${type === 'notification' || type === 'tokenNotification' ? 'text-[13px] mt-2' : 'text-[10px]'} pr-[12px]`}
          >
            {text}
          </p>
        )}

        {hash && (
          <ExplorerLink
            address={hash}
            text="View in explorer"
            customChainId={customChainId}
          />
        )}
      </div>

      {action && (
        <Image
          src="/icons/share.svg"
          width={30}
          height={30}
          alt="Trade analytics"
          className="cursor-pointer hover:opacity-70 mr-[20px]"
          onClick={(e) => {
            e.stopPropagation()
            action()
          }}
        />
      )}
    </div>
  )
}

export default Toast
