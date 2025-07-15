'use client'

import { useEffect } from 'react'
import { useOBStore } from '@/store/store'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const initializeTheme = useOBStore.use.initializeTheme()
  const getThemeClassName = useOBStore.use.getThemeClassName()

  useEffect(() => {
    initializeTheme()
  }, [initializeTheme])

  useEffect(() => {
    const html = document.documentElement
    const themeClass = getThemeClassName()

    html.className = html.className.replace(/theme-\w+/g, '').trim()
    html.classList.add(themeClass)
  }, [getThemeClassName])

  return <>{children}</>
}
