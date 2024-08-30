'use client'

import ErrorMessage from '@/components/error-message/error-message'
import * as Sentry from '@sentry/nextjs'
import React, { useEffect } from 'react'

// biome-ignore lint/suspicious/noShadowRestrictedNames: <explanation>
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return <ErrorMessage reset={reset} error={error} />
}
