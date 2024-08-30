import { GOOGLE_ANALYTICS } from '@/config/env'
import Script from 'next/script'
import React from 'react'

const GoogleAnalytics = () => {
  return (
    <>
      <Script
        id="google-analytics"
        strategy="lazyOnload"
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS}`}
      />
      <Script id="google-analytics-tag" strategy="lazyOnload">
        {`  window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());

        gtag('config', 'G-KLV0T62ERS');`}
      </Script>
    </>
  )
}

export default GoogleAnalytics
