import type { AvatarComponent } from '@rainbow-me/rainbowkit'
import Image from 'next/image'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { isBeraChain } from '@/lib/utils'

const WalletAvatar: AvatarComponent = ({ ensImage, size }) => {
  return ensImage ? (
    <Image
      src={ensImage}
      alt="Avatar"
      width={size}
      height={size}
      style={{ borderRadius: 999 }}
    />
  ) : (
    <div
      className="flex flex-row justify-center items-center bg-[#b6b1b6] rounded-full "
      style={{
        height: size,
        width: size,
      }}
    >
      <Image
        src={
          isBeraChain(DEFAULT_CHAIN_ID)
            ? '/lucky-bera.png'
            : '/hl-lucky-bera.png'
        }
        alt="Avatar"
        width={isBeraChain(DEFAULT_CHAIN_ID) ? size - 15 : size}
        height={isBeraChain(DEFAULT_CHAIN_ID) ? size - 15 : size}
      />
    </div>
  )
}

export default WalletAvatar
