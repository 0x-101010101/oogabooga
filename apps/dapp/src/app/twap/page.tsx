import { redirect } from 'next/navigation'
import DcaFormWrapper from '@/app/twap/components/dca-form/dca-form-wrapper'
import PatternLayout from '@/components/layouts/pattern-layout'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { isBeraChain } from '@/lib/utils'
import { DcaFormProvider } from './components/dca-form/dca-form-provider'

const Page = () => {
  if (!isBeraChain(DEFAULT_CHAIN_ID)) {
    redirect('/')
  }

  return (
    <PatternLayout>
      <DcaFormProvider>
        <DcaFormWrapper />
      </DcaFormProvider>
    </PatternLayout>
  )
}

export default Page
