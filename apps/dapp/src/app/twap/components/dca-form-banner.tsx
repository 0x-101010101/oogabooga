import type { TwapAccount } from '@/api/ob-api/types'
import ObCard from '@/components/ob-card/ob-card'
import { useFetchTwapTokenGateFlag } from '@/hooks/twap/use-fetch-twap-token-gate-flag'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { formatBigIntTokenAmount } from '@/lib/utils'
import Image from 'next/image'
import { useMemo } from 'react'
import { BOOGA_THRESHOLD } from '../lib/constants'

interface DcaBannerProps {
  twapAccount: TwapAccount | undefined
  hasEnoughBooga: boolean
}
const DcaFormBanner = ({ twapAccount, hasEnoughBooga }: DcaBannerProps) => {
  const { isMobile } = usePageSize()
  const { BONDED_OOGA_TOKEN_DETAILS, chainId, address } = useObConfig()
  const { overrideTwapTokenGate } = useFetchTwapTokenGateFlag()

  const boogBalance = useMemo(() => {
    if (!twapAccount?.boogaBalance) return 0n
    const decimals = BONDED_OOGA_TOKEN_DETAILS.decimals
    const boogaBalanceDecimal = Number(twapAccount.boogaBalance)
    const boogaBalanceInteger = Math.floor(boogaBalanceDecimal * 10 ** decimals)

    return formatBigIntTokenAmount(
      BigInt(boogaBalanceInteger),
      decimals,
      undefined,
      false,
      3,
    )
  }, [twapAccount, BONDED_OOGA_TOKEN_DETAILS])

  if (isMobile) {
    if (hasEnoughBooga) return null
    return (
      <ObCard
        containerClasses="max-w-[410px] lg:min-w-[500px] lg:max-w-[500px] xl:min-w-[560px] xl:max-w-[560px] "
        contentClasses="border-none py-4 px-4"
        content={
          <div className="flex flex-col w-full">
            <div className="rounded-lg bg-[#404040] p-4 text-left">
              <p className="text-white text-[16px] font-semibold">
                TWAP Access Requirement
              </p>
              <p className="text-white mt-1 text-[12px]">
                To start a TWAP, you need{' '}
                <span className="text-yellow-500 text-[12px]">
                  {`at least ${overrideTwapTokenGate ? 0 : BOOGA_THRESHOLD} bOOGA `}
                </span>{' '}
                allocated to the revenue share model.
              </p>
              {chainId && address && (
                <div className="flex justify-between items-center mt-3">
                  <div className="flex items-center justify-start gap-2">
                    <div
                      className={`w-3 h-3 ${hasEnoughBooga ? 'bg-green-500' : 'bg-red-500'} rounded-full`}
                    />
                    <p className="text-white text-[12px]">
                      Your bOOGA Balance:
                    </p>
                  </div>
                  <div className="flex justify-start items-center gap-2">
                    <Image
                      src={BONDED_OOGA_TOKEN_DETAILS.tokenURI as string}
                      alt="bOOGA Token"
                      width={20}
                      height={20}
                      className="ml-0"
                    />
                    <p className={`text-yellow-500 text-[16px] font-bold`}>
                      {boogBalance ?? 0}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        }
      />
    )
  }

  return (
    <ObCard
      containerClasses="max-w-[410px] lg:min-w-[1008px] lg:max-w-[1008px] xl:min-w-[1128px] xl:max-w-[1128px]"
      contentClasses="border-none py-4"
      content={
        <div className="flex flex-row w-full gap-4 items-center">
          <div className="flex flex-col justify-between items-start">
            <div className="max-w-[550px] flex flex-row justify-between gap-4 items-center">
              <div>
                <p className="text-[26px] font-medium leading-[26px] mb-1">
                  TWAP
                </p>
                <p className="text-[13px] ">
                  TWAP execution adapts to market conditions in real-time—aiming
                  for optimal fills, smooth price averaging, and minimal
                  slippage.
                </p>
              </div>
              <Image
                src="/twap-bera.png"
                alt="TWAP bera"
                height={120}
                width={120}
              />
            </div>
          </div>
          <div className="flex items-end justify-end ml-auto">
            <div className="rounded-lg bg-[#404040] px-4 py-3 text-right  max-w-[430px]">
              <p className="text-white text-[13px] font-semibold text-left">
                TWAP Access Requirement
              </p>
              <p className="text-white mt-1 text-[13px] text-left">
                To start a TWAP, you need{' '}
                <span className="text-yellow-500 text-[12px]">
                  {`at least ${overrideTwapTokenGate ? 0 : BOOGA_THRESHOLD} bOOGA `}
                </span>{' '}
                allocated to the revenue share model.
              </p>
              {chainId && address && (
                <div className="flex justify-between items-center mt-2">
                  <div className="flex flex-row items-center justify-start gap-1">
                    <div
                      className={`w-2 h-2 ${chainId ? (hasEnoughBooga ? 'bg-green-500' : 'bg-red-500') : 'bg-gray-400'} rounded-full`}
                    />
                    <p className="text-white text-[13px] text-left">
                      Your allocated bOOGA Balance:
                    </p>
                  </div>
                  <div className="flex justify-start items-center gap-2">
                    <Image
                      src={BONDED_OOGA_TOKEN_DETAILS.tokenURI as string}
                      alt="bOOGA Token"
                      width={24}
                      height={24}
                      className="ml-0"
                    />
                    <p className={`text-yellow-500 text-[15px] font-bold`}>
                      {boogBalance ?? 0}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      }
    />
  )
}

export default DcaFormBanner
