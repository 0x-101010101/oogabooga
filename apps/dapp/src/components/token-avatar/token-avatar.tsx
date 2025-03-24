'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useState } from 'react'

type TokenAvatarProps = {
  tokenImageUrl: string | undefined
  tokenName?: string | undefined
  size: number
}

const TokenAvatar = ({ tokenImageUrl, tokenName, size }: TokenAvatarProps) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>(
    'loading',
  )

  return (
    <Avatar
      style={{
        width: size,
        height: size,
      }}
    >
      <AvatarImage
        onLoadingStatusChange={(status) => {
          setStatus(status)
        }}
        src={tokenImageUrl}
        alt={tokenName ?? 'token'}
        width={`${size}px`}
        height={`${size}px`}
        style={{ width: `${size}px`, height: `${size}px` }}
      />

      <AvatarFallback>
        {status === 'error' ? (
          <div
            style={{ height: `${size}px`, width: `${size}px` }}
            className="rounded-full flex flex-row justify-center items-center bg-[#787878]"
          >
            <p>?</p>
          </div>
        ) : (
          <Skeleton
            style={{ height: `${size}px`, width: `${size}px` }}
            className="rounded-full bg-[#787878]"
          />
        )}
      </AvatarFallback>
    </Avatar>
  )
}

export default TokenAvatar
