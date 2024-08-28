import Image from 'next/image'
import Link from 'next/link'
import OpenAppButton from '@/components/open-app-button/open-app-button'
import Stats from '@/components/stats/stats'

export default function Home() {
  return (
    <>
      <div className="z-10 flex flex-row justify-between my-4 mx-4 sm:my-8 sm:mx-14">
        <Image width={42} height={53} src="/lp/logo.svg" alt="Funny bear" />

        <Link href={process.env.NEXT_PUBLIC_SWAP_APP_ADDRESS ?? '/'}>
          <OpenAppButton
            buttonText="Open app"
            eventName="open_app_top_button"
          />
        </Link>
      </div>

      <div className="z-10 flex flex-col justify-center w-full items-center text-center p-4 grow">
        <Stats />

        <div className="mt-0 sm:mt-10">
          <h1 className="audiowide-regular uppercase text-4xl md:text-8xl md:leading-[5rem] 2xl:text-8xl">
            <span className="text-[#E5CBAC]">Trade with</span>
            <br />
            <span className="text-accent-foreground"> Ooga Booga</span>
          </h1>
        </div>

        <div className="mt-10 mb-10">
          <p className="text-lg	text-maingray opacity-60 font-semibold 2xl:text-xl">
            Unlock Berachain&apos;s luscious liquidity.
          </p>
        </div>

        <Link href={process.env.NEXT_PUBLIC_SWAP_APP_ADDRESS ?? '/'}>
          <OpenAppButton
            buttonText="Start trading"
            eventName="open_app_main_button"
          />
        </Link>
      </div>
    </>
  )
}
