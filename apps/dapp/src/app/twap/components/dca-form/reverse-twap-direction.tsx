import Image from 'next/image'
import { useReverseTwapSwapDirection } from '@/hooks/twap/use-reverse-twap-direction'

const ReverseTwapDirection = () => {
  const { reverseTwapDirection } = useReverseTwapSwapDirection()

  return (
    <div className="flex flex-row justify-center cursor-pointer">
      <div
        className={`rounded-sm  flex justify-center align-middle hover:opacity-90`}
        onClick={reverseTwapDirection}
      >
        <Image
          src="/icons/swap.svg"
          height={20}
          width={20}
          alt="Change swap direction"
        />
      </div>
    </div>
  )
}

export default ReverseTwapDirection
