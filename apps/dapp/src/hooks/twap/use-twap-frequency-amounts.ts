import type { Token } from '@/api/ob-api/types'
import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import { getFrequencyInSeconds } from '@/app/strategies/lib/types'
import { useCallback, useMemo } from 'react'
import { parseUnits } from 'viem'

export const useTwapFrequencyAmounts = (fromToken: Token) => {
  const dcaForm = useDcaFormContext()

  const fromTokenAmount = dcaForm.watch('fromTokenAmount')
  const quantity = dcaForm.watch('quantity')
  const frequency = dcaForm.watch('frequency')
  const frequencyType = dcaForm.watch('frequencyType')

  const clearFormState = useCallback(() => {
    dcaForm.setValue('fromTokenAmount', '')
    dcaForm.setValue('frequency', '1')
    dcaForm.setValue('frequencyType', 'minute')
    dcaForm.setValue('styledFromTokenAmount', '')
    dcaForm.setValue('fromTokenAmount', '')
    dcaForm.setValue('styledQuantity', '1')
  }, [dcaForm])

  return useMemo(() => {
    const frequencyInSeconds = getFrequencyInSeconds(
      Math.ceil(Number(frequency)).toString(),
      frequencyType,
    )

    const totalAmount = BigInt(
      parseUnits(fromTokenAmount ?? '0', fromToken.decimals ?? 18),
    )

    const perIterationAmount =
      Number(quantity) > 0 ? totalAmount / BigInt(quantity) : BigInt(0)

    return {
      frequency,
      frequencyInSeconds,
      fromTokenAmount,
      quantity,
      totalAmount,
      perIterationAmount,
      clearFormState,
    }
  }, [
    frequencyType,
    frequency,
    fromTokenAmount,
    quantity,
    fromToken.decimals,
    clearFormState,
  ])
}
