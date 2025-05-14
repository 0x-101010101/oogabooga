import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import { FrequencyTypeLabels } from '@/app/strategies/lib/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Controller } from 'react-hook-form'

const FrequencyTypeField = () => {
  const dcaForm = useDcaFormContext()

  const frequencyType = dcaForm.watch('frequencyType')

  return (
    <Controller
      name="frequencyType"
      control={dcaForm.control}
      render={({ field }) => (
        <Select
          defaultValue={FrequencyTypeLabels.minute}
          value={field.value}
          onValueChange={field.onChange}
        >
          <SelectTrigger className="pr-0">
            <div className="flex flex-row">
              <p className="leading-[30px] m-0 mr-1 capitalize">
                {frequencyType}
              </p>
            </div>
          </SelectTrigger>
          <SelectContent>
            {Object.values(FrequencyTypeLabels).map((frequency) => (
              // @ts-ignore
              <SelectItem key={frequency} value={frequency}>
                <div className="flex flex-row">
                  <p className="leading-[30px] m-0">{frequency}</p>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  )
}

export default FrequencyTypeField
