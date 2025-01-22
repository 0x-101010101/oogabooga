import { getSignupToken, registerCompetition } from '@/api/ob-api/ob-api'
import type { CallData } from '@/api/ob-api/types'
import { useCompetitionFormContext } from '@/app/competition/registration-form/hooks/use-competition-form-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useMutation } from '@tanstack/react-query'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { Controller } from 'react-hook-form'

type RegisterTweeterProps = {
  setRegisterCallData: (data: CallData) => void
  calldata: CallData
}

const RegisterTweeter = ({
  setRegisterCallData,
  calldata,
}: RegisterTweeterProps) => {
  const { showErrorToast } = useErrorToast()
  const { address } = useObConfig()

  const competitionForm = useCompetitionFormContext()
  const searchParams = useSearchParams()

  const oAuthToken = searchParams.get('oauth_token')
  const oAuthVerifier = searchParams.get('oauth_verifier')

  const router = useRouter()

  const { mutate, isPending } = useMutation({
    mutationKey: ['registerCompetition'],
    mutationFn: async () => {
      if (oAuthToken && oAuthVerifier) {
        return registerCompetition(oAuthToken!, oAuthVerifier!, address)
      }
    },
    onSettled: () => router.replace('/competition'),
    onError: (e) => showErrorToast(e.message),
    onSuccess: (data) => {
      data && setRegisterCallData(data.calldata)
      data && competitionForm.setValue('tweeterLink', data.username)
    },
  })

  const twitterUserName = competitionForm.watch('tweeterLink')

  useEffect(() => {
    if (oAuthToken && oAuthVerifier && address) {
      mutate()
    }
  }, [oAuthToken, oAuthVerifier, address, mutate])

  return (
    <div
      className={`flex flex-col gap-2 pr-4 ${calldata ? ' opacity-75' : ' opacity-100'}`}
    >
      <div className="flex flex-col gap-1">
        <p className="text-[#787878] text-[10px]">Step 1</p>
        <p className="text-white text-[20px]">
          Verify your{' '}
          <Image src="/logos/x.png" alt="Twitter" width={20} height={20} />{' '}
          profile
        </p>
        <p className="text-[#787878] text-[13px]">
          Please enter a link to your profile for verification purposes
        </p>
      </div>
      <div className="flex flex-col md:flex-row gap-2 w-full md:min-w-[150px]">
        {!!twitterUserName && (
          <div
            className={`flex flex-col gap-[1px] border rounded-lg overflow-hidden bg-[#404040] md:w-[150px]`}
          >
            <Controller
              name="tweeterLink"
              control={competitionForm.control}
              render={({ field }) => {
                return (
                  <>
                    <Input
                      {...field}
                      disabled={true}
                      isSuccess={!!calldata}
                      placeholder="X username"
                      className="rounded-l-none w-full md:w-[400px] bg-[#404040] border-0"
                    />
                  </>
                )
              }}
            />
          </div>
        )}
        <Button
          onClick={async () => {
            const url = await getSignupToken()
            if (url) {
              router.push(url)
            }
          }}
          isLoading={isPending}
          disabled={!!calldata}
          className="h-[50px] w-full md:w-[180px]"
        >
          Sign in With Twitter
        </Button>
      </div>
    </div>
  )
}

export default RegisterTweeter
