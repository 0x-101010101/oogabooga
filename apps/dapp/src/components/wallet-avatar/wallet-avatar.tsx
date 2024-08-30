import type { AvatarComponent } from '@rainbow-me/rainbowkit'
import Image from 'next/image'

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
        src="/lucky-bera.png"
        alt="Avatar"
        width={size - 15}
        height={size - 15}
      />
    </div>
  )
}

export default WalletAvatar
