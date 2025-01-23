import type { Swap } from '@/api/ob-api/types'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { useObConfig } from '@/hooks/use-ob-config'
import { getExplorerLink, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Image from 'next/image'
import Link from 'next/link'
import type { Hash } from 'viem'

type RecentSwapsProps = {
  swaps: Swap[]
}

const RecentSwaps = ({ swaps }: RecentSwapsProps) => {
  const { chainId } = useObConfig()
  const tokenList = useOBStore.use.tokenList()
  return (
    <div className="flex flex-row gap-2 justify-end">
      {swaps.map((swap, _index) => {
        const fromToken = tokenList.find((token) =>
          isEqualAddress(token.address, swap.tokenIn),
        )
        const toToken = tokenList.find((token) =>
          isEqualAddress(token.address, swap.tokenOut),
        )

        return (
          <Link
            key={swap.txnHash}
            href={getExplorerLink(swap.txnHash as Hash, 'hash', chainId)}
            target="_blank"
          >
            <div className="flex flex-row w-[75px] h-[30px] rounded-md border border-[#404040] gap-2 justify-center items-center hover:border-white cursor-pointer">
              <TokenAvatar tokenImageUrl={fromToken?.tokenURI} size={17} />
              <Image
                src="/icons/competition/arrow-right.svg"
                alt="arrow"
                width={7}
                height={5}
              />
              <TokenAvatar tokenImageUrl={toToken?.tokenURI} size={17} />
            </div>
          </Link>
        )
      })}
    </div>
  )
}

export default RecentSwaps
