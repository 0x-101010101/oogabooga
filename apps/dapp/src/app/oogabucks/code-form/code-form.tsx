import ObWrapper from '@/app/oogabucks/ob-wrapper'
import { validateCode } from '@/app/oogabucks/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { Controller } from 'react-hook-form'

const CodeForm = () => {
  const router = useRouter()
  const stakeForm = useStakeFormContext()

  const [isFocused, setIsFocused] = useState<boolean>(false)
  const code = stakeForm.watch('oogaBucksCode')

  const isValidCode = useMemo(() => validateCode(code), [code])

  return (
    <div className="flex flex-row gap-4 max-w-[1280px] w-full pt-0 mt-0! md:w-[560px]">
      <ObWrapper className="w-full flex-col! items-center! gap-1! py-16">
        <h4 className="text-white font-medium text-[21px] md:text-[35px] w-full text-center mb-3">
          Claim your Ooga Bucks {'  '}
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
          />
        </h4>
        <div className="flex flex-row gap-2">
          <div
            className={`h-[50px] flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-primary' : ''} overflow-hidden w-full md:w-[180px]`}
          >
            <Controller
              name="oogaBucksCode"
              control={stakeForm.control}
              render={({ field }) => {
                return (
                  <Input
                    {...field}
                    placeholder="Enter code"
                    className="rounded-l-none w-full h-[50px]"
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                  />
                )
              }}
            />
          </div>
          <Button
            disabled={!isValidCode}
            className="w-[82px] h-[50px]"
            onClick={() => {
              if (isValidCode) {
                router.push(`/oogabucks/${code}`)
              }
            }}
          >
            Claim
          </Button>
        </div>
      </ObWrapper>
    </div>
  )
}

export default CodeForm
