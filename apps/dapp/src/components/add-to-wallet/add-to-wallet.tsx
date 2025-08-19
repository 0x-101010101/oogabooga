import Image from 'next/image'
import type { Address } from 'viem'
import { useWalletClient } from 'wagmi'
import Toast from '@/components/toast/toast'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { toast } from '@/components/ui/use-toast'
import { USER_REJECTED_ERROR_MESSAGE } from '@/lib/constants/constants'
import { logger } from '@/lib/pino'

type AddToWalletProps = {
  size?: number
  address: Address
  decimals: number
  symbol?: string
  image?: string
  containerClasses?: string
}

const AddToWallet = ({
  size,
  address,
  decimals,
  symbol = '',
  image,
  containerClasses,
}: AddToWalletProps) => {
  const walletClient = useWalletClient()

  const addToWallet = async (
    e: React.MouseEvent<HTMLImageElement, MouseEvent>,
  ) => {
    e.stopPropagation()

    try {
      await walletClient?.data?.watchAsset({
        type: 'ERC20',
        options: {
          address,
          decimals,
          symbol,
          image,
        },
      })
    } catch (error) {
      // @ts-expect-error
      if (error?.message.includes('User rejected the request.')) {
        toast({
          description: Toast({
            text: USER_REJECTED_ERROR_MESSAGE,
            type: 'warning',
          }),
        })
      } else {
        logger.error(error)
      }
    }
  }

  if (!walletClient.data) return null

  return (
    <div className={`flex flex-row gap-1 ${containerClasses ?? ''}`}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Image
              src="/icons/wallet-gray.svg"
              alt="Add to wallet"
              width={size ?? 20}
              height={size ?? 20}
              className="cursor-pointer hover:opacity-70"
              onClick={(e) => addToWallet(e)}
            />
          </TooltipTrigger>
          <TooltipContent>
            <p>Add token to wallet</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}

export default AddToWallet
