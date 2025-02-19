'use client'
import CopyLabel from '@/components/copy-label/copy-label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { usePageSize } from '@/hooks/use-page-size'
import { formatAddressString } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import Image from 'next/image'
import { useEffect, useState } from 'react'

const DELEGATION_ADDRESS = '0xF804Eeec339330cAbd56184512E11Db04e5fcdd6'

const DelegatePopup = () => {
  const { isMobile } = usePageSize()
  const [isMounted, setIsMounted] = useState(false)
  const isDontShowDelegatePopup =
    useOBPersistedStore.use.isDontShowDelegatePopup()
  const setIsDontShowDelegatePopup =
    useOBPersistedStore.use.setIsDontShowDelegatePopup()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return null
  }

  return (
    <Dialog defaultOpen={!isDontShowDelegatePopup}>
      <DialogContent
        closeSize="12"
        closeButtonClassName=" top-[15px]! right-[15px]!"
        className={`w-full bg-mainblack border-none flex flex-col justify-between items-start`}
        style={{
          backgroundImage: `url('/delegate/kevin-delegation.png'), url('/delegate/delegate-bg.png')`,
          backgroundPosition: 'bottom right, top left',
          backgroundSize: '300px, cover',
          backgroundRepeat: 'no-repeat, no-repeat',
          width: isMobile ? '350px' : '650px',
          maxWidth: isMobile ? '350px' : '650px',
          minHeight: isMobile ? '400px' : '275px',
        }}
      >
        <div className="flex flex-col gap-2">
          <div className="sm:max-w-[350px] flex flex-col gap-1">
            <h2 className="text-[20px] font-medium text-white mt-4 mb-2">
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
            <p className="text-[13px] opacity-60 text-white font-light">
              Delegate your BGT and make an impact!
            </p>
            <p className="text-[13px] opacity-60 text-white font-light">
              By delegating to Kevin, you’re choosing a trusted, long-time
              ecosystem participant dedicated to active governance and helping
              shape the future of the Berachain ecosystem.
            </p>

            <div className="flex flex-row gap-2 mt-2">
              <CopyLabel
                copyButtonText={formatAddressString(DELEGATION_ADDRESS)}
                contentToCopy={DELEGATION_ADDRESS}
                isButton={true}
                containerClasses="rounded-md h-[40px] px-6! bg-[#404040]"
                copyButtonTextClasses="text-[13px] font-medium text-white"
              />
              <a
                href="https://hub.berachain.com/governance/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button size="sm" className="text-[13px]">
                  Delegate BGT
                </Button>
              </a>
            </div>
          </div>

          <div className="flex flex-row items-center my-2">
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
      </DialogContent>
    </Dialog>
  )
}

export default DelegatePopup
