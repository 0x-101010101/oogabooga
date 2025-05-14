import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import ObInput from '@/components/ob-input/ob-input'
import { useEffect } from 'react'
import { Controller } from 'react-hook-form'

const QuantityField = () => {
  const dcaForm = useDcaFormContext()

  const styledQuantity = dcaForm.watch('styledQuantity')
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    dcaForm.setValue('quantity', styledQuantity.replace(/\s+/g, ''))
  }, [styledQuantity])

  return (
    <Controller
      name="styledQuantity"
      control={dcaForm.control}
      render={({ field }) => (
        <ObInput
          containerClassName="w-full"
          endAdornment={
            <p className="text-[13px] font-normal bg-[#404040]">Orders</p>
          }
          label="Over"
          field={field}
          allowDecimals={false}
          maxAmount={100}
        />
      )}
    />
  )
}

export default QuantityField
