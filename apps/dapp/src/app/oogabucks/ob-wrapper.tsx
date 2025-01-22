import type React from 'react'
import type { CSSProperties, ReactNode } from 'react'

interface ObWrapperProps {
  children: ReactNode
  className?: string
  style?: CSSProperties
}

const ObWrapper: React.FC<ObWrapperProps> = ({
  children,
  className,
  style,
}) => {
  return (
    <div
      className={`rounded-2xl bg-[#1A1A1A] border border-[#404040] p-[20px] flex flex-col gap-[10px] ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}

export default ObWrapper
