import FrequencyTypeField from '@/app/strategies/components/dca-form/frequency-type-field'
import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import ObInput from '@/components/ob-input/ob-input'
import { useMemo } from 'react'
import { Controller } from 'react-hook-form'
import { FrequencyTypeLimits } from '../../lib/constants'

const FrequencyField = () => {
  const dcaForm = useDcaFormContext()
  const frequencyType = dcaForm.watch('frequencyType')

  const maxAmountLimit = useMemo(() => {
    return FrequencyTypeLimits[frequencyType] ?? 100
  }, [frequencyType])

  return (
    <Controller
      name="frequency"
      control={dcaForm.control}
      render={({ field }) => (
        <ObInput
          containerClassName="w-full"
          endAdornment={<FrequencyTypeField />}
          label="Every"
          field={field}
          allowDecimals={false}
          maxAmount={maxAmountLimit}
        />
      )}
    />
  )
}

export default FrequencyField
