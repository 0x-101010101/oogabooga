import { useReverseSwapDirection } from '@/hooks/use-reverse-swap-direction'
import { useOBStore } from '@/store/store'
import Image from 'next/image'

type ReverseSwapDirectionProps = {
  isTradingCompetition?: boolean
}

const ReverseSwapDirection = ({
  isTradingCompetition,
}: ReverseSwapDirectionProps) => {
  const { reverseSwapDirection } = useReverseSwapDirection()
  const fromToken = useOBStore.use.fromToken()
  const disabledTokens = useOBStore.use.disabledCompetitionTokenList()

  const isReverseSwapDisabled =
    disabledTokens.some((token) => token.symbol === fromToken.symbol) &&
    isTradingCompetition

  return (
    <div className="flex flex-row justify-center">
      <div
        className={`rounded-sm ${isReverseSwapDisabled ? '' : 'cursor-pointer'} flex justify-center align-middle hover:opacity-90`}
        onClick={isReverseSwapDisabled ? () => {} : reverseSwapDirection}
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

export default ReverseSwapDirection
