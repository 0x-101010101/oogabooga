import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type NavigationLinkProps = {
  address: string
  text: string
  active?: boolean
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
  classes,
  imgSrc,
  imgSize,
  imgClasses,
  dropDownContent,
}: NavigationLinkProps) => {
  const pathname = usePathname()

  if (dropDownContent)
    return (
      <HoverCard openDelay={0}>
        <HoverCardTrigger
          className={`${classes ? `${classes} ` : ''}${active ? 'text-white' : 'text-mainblack-foreground'} px-3 hover:text-white cursor-pointer text-sm`}
        >
          {text}
        </HoverCardTrigger>
        <HoverCardContent side="bottom" className="min-w-[120px]">
          {dropDownContent.map((item, i) => (
            <Link href={item.url} legacyBehavior passHref key={i}>
              <a
                onClick={
                  pathname === address
                    ? () => window.location.reload()
                    : undefined
                }
                className={`${classes ? `${classes} ` : ''}${active ? 'text-white' : 'text-mainblack-foreground'} px-3 hover:text-white cursor-pointer text-sm`}
              >
                {item.label}
              </a>
            </Link>
          ))}
        </HoverCardContent>
      </HoverCard>
    )

  return (
    <Link href={address} legacyBehavior passHref>
      <a
        onClick={
          pathname === address ? () => window.location.reload() : undefined
        }
        className={`${classes ? `${classes} ` : ''}${active ? 'text-white' : 'text-mainblack-foreground'} px-3 hover:text-white cursor-pointer text-sm`}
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
    </Link>
  )
}

export default NavigationLink
