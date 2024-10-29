import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { OOGA_BUCKS_CONVERTER_ABI } from '@/lib/abi/oogabucks-converter'
import { formatBigIntTokenAmount, handleAmountInputChange } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'
import { parseUnits } from 'viem'

const Redeem = () => {
  const stakeForm = useStakeFormContext()
  const [isFocused, setIsFocused] = useState<boolean>(false)

  const redeemOogaBucksAmount = stakeForm.watch('redeemOogaBucksAmount')

  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const { data } = useTokenBalance({ token: CONFIG.OOGA_BUCK })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.setValue(
      'redeemOogaBucksAmount',
      formatBigIntTokenAmount(data?.value, data?.decimals),
    )
  }, [data])

  const { writeContract, isPending } = useObWriteContract({
    successMessage: `Successfully redeemed ${redeemOogaBucksAmount} Ooga Bucks for ${redeemOogaBucksAmount} USDC`,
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
      args: [
        CONFIG.ARB_USDC_ADDRESS,
        parseUnits(redeemOogaBucksAmount.replace(/\s+/g, ''), data.decimals),
      ],
    })
  }

  return (
    <div
      // className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden ${errorMessage ? 'border-error' : ''}`}
      className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''} overflow-hidden bg-[#404040] w-[200px]`}
    >
      <Controller
        name="redeemOogaBucksAmount"
        control={stakeForm.control}
        render={({ field }) => {
          return (
            <Input
              {...field}
              onChange={(e) => handleAmountInputChange(e, field.onChange)}
              disabled={!data || !data.value}
              className="rounded-l-none w-[100px]"
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
            />
          )
        }}
      />
      <Button
        disabled={
          !data ||
          !data.value ||
          isPending ||
          redeemOogaBucksAmount === '' ||
          Number(redeemOogaBucksAmount.replace(/\s+/g, '')) === 0 ||
          Number(redeemOogaBucksAmount.replace(/\s+/g, '')) >
            Number(formatBigIntTokenAmount(data?.value, data?.decimals))
        }
        className="w-[200px] md:w-[180px] mt-[4px] mr-[3px]"
        size="sm"
        onClick={swapToUsdc}
        isLoading={isPending}
      >
        Redeem
      </Button>
    </div>
  )
}

export default Redeem
