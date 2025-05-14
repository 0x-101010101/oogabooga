import DcaFormWrapper from '@/app/strategies/components/dca-form/dca-form-wrapper'
import PatternLayout from '@/components/layouts/pattern-layout'
import { DcaFormProvider } from './components/dca-form/dca-form-provider'

const Page = () => {
  return (
    <PatternLayout>
      <DcaFormProvider>
        <DcaFormWrapper />
      </DcaFormProvider>
    </PatternLayout>
  )
}

export default Page
