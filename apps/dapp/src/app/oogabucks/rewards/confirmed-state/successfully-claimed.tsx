import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import { Button } from '@/components/ui/button'
import { CONFIG } from '@/config/env'
import { SOCIAL_MEDIA_LINKS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'

const SuccessfullyClaimed = () => {
  return (
    <div className="flex flex-col justify-center items-center w-full h-full">
      <h1 className="text-white font-medium text-[21px] md:text-[35px] w-full text-center">
        Successfully claimed
        <br /> 6.9 Ooga Bucks!{' '}
        <Image
          src="/token-logos/oogabucks.png"
          alt="Ooga Bucks"
          width={24}
          height={24}
        />
      </h1>
      <p className=" text-gray-500 text-center mb-4 ">
        Mention Ooga Booga in any capacity in an X post to earn more rewards
      </p>

      <Link target="_blank" href={SOCIAL_MEDIA_LINKS.twitter}>
        <Button variant="ghost" className="px-4" size="sm">
          Explore {'  '}
          <Image
            src="/icons/socials/twitter.svg"
            alt="discord"
            width={20}
            height={20}
            className="ml-2"
          />
        </Button>
      </Link>
      <div className="flex flex-row gap-2 mt-10 items-center">
        <p className="text-gray-500 text-center ">
          Add Ooga Bucks to wallet{' '}
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
            className="pl-1"
          />
        </p>{' '}
        <AddToWallet
          address={CONFIG.OOGA_BUCK}
          decimals={18}
          symbol="OOGABUCK"
        />
      </div>
    </div>
  )
}

export default SuccessfullyClaimed
