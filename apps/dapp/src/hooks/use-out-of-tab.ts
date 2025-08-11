import { useEffect, useRef } from 'react'

type UseActiveTabProps = {
  onUserOutOfTab: (isVisible: boolean) => void
}

const TIMEOUT_DELAY = 10000 // 10 second

export const useOutOfTab = ({ onUserOutOfTab }: UseActiveTabProps) => {
  const timeoutRef = useRef<number | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <no need extra rerender on setIsUserOutOfTab>
  useEffect(() => {
    const startTimeout = () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
      timeoutRef.current = window.setTimeout(() => {
        onUserOutOfTab(true)
      }, TIMEOUT_DELAY)
    }

    const clearCurrentTimeout = () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        startTimeout()
      } else {
        clearCurrentTimeout()
      }
    }

    const handleWindowBlur = () => {
      startTimeout()
    }

    const handleWindowFocus = () => {
      clearCurrentTimeout()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleWindowBlur)
    window.addEventListener('focus', handleWindowFocus)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleWindowBlur)
      window.removeEventListener('focus', handleWindowFocus)
      clearCurrentTimeout()
    }
  }, [])
}
