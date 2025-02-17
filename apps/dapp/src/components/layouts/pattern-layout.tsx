import type React from 'react'

interface PatternLayoutProps {
  children: React.ReactNode
}

const PatternLayout: React.FC<PatternLayoutProps> = ({ children }) => {
  return (
    <div
      className="flex flex-1 justify-center items-center py-2"
      style={{
        background: `url('/pattern.png') repeat black`,
      }}
    >
      {children}
    </div>
  )
}

export default PatternLayout
