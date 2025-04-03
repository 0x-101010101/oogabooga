import { useFinalizeRedeem } from '@/app/bond/hooks/use-finalize-redeem'
import { Button } from '@/components/ui/button'
import { IS_STAKING_AVAILABLE } from '@/config/env'

type ClaimButtonProps = {
  index: number
  onSuccess: () => void
}

const ClaimButton = ({ index, onSuccess }: ClaimButtonProps) => {
  const { claim, isPending: isClaimPending } = useFinalizeRedeem({ onSuccess })

  return (
    <Button
      className="h-[30px] p-0 leading-[30px] text-[12px] px-[10px]! w-[60px]"
      onClick={() => claim(index)}
      isLoading={isClaimPending}
      loaderSize={20}
      disabled={!IS_STAKING_AVAILABLE}
    >
      Claim
    </Button>
  )
}

export default ClaimButton
