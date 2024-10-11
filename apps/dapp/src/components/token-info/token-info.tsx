import TokenAvatar from '@/components/token-avatar/token-avatar'
import { formatTokenSymbol, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import type { Address } from 'viem'

export type TokenInfoProps = {
  address: Address
}

const TokenInfo = ({ address }: TokenInfoProps) => {
  const tokens = useOBStore.use.tokenList()

  const token = tokens.find((token) => isEqualAddress(token.address, address))

  if (!token) return null

  return (
    <div className="flex flex-row gap-2">
      <div className="mt-[3px] min-w-[24px]">
        <TokenAvatar
          tokenImageUrl={token.tokenURI}
          tokenName={token.name}
          size={24}
        />
      </div>
      <div className="flex flex-col">
        <p className="font-bold text-[14px] ">
          {formatTokenSymbol(token.symbol)}
        </p>
        <p className={`text-[10px]  opacity-60`}>{token.name}</p>
      </div>
    </div>
  )
}

export default TokenInfo
