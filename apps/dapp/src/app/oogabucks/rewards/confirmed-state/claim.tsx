import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { IS_DEV_ENV } from '@/config/env'
import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useObSound } from '@/hooks/use-ob-sound'
import { isArbitrum } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import type { Signature } from '@oogabooga/oogabucks-api/src/type'
import { useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { arbitrum, arbitrumSepolia } from 'viem/chains'
import { useAccount } from 'wagmi'

type ClaimProps = {
  calldata: Signature
}

const Claim = ({ calldata }: ClaimProps) => {
  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const { address, chainId } = useAccount()
  const isConnected = address && isArbitrum(chainId)

  const { sendTransaction, isPending } = useObSendTransaction({
    successMessage: 'Claimed successfully',
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] })
      queryClient.invalidateQueries({ queryKey: ['readContract'] })
      setConfettiVisible(true)
      playOogaBooga()
    },
  })

  const handleClaim = async () => {
    sendTransaction({
      to: calldata.to,
      value: 0n,
      data: calldata.calldata,
    })
  }

  return (
    <div className="flex flex-col justify-center items-center w-full h-full">
      <h1 className="text-white font-medium text-[21px] md:text-[35px] w-full text-center">
        Claim 6.9 Ooga Bucks{' '}
        <Image
          src="/token-logos/oogabucks.png"
          alt="Ooga Bucks"
          width={24}
          height={24}
        />
      </h1>

      {isConnected ? (
        <Button
          className="px-4 mt-4 w-[200px]"
          onClick={handleClaim}
          isLoading={isPending}
        >
          Claim
        </Button>
      ) : (
        <ObConnectButton
          allowedChainID={IS_DEV_ENV ? arbitrumSepolia.id : arbitrum.id}
        />
      )}
    </div>
  )
}

export default Claim
