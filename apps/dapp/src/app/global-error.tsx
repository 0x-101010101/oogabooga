'use client'

import ErrorMessage from '@/components/error-message/error-message'
import * as Sentry from '@sentry/nextjs'
import NextError from 'next/error'
import React, { useEffect } from 'react'

export default function GlobalError({
  reset,
  error,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <ErrorMessage reset={reset} error={error} />
        <NextError statusCode={undefined as any} />
      </body>
    </html>
  )
}
