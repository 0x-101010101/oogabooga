import { Suspense } from 'react'
import PatternLayout from '@/components/layouts/pattern-layout'
import ContentLoader from '@/components/ob-loader/content-loader'
import TradePage from '@/components/swap-form/trade-page'

export default function Home() {
  return (
    <PatternLayout>
      <Suspense fallback={<ContentLoader />}>
        <TradePage />
      </Suspense>
    </PatternLayout>
  )
}
