import { getExplorerLink } from '@/lib/utils'
import Image from 'next/image'
import Link from 'next/link'
import type { Hash } from 'viem'

type ExplorerLinkProps = {
  hash: Hash
  text?: string
  iconSize?: number
}

const ExplorerLink = ({ hash, text, iconSize }: ExplorerLinkProps) => {
  return (
    <Link
      href={getExplorerLink(hash)}
      target="_blank"
      className="flex flex-row gap-2 w-fit hover:opacity-60"
    >
      {text && <p className="text-[10px]">{text}</p>}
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
