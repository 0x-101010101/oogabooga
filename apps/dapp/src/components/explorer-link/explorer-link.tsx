import { useObConfig } from '@/hooks/use-ob-config'
import { getExplorerLink } from '@/lib/utils'
import Image from 'next/image'
import Link from 'next/link'
import type { Address, Hash } from 'viem'

type ExplorerLinkProps = {
  address: Hash | Address
  text?: string
  iconSize?: number
  isAddress?: boolean
  textClasses?: string
  customChainId?: number
}

const ExplorerLink = ({
  address,
  text,
  iconSize,
  isAddress,
  textClasses,
  customChainId,
}: ExplorerLinkProps) => {
  const { chainId } = useObConfig()
  return (
    <Link
      onClick={(e) => e.stopPropagation()}
      href={getExplorerLink(
        address,
        isAddress ? 'address' : 'hash',
        customChainId ? customChainId : chainId,
      )}
      target="_blank"
      className="flex flex-row gap-2 w-fit hover:opacity-60"
    >
      {text && <p className={`text-[10px] ${textClasses}`}>{text}</p>}
      <Image
        src="/target-blank-sm.svg"
        alt="Target blank"
        width={iconSize ?? 10}
        height={iconSize ?? 10}
      />
    </Link>
  )
}

export default ExplorerLink
