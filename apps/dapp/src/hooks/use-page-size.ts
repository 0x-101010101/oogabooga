import { useEffect, useState } from 'react'
import { BREAKPOINTS, Breakpoints } from '@/lib/constants/constants'

type WindowDimension = {
  width: number | undefined
  height: number | undefined
}

export const usePageSize = () => {
  const [breakpoint, setBreakpoint] = useState<Breakpoints>(Breakpoints.XS)
  const [windowDimension, setWindowDimension] = useState<WindowDimension>({
    width: undefined,
    height: undefined,
  })
  const [documentDimension, setDocumentDimension] = useState<WindowDimension>({
    width: undefined,
    height: undefined,
  })
  const [isMobile, setIsMobile] = useState(false)
  const [isScrollBar, setIsScrollBar] = useState(false)

  useEffect(() => {
    const calculateBreakpoint = () => {
      const width = window.innerWidth
      let currentBreakpoint = Breakpoints.XS

      for (const point in BREAKPOINTS) {
        if (width >= BREAKPOINTS[point as Breakpoints]) {
          currentBreakpoint = point as Breakpoints
        } else {
          break
        }
      }

      setIsMobile(width < 1024)
      setIsScrollBar(window.innerWidth > document.documentElement.clientWidth)

      setWindowDimension({
        width: window.innerWidth ?? undefined,
        height: window.innerHeight ?? undefined,
      })
      setDocumentDimension({
        width: document.body.scrollWidth,
        height: document.body.scrollHeight,
      })
      setBreakpoint(currentBreakpoint)
    }

    calculateBreakpoint()
    window.addEventListener('resize', calculateBreakpoint)

    return () => {
      window.removeEventListener('resize', calculateBreakpoint)
    }
  }, [])

  useEffect(() => {
    setDocumentDimension({
      width: document.body.scrollWidth,
      height: document.body.scrollHeight,
    })
  }, [])

  return {
    breakpoint,
    windowDimension,
    isMobile,
    isScrollBar,
    documentDimension,
    isTinyMobile: windowDimension.width ? windowDimension.width < 420 : false,
  }
}
