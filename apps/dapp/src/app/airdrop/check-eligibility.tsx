'use client'

import ObCard from '@/components/ob-card/ob-card'
import ObInput from '@/components/ob-input/ob-input'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import { Button } from '@/components/ui/button'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'

const CheckEligibility = () => {
  const swapForm = useSwapFormContext()
  const errorMessage = swapForm.formState.errors.airdropAddress?.message

  const airdropAddress = swapForm.watch('airdropAddress')

  const [success, setSuccess] = useState<boolean | undefined>(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setSuccess(undefined)
  }, [airdropAddress])

  const checkAirdrop = () => {
    setSuccess(!success)
  }

  return (
    <SwapFormProvider>
      <ObCard
        containerClasses="flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[520px] w-fit! max-w-[520px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden bg-[#1A1A1A]!"
        contentClasses="flex flex-col justify-center items-center p-2! border-none grow min-h-[180px] max-h-[180px]"
        content={
          <div className="flex flex-col gap-4 w-full px-4">
            <p className="font-medium text-[26px]">
              {success === undefined
                ? 'Check Eligibility'
                : success
                  ? 'You are eligible for OOGA!'
                  : 'You are not eligible for OOGA :('}
            </p>
            <div className="flex flex-row gap-2 w-full">
              <Controller
                name="airdropAddress"
                control={swapForm.control}
                render={({ field }) => {
                  return (
                    <ObInput
                      containerClassName="w-full"
                      type="text"
                      field={field}
                      inputClassName={`w-full! lg:min-w-[330px] ${success !== undefined ? (success ? 'border-[#DFFE00]' : 'border-[#FF006B]') : ''}`}
                      errorMessage={errorMessage}
                    />
                  )
                }}
              />
              {success === undefined ? (
                <Button
                  disabled={!!errorMessage || airdropAddress === ''}
                  onClick={checkAirdrop}
                >
                  Check
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    swapForm.setValue('airdropAddress', '')
                    setSuccess(undefined)
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        }
      />
    </SwapFormProvider>
  )
}

export default CheckEligibility
