import ObWrapper from '@/components/ob-wrapper/ob-wrapper'
import OpenAppButton from '@/components/open-app-button/open-app-button'
import RewardsForm from '@/components/rewards-form/rewards-form'
import { CONFIG } from '@/config/env'
import Image from 'next/image'
import Link from 'next/link'

export default function Home() {
  return (
    <div className="container z-10  flex flex-col gap-10 justify-between my-4 mx-4 sm:my-8 sm:mx-14 ">
      <div className="flex flex-row w-full justify-between">
        <Image width={42} height={53} src="/lp/logo.svg" alt="Funny bear" />

        <Link href={CONFIG.OB_URL}>
          <OpenAppButton
            buttonText="Open app"
            eventName="open_app_top_button"
          />
        </Link>
      </div>

      <ObWrapper className="w-full  flex !flex-col !gap-4 text-white">
        <h4 className="text-white font-medium text-[21px] md:text-[26px] w-full text-center mb-10">
          Ooga Bucks admin for only Ooga Booga top level sers
        </h4>
        <RewardsForm />
      </ObWrapper>
    </div>
  )
}
