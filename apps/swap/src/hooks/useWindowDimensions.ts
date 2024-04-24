import { useEffect, useState } from 'react'

export function useWindowDimensions() {
  const [windowSize, setWindowSize] = useState<{
    width: number | undefined
    height: number | undefined
  }>({
    width: undefined,
    height: undefined,
  })

  useEffect(() => {
    function handleResize() {
      setWindowSize({
        width: window.innerWidth ?? undefined,
        height: window.innerHeight ?? undefined,
      })
    }

    window.addEventListener('resize', handleResize)

    handleResize()

    return () => window.removeEventListener('resize', handleResize)
  }, [])
  return { width: windowSize.width, height: windowSize.height }
}
