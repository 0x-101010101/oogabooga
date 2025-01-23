import type { CallData } from '@/api/ob-api/types'
import RegisterOnchain from '@/app/competition/registration-form/register-onchain'
import RegisterTweeter from '@/app/competition/registration-form/register-tweeter'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import { useState } from 'react'

type SignUpProps = {
  refetchRegistered: () => void
}

const SignUp = ({ refetchRegistered }: SignUpProps) => {
  const [registerCallData, setRegisterCallData] = useState<CallData | null>(
    null,
  )

  return (
    <div className="flex flex-row gap-4 w-fit pt-0 !mt-0 mx-2 pr-1">
      <ObWrapper className="w-full flex-col md:flex-row !gap-4 items-start md:items-center">
        <RegisterTweeter
          setRegisterCallData={setRegisterCallData}
          calldata={registerCallData}
        />
        <RegisterOnchain
          registerCallData={registerCallData}
          refetchRegistered={refetchRegistered}
        />
      </ObWrapper>
    </div>
  )
}

export default SignUp
