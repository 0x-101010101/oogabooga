import { useAvailableRewardsAmount } from '@/app/stake/hooks/use-available-rewards-amount'
import { useClaim } from '@/app/stake/hooks/use-claim'
import { useSoogaAllocation } from '@/app/stake/hooks/use-sooga-allocation'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObCard from '@/components/ob-card/ob-card'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Button } from '@/components/ui/button'
import { useConnectedAccount } from '@/hooks/use-connected-account'
import { usePageSize } from '@/hooks/use-page-size'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { OOGA_TOKEN_DETAILS, STAKED_OOGA_TOKEN_DETAILS } from '@/lib/constants'
import { formatBigIntTokenAmount, formatUsd, isBerachain } from '@/lib/utils'
import Image from 'next/image'
import { useChainId } from 'wagmi'
import { useAPY } from '../hooks/use-apy'

const REWARDS_EPSILON = 1e-2

const StakingStats = () => {
  const { isConnected } = useConnectedAccount()

  const { isMobile } = usePageSize()
  const chainId = useChainId()

  const { data: oogaBalance } = useTokenBalance({
    token: OOGA_TOKEN_DETAILS,
    enabled: isBerachain(chainId),
  })
  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
    enabled: isBerachain(chainId),
  })
  const { rewardsAmount } = useAvailableRewardsAmount({
    refetchInterval: 2000,
  })
  const { claim, isPending } = useClaim()
  const { prices } = useTokenUsdPrices([OOGA_TOKEN_DETAILS])
  const { allocationData } = useSoogaAllocation({ isAllocation: true })

  const { apy } = useAPY()

  const numAmount = Number(
    formatBigIntTokenAmount(
      rewardsAmount,
      OOGA_TOKEN_DETAILS.decimals,
      undefined,
      false,
      6,
    ),
  )
  const formattedRewardsAmount = numAmount > REWARDS_EPSILON ? numAmount : 0

  const oogaUSDValue = (prices?.[0] ?? 0) * Number(formattedRewardsAmount)
  const soogaAllocated = formatBigIntTokenAmount(
    allocationData ?? 0n,
    STAKED_OOGA_TOKEN_DETAILS.decimals,
    undefined,
    false,
    2,
  )

  const soogaBalance = formatBigIntTokenAmount(
    sOogaBalance?.value,
    OOGA_TOKEN_DETAILS.decimals,
    undefined,
    false,
    2,
  )

  return (
    <ObCard
      containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
      contentClasses="!p-[8px] lg:!p-[16px] border-none"
      content={
        <div className="flex flex-col w-full items-left gap-2 justify-between">
          <div className="bg-[#404040] rounded-lg p-[8px] lg:p-[16px] flex flex-row justify-between items-center flex-wrap">
            <div>
              <p className="text-[10px] font-medium">Rewards Available </p>
              <div className="flex flex-col items-start">
                <div className="flex flex-row gap-1 items-center">
                  <TokenAvatar
                    tokenImageUrl={OOGA_TOKEN_DETAILS.tokenURI}
                    tokenName={OOGA_TOKEN_DETAILS.symbol}
                    size={24}
                  />
                  <p className="text-[26px] font-semibold">
                    {formattedRewardsAmount}
                  </p>
                </div>
                <p className="text-[12px]  text-[#787878] mt-[-5px]">
                  {oogaUSDValue ? `${formatUsd(oogaUSDValue)}` : ''}
                </p>
              </div>
            </div>
            {isConnected ? (
              <Button
                className="h-[40px] p-0 leading-[40px] text-[13px] !px-3 lg:!px-[10px] lg:min-w-[159px] lg:max-w-[159px] font-medium"
                disabled={Number(rewardsAmount) === 0}
                onClick={claim}
                isLoading={isPending}
                loaderSize={20}
              >
                {!isMobile && (
                  <Image
                    src="/icons/reward.png"
                    alt="Claim Rewards"
                    width={20}
                    height={20}
                    className="mr-2"
                  />
                )}
                Claim Rewards
              </Button>
            ) : (
              <ObConnectButton wrongNetworkLabel="Switch to bArtio" />
            )}
          </div>

          <div className="flex flex-row pt-2 justify-between md:justify-start">
            <div className="flex-col text-left p-2 flex-1">
              <div className="flex flex-col">
                <div className="flex flex-row items-center! gap-1">
                  <p className="font-medium text-[10px] text-[#787878]">
                    sOOGA APY{' '}
                  </p>
                  <InfoTooltip
                    size={12}
                    link="https://docs.oogabooga.io/token/staking#apy"
                  />
                </div>
                <div className="text-[20px] font-semibold">
                  {(apy || 0).toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="flex-col text-left px-3 py-2 flex-1">
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">OOGA </p>
                <InfoTooltip
                  text="The current amount of OOGA you hold in your wallet"
                  size={12}
                  textClasses="text-[10px]"
                />
              </div>
              <div className="flex flex-row gap-1 items-center">
                <TokenAvatar
                  tokenImageUrl={OOGA_TOKEN_DETAILS.tokenURI}
                  tokenName={OOGA_TOKEN_DETAILS.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">
                  {formatBigIntTokenAmount(
                    oogaBalance?.value,
                    OOGA_TOKEN_DETAILS.decimals,
                    undefined,
                    false,
                    2,
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-[#404040] my-1" />

          <div
            className={`flex flex-row gap-2 ${Number(soogaBalance) > 0 && !isMobile ? 'justify-between' : 'justify-start'} items-center flex-wrap`}
          >
            <div
              className={`flex flex-col justify-center text-left p-2 ${Number(soogaBalance) > 0 && !isMobile ? '' : 'flex-1'} `}
            >
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">
                  sOOGA Allocated{' '}
                </p>
                <InfoTooltip
                  text="The current amount of sOOGA you have allocated to the rewards module, i.e. the current amount of sOOGA which is earning rewards"
                  size={12}
                  textClasses="text-[10px]"
                />
              </div>
              <div className="flex flex-row gap-2 items-center justify-start">
                <TokenAvatar
                  tokenImageUrl={STAKED_OOGA_TOKEN_DETAILS.tokenURI}
                  tokenName={STAKED_OOGA_TOKEN_DETAILS.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">
                  {soogaAllocated}
                </div>
              </div>
            </div>
            <div
              className={`flex flex-col justify-center text-left py-2 px-3 ${Number(soogaBalance) > 0 && !isMobile ? '' : 'flex-1'} `}
            >
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">sOOGA </p>
                <InfoTooltip
                  text="The current amount of unallocated sOOGA in your wallet"
                  size={12}
                  textClasses="text-[10px]"
                />
              </div>
              <div className="flex flex-row gap-2 items-center">
                <TokenAvatar
                  tokenImageUrl={STAKED_OOGA_TOKEN_DETAILS.tokenURI}
                  tokenName={STAKED_OOGA_TOKEN_DETAILS.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">{soogaBalance}</div>
              </div>
            </div>
          </div>
        </div>
      }
    />
  )
}

export default StakingStats
