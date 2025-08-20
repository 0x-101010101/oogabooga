'use client'
import { hyperEvm } from '@oogabooga/core'
import Image from 'next/image'
import { useEffect, useId, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

const ZeroFeesPopup = () => {
  const { isMobile } = usePageSize()
  const checkboxId = useId()

  const [isMounted, setIsMounted] = useState(false)
  const showZeroFeesPopup = useOBStore.use.showZeroFeesPopup()
  const setShowZeroFeesPopup = useOBStore.use.setShowZeroFeesPopup()
  const isDontShowZeroFeesPopup =
    useOBPersistedStore.use.isDontShowZeroFeesPopup()
  const setIsDontShowZeroFeesPopup =
    useOBPersistedStore.use.setIsDontShowZeroFeesPopup()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (DEFAULT_CHAIN_ID !== hyperEvm.id) return

    if (isDontShowZeroFeesPopup || isMobile) {
      setShowZeroFeesPopup(false)
    } else {
      setShowZeroFeesPopup(true)
    }
  }, [isMounted, isMobile])

  const handleClose = () => {
    setShowZeroFeesPopup(false)
  }

  return (
    <>
      {showZeroFeesPopup && (
        <div className="relative ml-8 z-50">
          <div
            className={` bg-mainblack flex flex-col justify-between items-start absolute right-4 bottom-4 rounded-xl border border-[#404040] w-full md:w-[540px]`}
            style={{
              backgroundImage: `url('/bera-zero-fees.png')`,
              backgroundPosition: 'bottom right',
              backgroundSize: '160px, cover',
              backgroundRepeat: 'no-repeat',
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
                <h2 className="text-[20px] font-medium text-white">
                  <span className="text-[#50D2C1]">0</span> fees, only while it
                  lasts!
                </h2>
              </div>

              <div className="flex flex-row items-center">
                <Checkbox
                  id={checkboxId}
                  checked={isDontShowZeroFeesPopup}
                  onCheckedChange={setIsDontShowZeroFeesPopup}
                  className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor={checkboxId}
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

export default ZeroFeesPopup
