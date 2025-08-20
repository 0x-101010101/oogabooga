import { redirect } from 'next/navigation'
import BondFormProvider from '@/app/bond/bond-form-provider'
import BondTypeTabs from '@/app/bond/bond-type-tabs'
import Confetti from '@/components/confeti/confetti'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import PatternLayout from '@/components/layouts/pattern-layout'
import ObCard from '@/components/ob-card/ob-card'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { isBeraChain } from '@/lib/utils'

const Page = () => {
  if (!isBeraChain(DEFAULT_CHAIN_ID)) {
    redirect('/')
  }

  return (
    <PatternLayout>
      <div className="w-full p-4 2xl:px-6! flex flex-col items-center justify-center">
        <ObCard
          containerClasses="mb-4! flex flex-col flex-1  w-full max-w-[463px]  lg:min-w-[520px] xl:min-w-[1200px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]! pb-0! py-0!"
          contentClasses="flex flex-col justify-start items-center border-none grow py-0! px-0!"
          content={
            <div className="w-full flex flex-col md:flex-row px-4 justify-between items-start md:items-center py-6">
              <div className=" flex-row gap-2 text-[13px] flex md:hidden items-start">
                <p className="text-[15px] font-medium">
                  This page will be deprecated on Nov 1, 2025
                </p>
                <InfoTooltip
                  size={20}
                  text="After that withdrawals will only be available via smart contract"
                />
              </div>
              <div className="border-t mt-2 pt-2  md:border-t-0 md:mt-0 md:pt-0 md:border-none w-full md:w-fit">
                <p className="text-[26px] font-medium">
                  Bonding is being sunset
                </p>
                <p className="text-[13px] text-[#787878]">
                  We’re shifting to a{' '}
                  <span className="text-[#F5C142]">Buyback & Burn</span> model.
                  Please unbond and withdraw your OOGA.
                </p>
              </div>
              <div className=" flex-row gap-2 text-[13px] hidden md:flex items-start">
                <p className="text-[15px] font-medium">
                  This page will be deprecated on Nov 1, 2025
                </p>
                <InfoTooltip
                  size={20}
                  text="After, withdrawals will only be available via smart contract."
                />
              </div>
            </div>
          }
        />

        <div className="flex flex-row gap-2 w-full sm:w-fit">
          <BondFormProvider>
            <BondTypeTabs />
          </BondFormProvider>
          <Confetti />
        </div>
      </div>
    </PatternLayout>
  )
}

export default Page
