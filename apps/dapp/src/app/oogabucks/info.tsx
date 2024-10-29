import Image from 'next/image'
import ObWrapper from './ob-wrapper'

const Info = () => {
  return (
    <ObWrapper className=" max-w-[560px] flex !flex-col !gap-4">
      <div className="flex flex-col gap-[20px] ">
        <div className="flex flex-row gap-2 items-center">
          <h1 className="text-white font-medium text-[35px]">
            How to Earn Ooga Bucks{' '}
          </h1>{' '}
          <Image
            src="/token-logos/oogabucks.png"
            alt="Ooga Bucks"
            width={24}
            height={24}
          />
        </div>
        <div>
          <p className="text-white text-[15px] font-medium">
            1. Mention Ooga Booga in any post on X
          </p>
          <p className="text-[13px] text-textSecondary">
            To be "scoutable", your post must contain the words "Ooga Booga" or
            discuss the Ooga Booga in any capacity.
          </p>
        </div>
        <div>
          <p className="text-white text-[15px] font-medium">
            2. Get scouted by the official Ooga Booga account
          </p>
          <p className="text-[13px] text-textSecondary">
            If your post is scouted, you will receive a link to redeem the
            rewards underneath your post.
          </p>
        </div>
        <div>
          <p className="text-white text-[15px] font-medium">
            3. Connect your wallet to redeem
          </p>
          <p className="text-[13px] text-textSecondary">
            Click the link, connect your wallet, and follow instructions to
            redeem Ooga Bucks.
          </p>
        </div>
      </div>
      <div className="pl-[40px]">
        <Image
          src="/bera-researcher.png"
          alt="Bera Researcher"
          width={325}
          height={212}
          className="min-w-[325px]"
        />
      </div>
    </ObWrapper>
  )
}

export default Info
