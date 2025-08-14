import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'

type NavigationLinkProps = {
  address: string
  text: string
  active?: boolean
  disabled?: boolean
  classes?: string
  imgSrc?: string
  imgSize?: number
  imgClasses?: string
  dropDownContent?: { label: string; url: string }[]
}

const NavigationLink = ({
  address,
  active,
  text,
  disabled = false,
  classes,
  imgSrc,
  imgSize,
  imgClasses,
  dropDownContent,
}: NavigationLinkProps) => {
  const pathname = usePathname()

  const baseClasses = `${classes ? `${classes} ` : ''}px-3 text-sm`
  const disabledClasses = disabled
    ? 'text-gray-400 cursor-not-allowed opacity-50'
    : `${active ? 'text-white' : 'text-mainblack-foreground'} hover:text-white cursor-pointer`

  const isExternalLink =
    address.startsWith('http://') || address.startsWith('https://')

  if (dropDownContent) {
    if (disabled) {
      return <span className={`${baseClasses} ${disabledClasses}`}>{text}</span>
    }

    return (
      <HoverCard openDelay={0}>
        <HoverCardTrigger className={`${baseClasses} ${disabledClasses}`}>
          {text}
        </HoverCardTrigger>
        <HoverCardContent side="bottom" className="min-w-[120px]">
          {dropDownContent.map((item, i) => (
            <Link
              href={item.url}
              key={i}
              onClick={
                pathname === address
                  ? () => window.location.reload()
                  : undefined
              }
              className={`${baseClasses} ${active ? 'text-white' : 'text-mainblack-foreground'} hover:text-white cursor-pointer`}
            >
              {item.label}
            </Link>
          ))}
        </HoverCardContent>
      </HoverCard>
    )
  }

  if (disabled) {
    return (
      <span className={`${baseClasses} ${disabledClasses}`}>
        {text}
        {imgSrc && (
          <Image
            src={imgSrc}
            alt="Ooga Bucks"
            width={imgSize ?? 20}
            height={imgSize ?? 20}
            className={`ml-1 ${imgClasses}`}
          />
        )}
      </span>
    )
  }

  if (isExternalLink) {
    return (
      <a
        href={address}
        target="_blank"
        rel="noopener noreferrer"
        className={`${baseClasses} ${disabledClasses}`}
      >
        {text}
        {imgSrc && (
          <Image
            src={imgSrc}
            alt="Ooga Bucks"
            width={imgSize ?? 20}
            height={imgSize ?? 20}
            className={`ml-1 ${imgClasses}`}
          />
        )}
      </a>
    )
  }

  return (
    <Link
      href={address}
      onClick={
        pathname === address ? () => window.location.reload() : undefined
      }
      className={`${baseClasses} ${disabledClasses}`}
    >
      {text}
      {imgSrc && (
        <Image
          src={imgSrc}
          alt="Ooga Bucks"
          width={imgSize ?? 20}
          height={imgSize ?? 20}
          className={`ml-1 ${imgClasses}`}
        />
      )}
    </Link>
  )
}

export default NavigationLink
