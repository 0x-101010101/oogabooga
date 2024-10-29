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
}

const NavigationLink = ({
  address,
  active,
  text,
  classes,
  imgSrc,
  imgSize,
  imgClasses,
}: NavigationLinkProps) => {
  const pathname = usePathname()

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
