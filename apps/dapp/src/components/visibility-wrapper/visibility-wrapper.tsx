import type { ReactNode } from 'react'

interface VisibilityWrapperProps {
  children: ReactNode
  isHidden: boolean
  className?: string
}

const VisibilityWrapper = ({
  children,
  isHidden,
  className = '',
}: VisibilityWrapperProps) => {
  return (
    <div className={`${isHidden ? 'hidden' : ''} ${className}`.trim()}>
      {children}
    </div>
  )
}

export default VisibilityWrapper
