import Image from 'next/image'
import { useMemo } from 'react'
import { useAvailableRewardsAmount } from '@/app/bond/hooks/use-available-rewards-amount'
import { useBoogaAllocation } from '@/app/bond/hooks/use-booga-allocation'
import { useClaim } from '@/app/bond/hooks/use-claim'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObCard from '@/components/ob-card/ob-card'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Button } from '@/components/ui/button'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import {
  formatBigIntTokenAmount,
  formatLargeNumber,
  formatTinyAmount,
  formatUsd,
  formatWithSpaces,
  roundAmount,
} from '@/lib/utils'
import { useAPY } from '../hooks/use-apy'

const REWARDS_EPSILON = 1e-6

const BondingStats = () => {
  const { address, BONDED_OOGA_TOKEN_DETAILS, OOGA_TOKEN_DETAILS, chainId } =
    useObConfig()

  const bondForm = useBondFormContext()
  const tokenAmount = bondForm.watch('bondedTokenAmount')
  const formType = bondForm.watch('formType')

  const { isMobile } = usePageSize()

  const { data: oogaBalance } = useTokenBalance({
    token: OOGA_TOKEN_DETAILS,
    enabled: !!chainId,
  })

  const { data: bOogaBalance } = useTokenBalance({
    token: BONDED_OOGA_TOKEN_DETAILS,
    enabled: !!chainId,
  })
  const { rewardsAmount } = useAvailableRewardsAmount({
    refetchInterval: 2000,
    enabled: !!chainId,
  })
  const { claim, isPending } = useClaim()
  const { prices } = useTokenUsdPrices(
    OOGA_TOKEN_DETAILS ? [OOGA_TOKEN_DETAILS] : [],
  )
  const { allocationData } = useBoogaAllocation({
    isAllocation: true,
    enabled: !!chainId,
  })

  const { apy } = useAPY()

  const numAmount = Number(
    formatBigIntTokenAmount(
      rewardsAmount,
      OOGA_TOKEN_DETAILS?.decimals,
      undefined,
      false,
      6,
    ),
  )
  const formattedRewardsAmount = numAmount > REWARDS_EPSILON ? numAmount : 0

  const oogaUSDValue = (prices?.[0] ?? 0) * Number(formattedRewardsAmount)

  const boogaBalance = formatBigIntTokenAmount(
    bOogaBalance?.value,
    OOGA_TOKEN_DETAILS?.decimals,
    undefined,
    false,
    2,
  )

  const percentage = useMemo(() => {
    const currentAmount = Number(tokenAmount)
    const totalAllocation = Number(allocationData.totalAllocation)

    if (totalAllocation === 0) return 0

    if (formType === 'bond') {
      return (
        allocationData.percentage +
        Number(((currentAmount / totalAllocation) * 100).toFixed(4))
      )
    } else {
      return (
        allocationData.percentage -
        Number(((currentAmount / totalAllocation) * 100).toFixed(4))
      )
    }
  }, [allocationData, tokenAmount, formType])

  const isPercentageGrowPossible = !!(
    tokenAmount.length &&
    address &&
    Number(tokenAmount) > 0 &&
    !!allocationData.usersAllocation
  )

  return (
    <ObCard
      containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
      contentClasses="p-[8px]! lg:p-[16px]! border-none"
      content={
        <div className="flex flex-col w-full items-left gap-2 justify-between">
          <div className="bg-[#404040] rounded-lg p-[8px] lg:p-[16px] flex flex-row justify-between items-center flex-wrap">
            <div>
              <p className="text-[10px] font-medium">Rewards Available </p>
              <div className="flex flex-col items-start">
                <div className="flex flex-row gap-1 items-center">
                  <TokenAvatar
                    tokenImageUrl={OOGA_TOKEN_DETAILS?.tokenURI}
                    tokenName={OOGA_TOKEN_DETAILS?.symbol}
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
            {chainId ? (
              <Button
                className="h-[40px] p-0 leading-[40px] text-[13px] px-3! lg:px-[10px]! lg:min-w-[159px] lg:max-w-[159px] font-medium"
                disabled={Number(rewardsAmount) === 0 || !IS_STAKING_AVAILABLE}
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
              <ObConnectButton wrongNetworkLabel="Switch to Berachain" />
            )}
          </div>

          {isMobile && (
            <>
              <div className="flex flex-row pt-2 justify-between md:justify-start">
                <div className="flex-col text-left p-2 flex-1">
                  <div className="flex flex-col">
                    <div className="flex flex-row items-center! gap-1">
                      <p className="font-medium text-[10px] text-[#787878]">
                        bOOGA APY{' '}
                      </p>
                      <InfoTooltip
                        size={12}
                        textClasses="text-[10px]"
                        text="The rewards contract is snapshotted once per day. When you request the APY, here's what happens:
  The system calculates the average return from all previous snapshots.
  It adds the current return based on live contract data.
  Then it averages those values and multiplies the result by 365 (since snapshots are daily) to get the annualized APY.
  The return for each day is calculated like this:
   Tokens distributed during the cycle that includes that day ÷ Total allocations snapshotted on that day.
  This rolling average helps smooth out short-term volatility and gives you a more stable, long-term view of real yield.
  Therefore, sometimes even though the rewards have decreased compared to the previous cycle, the APY may be increased."
                      />
                    </div>
                    <div className="text-[20px] font-semibold">
                      {/*{IS_STAKING_AVAILABLE && apy*/}
                      {/*  ? formatWithSpaces(String(roundAmount(apy, 0))) || 0*/}
                      {/*  : 'XX'}*/}
                      {/*%*/}
                      0%
                    </div>
                  </div>
                </div>

                <div
                  className={`flex flex-col justify-center items-end text-right py-2 px-3 flex-1`}
                >
                  <div className="flex flex-row items-center! gap-1">
                    <p className="font-medium text-[10px] text-[#787878]">
                      % Allocation
                    </p>
                    <InfoTooltip
                      text="% of user allocated bOOGA to total allocated value"
                      size={12}
                      textClasses="text-[10px] text-left"
                    />
                  </div>
                  <div className="flex flex-row gap-1 items-center">
                    {isPercentageGrowPossible && (
                      <Image
                        src={`/icons/${formType === 'bond' ? 'arrow-up' : 'arrow-down'}.svg`}
                        alt="Arrow"
                        width={18}
                        height={18}
                      />
                    )}
                    <div
                      className={`text-[20px] font-semibold ${isPercentageGrowPossible ? (formType === 'bond' ? 'text-green-500' : 'text-red-500') : ''}`}
                    >
                      {percentage >= 0
                        ? percentage <= 100
                          ? `${percentage.toFixed(4)}%`
                          : '100+%'
                        : '0%'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-b border-[#404040] my-1" />
            </>
          )}

          <div className="flex flex-row pt-2 justify-between md:justify-start">
            {!isMobile && (
              <div className="flex-col text-left p-2 flex-1">
                <div className="flex flex-col">
                  <div className="flex flex-row items-center! gap-1">
                    <p className="font-medium text-[10px] text-[#787878]">
                      bOOGA APY{' '}
                    </p>
                    <InfoTooltip
                      size={12}
                      textClasses="text-[10px]"
                      text="The rewards contract is snapshotted once per day. When you request the APY, here's what happens:
The system calculates the average return from all previous snapshots.
It adds the current return based on live contract data.
Then it averages those values and multiplies the result by 365 (since snapshots are daily) to get the annualized APY.
The return for each day is calculated like this:
 Tokens distributed during the cycle that includes that day ÷ Total allocations snapshotted on that day.
This rolling average helps smooth out short-term volatility and gives you a more stable, long-term view of real yield.
Therefore, sometimes even though the rewards have decreased compared to the previous cycle, the APY may be increased."
                    />
                  </div>
                  <div className="text-[20px] font-semibold">
                    {IS_STAKING_AVAILABLE && apy
                      ? formatWithSpaces(String(roundAmount(apy, 0))) || 0
                      : 'XX'}
                    %
                  </div>
                </div>
              </div>
            )}

            <div
              className={`flex flex-col text-left px-3 py-2 flex-1 ${isMobile ? 'items-start' : 'items-center'}`}
            >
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
                  tokenImageUrl={OOGA_TOKEN_DETAILS?.tokenURI}
                  tokenName={OOGA_TOKEN_DETAILS?.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">
                  {formatTinyAmount(
                    formatBigIntTokenAmount(
                      oogaBalance?.value,
                      OOGA_TOKEN_DETAILS?.decimals,
                      undefined,
                      false,
                      2,
                    ),
                    undefined,
                    0.01,
                  )}
                </div>
              </div>
            </div>

            <div
              className={`flex flex-col justify-center items-end text-right py-2 px-3 flex-1`}
            >
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">
                  Unallocated bOOGA{' '}
                </p>
                <InfoTooltip
                  text="The current amount of unallocated bOOGA in your wallet"
                  size={12}
                  textClasses="text-[10px] text-left"
                />
              </div>
              <div className="flex flex-row gap-2 items-center">
                <TokenAvatar
                  tokenImageUrl={BONDED_OOGA_TOKEN_DETAILS?.tokenURI}
                  tokenName={BONDED_OOGA_TOKEN_DETAILS?.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">{boogaBalance}</div>
              </div>
            </div>
          </div>

          <div className="border-b border-[#404040] my-1" />

          <div
            className={`flex flex-row gap-2 ${Number(boogaBalance) > 0 && !isMobile ? 'justify-between' : 'justify-start'} items-center flex-wrap`}
          >
            <div
              className={`flex flex-col justify-center text-left p-2 flex-1`}
            >
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">
                  Allocated bOOGA{' '}
                </p>
                <InfoTooltip
                  text="The current amount of bOOGA you have allocated to the rewards module, i.e. the current amount of bOOGA which is earning rewards"
                  size={12}
                  textClasses="text-[10px]"
                />
              </div>
              <div className="flex flex-row gap-2 items-center justify-start">
                <TokenAvatar
                  tokenImageUrl={BONDED_OOGA_TOKEN_DETAILS?.tokenURI}
                  tokenName={BONDED_OOGA_TOKEN_DETAILS?.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">
                  {formatLargeNumber(allocationData.usersAllocation)}
                </div>
              </div>
            </div>

            <div
              className={`flex flex-col text-left px-3 py-2 flex-1 ${isMobile ? 'items-end' : 'items-center'}`}
            >
              <div className="flex flex-row items-center! gap-1">
                <p className="font-medium text-[10px] text-[#787878]">
                  Allocated Global
                </p>
                <InfoTooltip
                  text="The total amount of allocated bOOGA in contract"
                  size={12}
                  textClasses="text-[10px]"
                />
              </div>
              <div className="flex flex-row gap-1 items-center">
                <TokenAvatar
                  tokenImageUrl={BONDED_OOGA_TOKEN_DETAILS?.tokenURI}
                  tokenName={BONDED_OOGA_TOKEN_DETAILS?.symbol}
                  size={24}
                />
                <div className="text-[20px] font-semibold">
                  {formatLargeNumber(allocationData?.totalAllocation)}
                </div>
              </div>
            </div>

            {!isMobile && (
              <div
                className={`flex flex-col justify-center items-end text-right py-2 px-3 flex-1`}
              >
                <div className="flex flex-row items-center! gap-1">
                  <p className="font-medium text-[10px] text-[#787878]">
                    % Allocation
                  </p>
                  <InfoTooltip
                    text="% of user allocated bOOGA to total allocated value"
                    size={12}
                    textClasses="text-[10px] text-left"
                  />
                </div>
                <div className="flex flex-row gap-1 items-center">
                  {isPercentageGrowPossible && (
                    <Image
                      src={`/icons/${formType === 'bond' ? 'arrow-up' : 'arrow-down'}.svg`}
                      alt="Arrow"
                      width={18}
                      height={18}
                    />
                  )}
                  <div
                    className={`text-[20px] font-semibold ${isPercentageGrowPossible ? (formType === 'bond' ? 'text-green-500' : 'text-red-500') : ''}`}
                  >
                    {percentage >= 0
                      ? percentage <= 100
                        ? `${percentage.toFixed(4)}%`
                        : '100+%'
                      : '0%'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      }
    />
  )
}

export default BondingStats
