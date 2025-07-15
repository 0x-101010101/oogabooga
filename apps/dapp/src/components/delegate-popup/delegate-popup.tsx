'use client'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { berachain } from 'viem/chains'
import CopyLabel from '@/components/copy-label/copy-label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { usePageSize } from '@/hooks/use-page-size'
import { formatAddressString } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

const DELEGATION_ADDRESS = '0xF804Eeec339330cAbd56184512E11Db04e5fcdd6'

const DelegatePopup = () => {
  const { isMobile } = usePageSize()

  const [isMounted, setIsMounted] = useState(false)
  const showDelegatePopup = useOBStore.use.showDelegationPopup()
  const setShowDelegatePopup = useOBStore.use.setShowDelegationPopup()
  const isDontShowDelegatePopup =
    useOBPersistedStore.use.isDontShowDelegatePopup()
  const setIsDontShowDelegatePopup =
    useOBPersistedStore.use.setIsDontShowDelegatePopup()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (DEFAULT_CHAIN_ID !== berachain.id) return

    if (isDontShowDelegatePopup || isMobile) {
      setShowDelegatePopup(false)
    } else {
      setShowDelegatePopup(true)
    }
  }, [isMounted, isMobile])

  const handleClose = () => {
    setShowDelegatePopup(false)
  }

  return (
    <>
      {showDelegatePopup && (
        <div className="relative ml-8 z-50">
          <div
            className={` bg-mainblack flex flex-col justify-between items-start absolute right-4 bottom-4 rounded-xl border border-[#404040] w-full md:w-[540px]`}
            style={{
              backgroundImage: `url('/delegate/kevin-delegation.png'), url('/delegate/delegate-bg.png')`,
              backgroundPosition: 'bottom right, top left',
              backgroundSize: '250px, cover',
              backgroundRepeat: 'no-repeat, no-repeat',
            }}
          >
            <div className="flex flex-col gap-2 p-4">
              <div className="sm:max-w-[380px] flex flex-col gap-1">
                <Image
                  className="absolute right-2 top-2 text-white cursor-pointer"
                  src="/icons/close.svg"
                  width={20}
                  height={20}
                  alt="close"
                  onClick={handleClose}
                />
                <h2 className="text-[15px] font-medium text-white">
                  Maximize{' '}
                  <Image
                    src="/icons/bgt.svg"
                    width={20}
                    height={20}
                    alt="bgt"
                    className="mx-1 relative top-[-2px]"
                  />
                  BGT via Delegation
                </h2>
                <p className="text-[12px] opacity-60 text-white font-light">
                  By delegating to Kevin, you support a reliable and trustworthy
                  delegate who’s committed to supporting the builders of
                  Berachain.
                </p>

                <div className="flex flex-row gap-2">
                  <CopyLabel
                    copyButtonText={formatAddressString(DELEGATION_ADDRESS)}
                    contentToCopy={DELEGATION_ADDRESS}
                    isButton={true}
                    containerClasses="rounded-md h-[30px] leading-[30px] px-6! bg-[#404040]"
                    copyButtonTextClasses="text-[13px] font-medium text-white"
                  />
                  <a
                    href={`https://hub.berachain.com/governance/`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button
                      size="sm"
                      className="text-[13px] h-[30px] leading-[30px]"
                    >
                      Delegate BGT
                    </Button>
                  </a>
                </div>
              </div>

              <div className="flex flex-row items-center">
                <Checkbox
                  id="dont-show-delegate"
                  checked={isDontShowDelegatePopup}
                  onCheckedChange={setIsDontShowDelegatePopup}
                  className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="dont-show-delegate"
                  className="ml-2 text-[12px] cursor-pointer text-white opacity-60"
                >
                  Don't show this again
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default DelegatePopup
