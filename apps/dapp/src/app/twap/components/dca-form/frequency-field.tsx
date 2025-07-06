import { useMemo } from 'react'
import { Controller } from 'react-hook-form'
import FrequencyTypeField from '@/app/twap/components/dca-form/frequency-type-field'
import { useDcaFormContext } from '@/app/twap/hooks/use-dca-form-context'
import ObInput from '@/components/ob-input/ob-input'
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
