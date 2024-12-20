'use client'
import ChainSelector from '@/components/chain-selector/chain-selector'
import MobileNavigation from '@/components/header/navigation/mobile-navigation'
import { Navigation } from '@/components/header/navigation/navigation'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import SoundButton from '@/components/sound-button/sound-button'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import Image from 'next/image'
import Link from 'next/link'

export function Header() {
  const { chainId, address, isChainSelector } = useObConfig()

  return (
    <header className="md:border-b px-4 py-2 md:py-8 2xl:px-20 flex flex-row items-center bg-mainblack z-30 justify-center">
      <div className="w-full max-w-screen-xl flex flex-row justify-between items-center">
        <div className="h-[50px] rounded-lg md:border justify-start items-center md:p-2 flex">
          <div className="items-center">
            <div className="hover:brightness-[10]">
              <Link href={CONFIG.LP_URL ?? '/'}>
                <Image
                  width={25}
                  height={30}
                  src="/logo.svg"
                  alt="Ooga booga"
                  className="ml-1 hover:text-white cursor-pointer"
                />
              </Link>
            </div>
          </div>
          <div className="h-full border-r ml-4 mr-4  hidden md:flex" />
          <Navigation />
        </div>

        <div className="flex flex-row gap-2 items-center">
          <div
            className={`h-[50px] rounded-lg ${isChainSelector && 'md:border'} justify-start items-center md:p-2 flex flex-row gap-2`}
          >
            <SoundButton />
            {isChainSelector && (
              <>
                {chainId && (
                  <div className="h-full border-r ml-1 hidden md:flex" />
                )}
                <ChainSelector />
              </>
            )}
          </div>

          <ObConnectButton
            hideTextXs
            buttonClassName="h-[50px]"
            connectedButtonClasses={address ? 'ml-4' : ''}
          />
          <MobileNavigation />
        </div>
      </div>
    </header>
  )
}
