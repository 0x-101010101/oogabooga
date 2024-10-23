import ObWrapper from '@/app/oogabucks/ob-wrapper'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import Confetti from '@/components/confeti/confetti'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { OOGA_BUCKS_CONVERTER_ABI } from '@/lib/abi/oogabucks-converter'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'

const Balance = () => {
  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const { data, isFetching } = useTokenBalance({ token: CONFIG.OOGA_BUCK })

  const { writeContract, isPending } = useObWriteContract({
    successMessage: 'Succsessfully swapped OogaBucks to USDC',
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] })
      setConfettiVisible(true)
      playOogaBooga()
    },
  })

  const swapToUsdc = () => {
    if (!data || !data.value) return

    writeContract({
      address: CONFIG.OOGA_BUCK_CONVERTER,
      abi: OOGA_BUCKS_CONVERTER_ABI,
      functionName: 'convert',
      args: [CONFIG.ARB_USDC_ADDRESS, data.value],
    })
  }

  return (
    <ObWrapper className="w-full md:w-[560px] flex !flex-col !gap-4">
      <h4 className="text-white font-medium text-[21px] md:text-[26px] w-full text-center">
        Redeem Ooga Bucks 1:1 for USDC {'  '}
        <Image
          src="/token-logos/usdc-arbitrum.png"
          alt="USDC Arbitrum"
          width={32}
          height={32}
          className="mt-[-6px]"
        />
      </h4>
      <div className="min-w-[320px] flex flex-col md:flex-row gap-1 w-full justify-between items-center pb-[8px] ">
        <div className="flex flex-col justify-center items-center md:items-start">
          <div className="flex flex-row gap-2">
            <p className="text-[#787878] text-[15px] font-medium">
              Ooga Bucks Balance
            </p>
            <AddToWallet
              address={CONFIG.OOGA_BUCK}
              decimals={18}
              symbol="OOGABUCK"
            />
          </div>
          <div className="flex flex-row gap-1 items-baseline">
            <Image
              src="/token-logos/oogabucks.png"
              alt="Ooga Bucks"
              width={24}
              height={24}
            />{' '}
            <p className="font-medium text-white text-[35px]">
              {isFetching ? (
                <Skeleton className="h-[35px] w-[100px]" />
              ) : (
                formatBigIntTokenAmount(data?.value, data?.decimals)
              )}
            </p>
          </div>
        </div>
        <Button
          disabled={!data || !data.value}
          className="w-[200px] md:w-[180px]"
          size="sm"
          onClick={swapToUsdc}
          isLoading={isPending}
        >
          Redeem
        </Button>
      </div>
      <Confetti />
    </ObWrapper>
  )
}

export default Balance
