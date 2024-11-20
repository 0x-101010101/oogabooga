import { OOGA_BUCKS_DESCRIPTION_LINK } from '@/app/oogabucks/constant'
import VerificationCode from '@/app/oogabucks/rewards/verification-code'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { IS_DEV_ENV } from '@/config/env'
import Image from 'next/image'
import Link from 'next/link'
import { arbitrum, arbitrumSepolia } from 'viem/chains'

type RewardsStateProps = {
  isConnected: boolean
  passPhrase: string | undefined
}

const RewardsState = ({ isConnected, passPhrase }: RewardsStateProps) => {
  return (
    <>
      <h1 className="text-white font-medium text-[21px] md:text-[35px] w-full text-center">
        {isConnected ? (
          <>
            <span>You are eligible for</span> <br />
            <span>6.9 Ooga Bucks</span>
          </>
        ) : (
          <>
            <span>Ooga Bucks Dashboard</span>
          </>
        )}
        {isConnected && (
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
            className="ml-2"
          />
        )}
      </h1>
      <p className="text-[#787878] text-[13px] mb-[4px] text-center">
        {isConnected ? (
          <>
            Please copy the following code and reply under the same X thread
            from the scouter for verification (wait up to 10 mins after
            replying). See here for more information:
            {'   '}
            {'  '}
            <Link href={OOGA_BUCKS_DESCRIPTION_LINK}>
              <Image
                src="/logos/x.png"
                alt="Twitter"
                width={20}
                height={20}
                className="hover:opacity-80 cursor-pointer"
              />
            </Link>
          </>
        ) : (
          <>
            Learn more about Ooga Bucks here:
            {'   '}
            {'  '}
            <Link href={OOGA_BUCKS_DESCRIPTION_LINK}>
              <Image
                src="/logos/x.png"
                alt="Twitter"
                width={20}
                height={20}
                className="hover:opacity-80 cursor-pointer"
              />
            </Link>
          </>
        )}
      </p>{' '}
      {isConnected ? (
        <VerificationCode pathPhrase={passPhrase} />
      ) : (
        <div className="flex flex-col items-center gap-3">
          <ObConnectButton
            allowedChainID={IS_DEV_ENV ? arbitrumSepolia.id : arbitrum.id}
          />
          <div className="flex flex-row gap-1 text-white items-center">
            <Image
              src="/logos/arbitrum.png"
              alt="Arbitrum"
              width={20}
              height={20}
            />
            <p className="text-[13px] text-textSecondary font-medium">
              Arbitrum
            </p>
            <InfoTooltip
              text="Ooga Bucks is live on Arbitrum"
              textClasses="text-[#787878] text-[13px] mb-[4px]"
              size={18}
              imgClasses="mt-[-3px]"
            />
          </div>
        </div>
      )}
    </>
  )
}

export default RewardsState
