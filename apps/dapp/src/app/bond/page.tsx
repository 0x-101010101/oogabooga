import BondFormProvider from '@/app/bond/bond-form-provider'
import BondTypeTabs from '@/app/bond/bond-type-tabs'
import Confetti from '@/components/confeti/confetti'
import PatternLayout from '@/components/layouts/pattern-layout'

const Page = () => {
  return (
    <PatternLayout>
      <div className="w-full p-4 2xl:px-20 flex flex-col items-center justify-center">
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
