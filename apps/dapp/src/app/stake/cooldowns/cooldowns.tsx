import CooldownTable from '@/app/stake/cooldowns/cooldown-table'
import ObCard from '@/components/ob-card/ob-card'
import React from 'react'

const Cooldowns = () => {
  return (
    <ObCard
      containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
      contentClasses="pb-2 border-none"
      content={<CooldownTable />}
    />
  )
}

export default Cooldowns
