import { buildLink } from '@/app/analytics/utils'
import ObTooltip from '@/components/ob-tooltip/ob-tooltip'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { usePageSize } from '@/hooks/use-page-size'
import { cutTokenSymbol, formatTokenSymbol, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Link from 'next/link'
import type { Address } from 'viem'

export type TokenInfoProps = {
  address: Address
  hideName?: boolean
  imageSize?: number
  fontSize?: number
  textClasses?: string
  containerClasses?: string
  hideIcon?: boolean
  hideSymbol?: boolean
  disableExtraMt?: boolean
  isCutTokenSymbol?: boolean
  linkClasses?: string
  isLink?: boolean
}

const TokenInfo = ({
  address,
  hideName,
  imageSize = 24,
  fontSize = 10,
  textClasses,
  containerClasses = '',
  hideIcon = false,
  hideSymbol = false,
  disableExtraMt,
  isCutTokenSymbol,
  linkClasses = '',
  isLink = true,
}: TokenInfoProps) => {
  const { breakpoint } = usePageSize()
  const isLg = breakpoint === 'lg'
  const curLength = isLg ? 5 : 7
  const tokens = useOBStore.use.tokenList()

  const token = tokens.find((token) => isEqualAddress(token.address, address))

  if (!token) return null

  const content = (
    <div className={`flex flex-row gap-2 items-center ${containerClasses}`}>
      {hideIcon ? null : (
        <div
          className={`${hideName ? '' : 'mt-[3px]'} min-w-[${imageSize}px] ${disableExtraMt ? 'mt-0!' : ''}`}
        >
          <TokenAvatar
            tokenImageUrl={token.tokenURI}
            tokenName={token.name}
            size={imageSize}
          />
        </div>
      )}
      {!hideSymbol && (
        <div className="flex flex-col">
          <p
            className={`font-bold text-[10px] ${textClasses} relative group`}
            style={{ fontSize: `${fontSize}px` }}
          >
            {isCutTokenSymbol && token.symbol.length > curLength ? (
              <ObTooltip
                trigger={cutTokenSymbol(
                  formatTokenSymbol(token.symbol),
                  curLength,
                )}
                text={formatTokenSymbol(token.symbol)}
              />
            ) : (
              formatTokenSymbol(token.symbol)
            )}
          </p>
          {!hideName && (
            <p className={`text-[${fontSize}px]  opacity-60`}>{token.name}</p>
          )}
        </div>
      )}
    </div>
  )

  return isLink ? (
    <Link
      href={token?.address ? buildLink(token.address) : ''}
      className={`hover:opacity-80 ${linkClasses}`}
    >
      {content}
    </Link>
  ) : (
    content
  )
}

export default TokenInfo
