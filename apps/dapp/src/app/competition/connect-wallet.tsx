import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { berachainTestnetbArtio } from 'viem/chains'

const ConnectWallet = () => {
  return (
    <div className="flex flex-col justify-start items-center gap-1 text-center">
      <h1 className="text-white font-medium text-[26px] md:text-[35px] w-[300px] md:w-full">
        Join the trading battle with Ooga Booga!
      </h1>
      <p className="text-[#787878] text-[13px] md:text-[20px] mb-4  w-[300px] md:w-full">
        Connect wallet to start trading and take part in the competition
      </p>
      <ObConnectButton
        buttonClassName="h-[50px]"
        customChainIds={[berachainTestnetbArtio.id]}
      />
    </div>
  )
}

export default ConnectWallet
