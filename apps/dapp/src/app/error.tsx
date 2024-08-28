"use client";

import React, { useEffect } from "react";
import ErrorMessage from "@/components/error-message/error-message";
import * as Sentry from "@sentry/nextjs";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return <ErrorMessage reset={reset} error={error} />;
}
