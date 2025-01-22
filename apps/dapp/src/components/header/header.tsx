'use client'
import ChainSelector from '@/components/chain-selector/chain-selector'
import MobileNavigation from '@/components/header/navigation/mobile-navigation'
import { Navigation } from '@/components/header/navigation/navigation'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import SoundButton from '@/components/sound-button/sound-button'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBPersistedStore } from '@/store/persisted-store'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Header() {
  const { chainId, address, isChainSelector } = useObConfig()
  const { isMobile } = usePageSize()
  const isShowCompetitionBanner =
    useOBPersistedStore.use.isShowCompetitionBanner()
  const setShowCompetitionBanner =
    useOBPersistedStore.use.setIsShowCompetitionBanner()
  const pathName = usePathname()

  return (
    <>
      {pathName === '/competition' && isShowCompetitionBanner && (
        <div className="bg-primary h-[30px] px-3 flex flex-row justify-between">
          <p className="leading-[30px] text-[13px]">
            The Trad-A-Thon operates under a different set of smart contracts,
            token balances will not appear in your wallet as usual, please read
            the rules carefully!
          </p>

          <Image
            width={17}
            height={17}
            alt="close"
            src="/icons/competition/close.svg"
            className="leading-[30px] text-[13px] cursor-pointer hover:opacity-60"
            onClick={() => setShowCompetitionBanner(false)}
          />
        </div>
      )}
      <header className="lg:border-b px-4 py-2 lg:py-8 2xl:px-20 flex flex-row items-center bg-mainblack z-30 justify-center">
        <div className="w-full max-w-screen-xl flex flex-row justify-between items-center">
          <div className="h-[50px] rounded-lg lg:border justify-start items-center lg:p-2 flex">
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
            <div className="h-full border-r ml-4 mr-4  hidden lg:flex" />
            <Navigation />
          </div>

          <div className="flex flex-row gap-2 items-center">
            <div
              className={`h-[50px] rounded-lg ${isChainSelector && 'lg:border'} justify-start items-center lg:p-2 flex flex-row gap-2`}
            >
              {!isMobile && <SoundButton />}
              {isChainSelector && (
                <>
                  {chainId && (
                    <div className="h-full border-r ml-1 hidden lg:flex" />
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
    </>
  )
}
