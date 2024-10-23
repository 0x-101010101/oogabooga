import { Button } from '@/components/ui/button'
import { SOCIAL_MEDIA_LINKS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'

const InvalidState = () => {
  return (
    <div className="flex flex-col justify-center items-center w-full h-full">
      <Image src="/sad-bera.png" alt="Sad Bera" width={200} height={200} />
      <p className="text-[35px] leading-[40px] relative top-[-25px] text-white font-medium text-center">
        We were unable to verify
        <br /> your reward{' '}
      </p>
      <p className="relative top-[-25px]  text-gray-500 text-center">
        If you believe this is an error, please open a ticket in our discord
      </p>

      <Link target="_blank" href={SOCIAL_MEDIA_LINKS.discord}>
        <Button variant="ghost" className="px-4">
          Contact us {'  '}
          <Image
            src="/icons/socials/discord.svg"
            alt="discord"
            width={20}
            height={20}
            className="ml-2"
          />
        </Button>
      </Link>
    </div>
  )
}

export default InvalidState
