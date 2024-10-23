import VerificationCode from '@/app/oogabucks/rewards/verification-code'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { SOCIAL_MEDIA_LINKS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'
import { arbitrumSepolia } from 'viem/chains'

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
            <span> You are eligible for</span> <br />
            <span>25 Ooga Bucks{'  '}</span>
          </>
        ) : isConnected ? (
          'Ooga Bucks'
        ) : (
          <>
            <span>Please connect your wallet</span> <br />{' '}
            <span>to redeem</span>
          </>
        )}
        {isConnected && (
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
          />
        )}
      </h1>
      <p className="text-[#787878] text-[13px] mb-[4px] text-center">
        {isConnected ? (
          'Please copy the following code and reply under the same X thread for verification'
        ) : (
          <>
            Mention Ooga Booga in any context on an X post for the chance to be
            scouted by a member of our team! More details here
            {'   '}
            {'  '}
            <Link href={SOCIAL_MEDIA_LINKS.twitter}>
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
          <ObConnectButton allowedChainID={arbitrumSepolia.id} />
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
              text="We need Arbitrum so users can instantly swap Ooga Bucks for Arbitrum USDC if they wish. However, those who hold Ooga Bucks until TGE will receive a surprise."
              header="Why do we need Arbitrum here?"
              textClasses="text-[#787878] text-[13px] mb-[4px]"
              size={18}
            />
          </div>
        </div>
      )}
    </>
  )
}

export default RewardsState
