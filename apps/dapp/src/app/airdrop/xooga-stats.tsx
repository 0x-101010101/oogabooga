import { AIRDROP_REFETCH_INTERVAL } from '@/app/airdrop/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { OOGA_REDEEMER_ABI } from '@/lib/abi/ooga-redeemer-abi'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { useCallback } from 'react'
import { useBalance, useReadContract } from 'wagmi'

const XoogaStats = () => {
  const {
    address,
    OOGA_TOKEN_DETAILS,
    X_OOGA_REDEEMER_ADDRESS,
    X_OOGA_TOKEN_ADDRESS,
  } = useObConfig()

  const { data, refetch } = useBalance({
    address: address,
    token: X_OOGA_TOKEN_ADDRESS,
  })

  const { data: isExecutable } = useReadContract({
    address: X_OOGA_REDEEMER_ADDRESS,
    abi: OOGA_REDEEMER_ABI,
    functionName: 'isExecutable',
    args: [],
    query: {
      refetchInterval: AIRDROP_REFETCH_INTERVAL,
    },
  })

  const queryClient = useQueryClient()
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onRedeemSuccess = useCallback(() => {
    // queryClient.invalidateQueries({ queryKey: ['balance'] }) //todo refetch ooga balance or smth?
    refetch()
    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const { writeContract, isPending } = useObWriteContract({
    onSuccess: onRedeemSuccess,
    successMessage: 'Successfully redeemed!',
  })

  const handleRedeem = () => {
    writeContract({
      address: X_OOGA_REDEEMER_ADDRESS,
      abi: OOGA_REDEEMER_ABI,
      functionName: 'redeem',
      args: [],
    })
  }

  const xOoogaBalance = address
    ? formatBigIntTokenAmount(data?.value, 18, undefined, true)
    : '-'

  return (
    <div className="flex flex-col gap-2">
      <ObCard
        containerClasses="flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[520px] w-full max-w-[520px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]!"
        contentClasses="flex flex-col justify-center items-center p-2! border-none grow py-6!"
        content={
          <div className="flex flex-col gap-4 w-full px-4">
            <div className="flex flex-col gap-1 text-center items-center">
              <p className="text-[#787878] text-[35px] font-bold">xOOGA</p>
              <div className="flex flex-row gap-1 items-center justify-center">
                <Image
                  src={OOGA_TOKEN_DETAILS.tokenURI!}
                  alt="Ooga booga!"
                  width={30}
                  height={30}
                />
                <p className="text-primary text-[35px] font-medium leading-[35px]">
                  {xOoogaBalance}
                </p>
              </div>
            </div>

            <ObCard
              containerClasses="flex flex-col flex-1 w-full! m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden pb-0!"
              contentClasses="flex flex-col justify-center items-center p-4! border-none grow"
              content={
                <div className="w-full gap-2 flex flex-col">
                  <div className="w-full flex flex-row justify-between">
                    <p className="text-[13px] font-medium">Redemption Rate</p>
                    <div className="flex flex-row gap-2 items-center justify-center">
                      <p className="text-[13px]">1 xOOGA = 3 OOGA</p>
                      <Image
                        src={OOGA_TOKEN_DETAILS.tokenURI!}
                        alt="ooga token details"
                        width={20}
                        height={20}
                      />
                    </div>
                  </div>
                </div>
              }
            />
          </div>
        }
      />

      {address ? (
        <Button
          onClick={handleRedeem}
          isLoading={isPending}
          disabled={
            !xOoogaBalance ||
            xOoogaBalance === '0' ||
            xOoogaBalance === '-' ||
            !isExecutable
          }
          className="w-full"
        >
          {isExecutable ? 'REDEEM' : 'AVAILABLE SOON'}
        </Button>
      ) : (
        <ObConnectButton fullWidth />
      )}
    </div>
  )
}

export default XoogaStats
