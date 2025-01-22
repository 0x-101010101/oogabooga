import type { ReactNode } from 'react'

const TradeInstrItem = ({
  title,
  description,
}: { title: string; description: ReactNode }) => {
  return (
    <div>
      <p className="text-[15px]">{title}</p>
      <p className="text-[#787878] text-[13px]">{description}</p>
    </div>
  )
}

export default TradeInstrItem
