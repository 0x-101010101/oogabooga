import { Suspense } from 'react'
import MetaAggregatorWrapper from '@/app/meta-aggregator/components/meta-aggregator-wrapper'
import ContentLoader from '@/components/ob-loader/content-loader'

const Page = () => {
  return (
    <Suspense fallback={<ContentLoader />}>
      <MetaAggregatorWrapper />
    </Suspense>
  )
}

export default Page
