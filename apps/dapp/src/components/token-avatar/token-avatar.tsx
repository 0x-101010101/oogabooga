'use client'
import Image from 'next/image'

type TokenAvatarProps = {
  tokenImageUrl: string | undefined
  tokenName?: string | undefined
  size: number
}

const TokenAvatar = ({ tokenImageUrl, tokenName, size }: TokenAvatarProps) => {
  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.log('tokenAvatar', { tokenImageUrl })
  return (
    <div className="flex items-center justify-center w-fit h-fit">
      {tokenImageUrl ? (
        <Image
          src={tokenImageUrl}
          alt={tokenName ?? 'token'}
          width={size}
          height={size}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            minWidth: `${size}px`,
          }}
          placeholder="blur"
          blurDataURL="/blur-loader.svg"
          className="rounded-full"
        />
      ) : (
        <div
          style={{ height: `${size}px`, width: `${size}px` }}
          className="rounded-full flex flex-row justify-center items-center bg-[#787878]"
        >
          <p>?</p>
        </div>
      )}
    </div>
  )
}

export default TokenAvatar
