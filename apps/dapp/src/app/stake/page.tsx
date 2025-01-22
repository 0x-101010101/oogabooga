import StakeFormProvider from '@/app/stake/stake-form-provider'
import StakeTypeTabs from '@/app/stake/stake-type-tabs'
import Confetti from '@/components/confeti/confetti'
import PatternLayout from '@/components/layouts/pattern-layout'

const Page = () => {
  return (
    <PatternLayout>
      <div className="w-full p-4 2xl:px-20 flex flex-col items-center justify-center">
        <div className="flex flex-row gap-2 w-full sm:w-fit">
          <StakeFormProvider>
            <StakeTypeTabs />
          </StakeFormProvider>
          <Confetti />
        </div>
      </div>
    </PatternLayout>
  )
}

export default Page
