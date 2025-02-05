import {
  COMPETITION_TABS,
  OB_LEDGER_DESCRIPTION,
} from '@/app/competition/constant'
import PrizeItem from '@/app/competition/instruction/prize-item'
import TradeInstrItem from '@/app/competition/instruction/trade-instr-item'
import LeaderboardBadge from '@/app/competition/leaderboard/leaderboard-badge'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObTooltip from '@/components/ob-tooltip/ob-tooltip'
import { Button } from '@/components/ui/button'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { DEFAULT_TO_TOKEN } from '@/lib/constants'
import { getExplorerLink } from '@/lib/utils'
import Image from 'next/image'
import Link from 'next/link'

type InstructionProps = {
  setCurrentTab: (tab: string) => void
}

const REWARDS = [
  { place: '1st', prize: '3,000' },
  { place: '2nd', prize: '2,000' },
  { place: '3rd', prize: '1,000' },
  { place: '4th', prize: '500' },
  { place: '5th', prize: '400' },
  { place: '6th', prize: '300' },
  { place: '7th', prize: '250' },
  { place: '8th', prize: '200' },
  { place: '9th', prize: '150' },
  { place: '10th', prize: '100' },
]

const ADDITIONAL_REWARDS = [
  {
    title: 'Best Video',
    value: '700',
    description:
      'Awarded to the participant who creates the best video explaining the competition and posts it on X.',
  },
  {
    title: 'Best Thread/Informative Graphic/Explainer',
    value: '500',
    description:
      "Given to the participant who shares the most engaging and well-designed thread, infographic, or text-based explainer about the competition on X (judge's choice).",
  },
  {
    title: 'Most Creative Trade Strategy',
    value: '1,000',
    description:
      'Awarded to the participant who shares the most creative and strategic trading idea on Twitter (judges’ choice).',
  },
  {
    title: 'Random Participation Rewards',
    value: '900',
    description:
      'Randomly distributed to 9 participants who execute at least one trade during the competition.',
  },
  {
    title: 'Best Trade Story or Meme',
    value: '800',
    description:
      'Encourages creativity by rewarding the best trade story or meme posted on Twitter (community vote).',
  },
  {
    title: 'Largest Total Trading Volume',
    value: '800',
    description:
      'Awarded to the trader with the highest cumulative trading volume throughout the entire competition.',
  },
  {
    title: 'One Pair Warrior',
    value: '800',
    description:
      'Given to the participant who interacts with only one trading pair and ends up with the highest BERA balance.',
  },
  {
    title: 'Most Trades Executed',
    value: '700',
    description:
      'Awarded to the participant with the highest number of trades executed during the competition.',
  },
  {
    title: 'Bot Trader',
    value: '700',
    description:
      'Awarded to the participant with the longest streak of consecutive trades, each no more than 60 seconds apart.',
  },
  {
    title: 'Random Draw from Non-Top-50',
    value: '600',
    description:
      '$150 each for 4 participants randomly selected from outside the top 50.',
  },
  {
    title: 'Volume Power Hour Champion',
    value: '600',
    description:
      'Awarded to the trader with the highest trading volume during a pre-announced one-hour period (announced in Discord).',
  },
  {
    title: 'Lucky Trader',
    value: '500',
    description:
      'Given to the first trader to execute a trade within a secret, pre-announced minute (e.g., “Trade exactly at 2:13 PM”).',
  },
  {
    title: 'First to Complete 69,696 Trades',
    value: '500',
    description: 'Awarded to the first participant to execute 69,696 trades.',
  },
  {
    title: 'Early Bird Participant',
    value: '300',
    description:
      'Randomly awarded to one of the first 100 participants to start trading during the competition.',
  },
  {
    title: 'Late-Game Hustler',
    value: '300',
    description:
      'Awarded to a participant with high trading volume or activity in the final 24 hours of the competition.',
  },
  {
    title: '69th Trader',
    value: '300',
    description: 'Awarded to the 69th trader of the competition.',
  },
]

const Instruction = ({ setCurrentTab }: InstructionProps) => {
  const { isMobile } = usePageSize()
  const { chainId } = useObConfig()
  return (
    <div className="mx-4 lg:mx-0 relative">
      <div className="flex flex-row gap-4 max-w-[1280px] pt-0 mt-2! mx-2 pr-1">
        <ObWrapper className="w-full flex-col! gap-4! items-center!">
          <div className="flex flex-col lg:flex-row justify-between items-start w-full pt-7">
            <div className="flex flex-col gap-4">
              <h1 className="text-white font-medium text-[26px] md:text-[35px] leading-[29px] md:leading-[38px]">
                Join the Trade-A-Thon <br /> with Ooga Booga!
              </h1>
              <p className="text-[20px] text-white">
                <span className="text-primary">20,000 HONEY</span> in Rewards
              </p>
              <p className="text-[#787878] text-[13px]">
                At the end of the competition, participants
                <br /> with the highest BERA balance will win!
                <InfoTooltip
                  text="Rewards will be distributed on Berachain Mainnet"
                  imgClasses="ml-2"
                />
              </p>
              <Button
                className="w-fit mt-4"
                onClick={() => setCurrentTab(COMPETITION_TABS[0].value)}
              >
                Trade Now!
              </Button>
            </div>
            <div className="flex flex-row justify-between">
              <PrizeItem place="1st" prize="3,000" />
              <PrizeItem place="2nd" prize="2,000" />
              <PrizeItem place="3rd" prize="1,000" />
            </div>
          </div>
          <div className="h-[1px] bg-[#404040] w-full my-6" />
          <div className="flex flex-col gap-2 w-full mt-4">
            <h4 className="text-white  text-[16px] md:text-[26px] leading-[29px] md:leading-[38px]">
              Top 50 Traders
            </h4>

            <div className="flex flex-col lg:flex-row gap-2">
              <div className="flex-1 bg-[#262626] rounded-lg p-2 px-4">
                <table className="w-full text-[14px] ">
                  <thead className="text-[12px] text-[#787878] font-normal mb-2 border-b border-[#404040]">
                    <tr>
                      <th className="text-left pb-2">Rank</th>
                      <th className="text-right pb-2">Reward</th>
                    </tr>
                  </thead>
                  <tbody>
                    {REWARDS.slice(0, 6).map((trader, i) => (
                      <tr key={i} className="h-[38px] text-white">
                        <td className="text-left ">
                          <div className="flex flex-row gap-1 items-center">
                            <LeaderboardBadge rank={i + 1} />{' '}
                            <p>{trader.place}</p>
                          </div>
                        </td>
                        <td className="text-right pl-2">
                          <div className="flex flex-row gap-1 items-center justify-end">
                            <Image
                              src={DEFAULT_TO_TOKEN.tokenURI}
                              alt="Honey"
                              width={16}
                              height={16}
                            />
                            <p>{trader.prize} HONEY</p>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex-1 bg-[#262626] rounded-lg p-2 px-4">
                <table className="w-full text-[14px] ">
                  <thead className="text-[12px] text-[#787878] font-normal mb-2 border-b border-[#404040]">
                    <tr>
                      <th className="text-left pb-2">Rank</th>
                      <th className="text-right pb-2">Reward</th>
                    </tr>
                  </thead>
                  <tbody>
                    {REWARDS.slice(6, 10).map((reward, i) => (
                      <tr key={i} className="h-[38px] text-white">
                        <td className="text-left ">
                          <div className="flex flex-row gap-1 items-center">
                            <LeaderboardBadge rank={i + 5} />{' '}
                            <p>{reward.place}</p>
                          </div>
                        </td>
                        <td className="text-right pl-2">
                          <div className="flex flex-row gap-1 items-center justify-end">
                            <Image
                              src={DEFAULT_TO_TOKEN.tokenURI}
                              alt="Honey"
                              width={16}
                              height={16}
                            />
                            <p>{reward.prize} HONEY</p>
                          </div>
                        </td>
                      </tr>
                    ))}
                    <tr key="last-row" className="h-[38px] text-white">
                      <td className="text-left ">
                        <div className="flex flex-row gap-1 items-center">
                          <LeaderboardBadge rank={4} />
                          <p>11th-50th</p>
                        </div>
                      </td>
                      <td className="text-right pl-2">
                        {isMobile ? (
                          <div className="flex flex-row gap-1 items-center justify-end">
                            <p>from 90 to 10 HONEY</p>
                          </div>
                        ) : (
                          <div className="flex flex-row gap-1 items-center justify-end">
                            <p>from </p>
                            <Image
                              src={DEFAULT_TO_TOKEN.tokenURI}
                              alt="Honey"
                              width={16}
                              height={16}
                            />
                            <p>90 HONEY to </p>
                            <Image
                              src={DEFAULT_TO_TOKEN.tokenURI}
                              alt="Honey"
                              width={16}
                              height={16}
                            />
                            <p>10 HONEY </p>
                          </div>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full mt-9">
            <h4 className="text-white  text-[16px] md:text-[26px] leading-[29px] md:leading-[38px]">
              Bounties
            </h4>
            <div className="catalog-list mt-1">
              {ADDITIONAL_REWARDS.map((reward, index) => (
                <div
                  key={index}
                  className="catalog-item  hover:bg-[#404040] cursor-pointer"
                >
                  <ObTooltip
                    trigger={
                      <div className="flex flex-col justify-between h-[90px]">
                        <p className="text-[#787878] text-[13px] font-medium w-full text-left">
                          {reward.title}
                        </p>
                        <div className="flex flex-row gap-2 items-center w-full justify-end">
                          <Image
                            src={DEFAULT_TO_TOKEN.tokenURI}
                            alt="Honey"
                            width={16}
                            height={16}
                          />

                          <p className="text-[20px] text-white">
                            {reward.value} {isMobile ? '' : 'HONEY'}
                          </p>
                        </div>
                      </div>
                    }
                    text={reward.description}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="text-white mt-2 w-full">
            <h4 className="text-white  text-[16px] md:text-[26px] leading-[29px] md:leading-[38px]">
              Rules
            </h4>

            <div className="flex flex-col md:flex-row justify-between gap-4 md:gap-2 pb-6 mt-6">
              <TradeInstrItem
                title="Join via X"
                description="Connect your X account to participate."
              />
              <TradeInstrItem
                title="Connect your wallet and get BERA"
                description={
                  <>
                    Your account will be funded with 1 BERA, which is kept track
                    on{' '}
                    <Link
                      href={getExplorerLink(
                        CONFIG.TRADING_LEDGER_CONTRACT,
                        'address',
                        chainId,
                      )}
                      target="_blank"
                      className="underline hover:text-white"
                    >
                      OBLedger
                    </Link>{' '}
                    <InfoTooltip size={15} text={OB_LEDGER_DESCRIPTION} />.
                  </>
                }
              />
              <TradeInstrItem
                title="Length"
                description="This competition lasts until Berachain mainnet."
              />
            </div>
          </div>
        </ObWrapper>
      </div>
    </div>
  )
}

export default Instruction
