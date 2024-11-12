import { checkRewardStatus } from '@/api/ob-api/ob-api'
import Balance from '@/app/oogabucks/balance/balance'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import CodeFooter from '@/app/oogabucks/rewards/code-footer'
import Confirmed from '@/app/oogabucks/rewards/confirmed-state/confirmed'
import ErrorState from '@/app/oogabucks/rewards/error-state'
import HoldBlock from '@/app/oogabucks/rewards/hold-block'
import InvalidState from '@/app/oogabucks/rewards/invalid-state'
import RewardsState from '@/app/oogabucks/rewards/rewards-state'
import { validateCode } from '@/app/oogabucks/utils'
import ObLoader from '@/components/ob-loader/ob-loader'
import { isArbitrum } from '@/lib/utils'
import { RewardsStatus } from '@oogabooga/oogabucks-api/src/type'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useAccount } from 'wagmi'

type RewardsProps = {
  code: string | undefined
}

const Rewards = ({ code }: RewardsProps) => {
  const { address, chainId } = useAccount()

  const isConnected = address && code && isArbitrum(chainId)
  const [isValidCode, setIsValidCode] = useState(true)

  useEffect(() => {
    if (code) setIsValidCode(validateCode(code))
  }, [code])

  const { data, error, isFetching } = useQuery({
    queryKey: ['passphrase', address, code],
    queryFn: () => checkRewardStatus(address!, code!),
    retry: false,
    enabled: !!isConnected && isValidCode,
  })

  return (
    <div className="flex flex-col gap-4 w-full justify-center items-center pb-12">
      <div className="flex flex-row gap-4 py-12 max-w-[1280px] w-full px-4 lg:m-4 lg:px-0 pb-0 !mb-0 justify-center items-center">
        <ObWrapper className="flex flex-col justify-between w-full md:w-[560px] md:h-[400px] py-[40px] md:py-[20px]">
          <div className="flex flex-col justify-center items-center flex-grow gap-4">
            {error || !isValidCode ? (
              <ErrorState />
            ) : isFetching ? (
              <ObLoader />
            ) : data?.status === RewardsStatus.INVALID ||
              data?.status === RewardsStatus.CONFIRMED_BY_OTHER_USER ? (
              <InvalidState />
            ) : data?.status === RewardsStatus.CONFIRMED ? (
              <Confirmed code={code!} calldata={data.calldata} />
            ) : (
              <RewardsState
                isConnected={!!isConnected}
                passPhrase={
                  data?.status === RewardsStatus.PENDING
                    ? data?.passphrase
                    : undefined
                }
              />
            )}
          </div>

          {!address && code && <CodeFooter code={code} />}
        </ObWrapper>
      </div>

      {isConnected && (
        <>
          <HoldBlock />
          <Balance />
        </>
      )}
    </div>
  )
}

export default Rewards
