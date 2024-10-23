import Image from 'next/image'
import ObWrapper from './ob-wrapper'

const Info = () => {
  return (
    <ObWrapper className=" max-w-[560px] flex !flex-col !gap-4">
      <div className="flex flex-col gap-[20px] ">
        <h1 className="text-white font-medium text-[35px]">
          How to Earn Ooga Bucks{' '}
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
          />
        </h1>
        <div>
          <p className="text-white text-[15px] font-medium">
            Mention Ooga Booga in Your Post in X/Twitter
          </p>
          <p className="text-[13px] text-textSecondary">
            To be eligible for a reward, your post must contain the words “Ooga
            Booga” or discuss the topic directly
          </p>
        </div>
        <div>
          <p className="text-white text-[15px] font-medium">
            Get Scouted by the Ooga Booga Team
          </p>
          <p className="text-[13px] text-textSecondary">
            If your post is scouted, you may receive a link to redeem the
            rewards
          </p>
        </div>
        <div>
          <p className="text-white text-[15px] font-medium">
            Connect your wallet to redeem
          </p>
          <p className="text-[13px] text-textSecondary">
            Click the link, connect your wallet, and follow instructions to
            redeem Ooga Bucks.
          </p>
        </div>
      </div>
      <Image
        src="/bera-researcher.png"
        alt="Bera Researcher"
        width={325}
        height={212}
        className="min-w-[325px]"
      />
    </ObWrapper>
  )
}

export default Info
