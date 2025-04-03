'use client'
import { AIRDROP_REFETCH_INTERVAL } from '@/app/airdrop/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useTgeUserRewrad } from '@/hooks/use-tge-user-rewards'
import { OOGA_AIRDROP_ABI } from '@/lib/abi/ooga-airdrop-abi'
import { formatWithSpaces, roundAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback } from 'react'
import { useReadContract } from 'wagmi'
import Bonus from './bonus'

const AIRDROP_CRITERIA_LINK =
  'https://x.com/0xoogabooga/status/1907922854991045061'

const OogaStats = () => {
  const { address, OOGA_TOKEN_DETAILS, OOGA_AIRDROP_CONTRACT_ADDRESS } =
    useObConfig()

  const { data: userRewards } = useTgeUserRewrad()

  const { data } = useReadContract({
    address: OOGA_AIRDROP_CONTRACT_ADDRESS,
    abi: OOGA_AIRDROP_ABI,
    functionName: 'isExecutable',
    args: [],
    query: {
      refetchInterval: AIRDROP_REFETCH_INTERVAL,
    },
  })

  const { data: availableClaim } = useReadContract({
    address: OOGA_AIRDROP_CONTRACT_ADDRESS,
    abi: OOGA_AIRDROP_ABI,
    functionName: 'availableClaim',
    args: [address],
  })

  const queryClient = useQueryClient()
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onClaimSuccess = useCallback(() => {
    // queryClient.invalidateQueries({ queryKey: ['balance'] }) //todo refetch ooga balance or smth?

    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const { writeContract, isPending } = useObWriteContract({
    onSuccess: onClaimSuccess,
    successMessage: 'Successfully claimed!',
  })

  const handleClaim = () => {
    writeContract({
      address: OOGA_AIRDROP_CONTRACT_ADDRESS,
      abi: OOGA_AIRDROP_ABI,
      functionName: 'claim',
      args: [],
    })
  }

  const isDiscordRole =
    userRewards?.superbera || userRewards?.gudbera || userRewards?.genesisbera

  const isSalePartisipant = userRewards?.fjordsale || userRewards?.ramensale

  return (
    <div className="flex flex-col gap-2">
      <ObCard
        containerClasses="flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[520px] w-full max-w-[520px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]!"
        contentClasses="flex flex-col justify-center items-center p-2! border-none grow py-10!"
        content={
          <div className="flex flex-col gap-4 w-full px-4">
            <div className="flex flex-col gap-1 text-center items-center">
              <p className="text-[#787878] text-[35px] font-bold">$OOGA</p>
              <div className="flex flex-row gap-1 items-center justify-center">
                <Image
                  src={OOGA_TOKEN_DETAILS.tokenURI!}
                  alt="Ooga booga!"
                  width={30}
                  height={30}
                />
                <p className="text-primary text-[35px] font-medium leading-[35px]">
                  {address && userRewards
                    ? formatWithSpaces(
                        String(
                          roundAmount(userRewards.totalAmount / 10 ** 18, 2),
                        ),
                      )
                    : '0'}
                </p>
              </div>
            </div>

            <ObCard
              containerClasses="flex flex-col flex-1 w-full! m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden pb-0!"
              contentClasses="flex flex-col justify-center items-center p-4! border-none grow"
              content={
                <div className="w-full gap-2 flex flex-col">
                  <div className="flex flex-row justify-between">
                    <p className="text-[13px] font-medium">Breakdown</p>
                    <p className="text-[13px]  underline hover:opacity-80">
                      <Link
                        href={AIRDROP_CRITERIA_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Criteria
                      </Link>
                    </p>
                  </div>
                  <div className="border-t my-2" />

                  <div className="flex flex-row flex-wrap gap-2">
                    {isDiscordRole && (
                      <Bonus
                        bonus={
                          userRewards?.superbera
                            ? 'Super Bera'
                            : userRewards?.gudbera
                              ? 'Gud Bera'
                              : 'Genesis Bera'
                        }
                        tooltip="Discord role holders receive these respective bonuses on their trading fees allocation:
                      Genesis Bera: 1.25x,
                      Gud Bera: 1.5x,
                      Super Bera: 2x"
                      />
                    )}
                    {isSalePartisipant && (
                      <Bonus
                        bonus={`${userRewards?.fjordsale ? 'Fjord' : 'Ramen'} Sale`}
                        tooltip="Those that participated in either Ramen (regardless of successfulness) or Fjord sales, receive a 1.1x bonus on the Trading Fees allocation."
                      />
                    )}
                  </div>
                  <p className="text-[13px] font-medium ">
                    Trading Fees Allocation
                  </p>
                  <div className="w-full flex flex-row justify-between items-end">
                    <p className="text-[13px] font-medium text-[#787878]">
                      Trading Fees
                    </p>
                    <div className="flex flex-row gap-1 justify-center items-center">
                      <p>
                        {userRewards?.airdropAmount
                          ? formatWithSpaces(
                              String(
                                roundAmount(
                                  userRewards.airdropAmount / 10 ** 18,
                                  2,
                                ),
                              ),
                            )
                          : '0'}
                      </p>
                      <Image
                        src={OOGA_TOKEN_DETAILS.tokenURI!}
                        width={16}
                        height={16}
                        alt=""
                      />
                    </div>
                  </div>
                  <div className="w-full flex flex-row justify-between">
                    <p className="text-[13px] ">Ooga Bucks Allocation</p>
                  </div>
                  <div className="w-full flex flex-row justify-between items-end">
                    <p className="text-[13px] font-medium text-[#787878]">
                      Ooga Bucks
                    </p>
                    <div className="flex flex-row gap-1 justify-center items-center">
                      <p>
                        {formatWithSpaces(
                          String(userRewards?.oogabucks ?? '0'),
                        )}
                      </p>
                      <Image
                        src={OOGA_TOKEN_DETAILS.tokenURI!}
                        width={16}
                        height={16}
                        alt=""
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
          onClick={handleClaim}
          isLoading={isPending}
          disabled={!data || availableClaim === 0n}
        >
          {data ? 'CLAIM OOGA' : 'AVAILABLE SOON'}
        </Button>
      ) : (
        <ObConnectButton fullWidth />
      )}
    </div>
  )
}

export default OogaStats
