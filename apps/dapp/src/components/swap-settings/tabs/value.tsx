import type { ReactNode } from 'react'
import { capitalizeFirstLetter } from '@/lib/utils'

type CustomFieldProps = {
  isActive: boolean
  customValueComponent?: ReactNode
  tab: string | { value: string; name: string }
  measure?: string
}

const Value = ({
  isActive,
  customValueComponent,
  tab,
  measure,
}: CustomFieldProps) => {
  return customValueComponent ? (
    isActive ? (
      customValueComponent
    ) : null
  ) : (
    <p
      className={`text-[13px] ${isActive ? 'text-primary-foreground' : 'text-white'}`}
    >
      {typeof tab === 'string'
        ? (measure ?? '')
        : capitalizeFirstLetter(tab.value)}{' '}
    </p>
  )
}

export default Value
