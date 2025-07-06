import { useMemo } from 'react'
import { MAX_TOKEN_PATH_LENGTH } from '@/components/token-route/constant'
import {
  getSankeyHeight,
  getSankeyWidth,
} from '@/components/token-route/sankey/sankey-helpers'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'

export const useSankeySize = () => {
  const { breakpoint } = usePageSize()

  const maxPathLength = useOBStore.use.maxPathLength()

  const bpWidth = getSankeyWidth(breakpoint)
  const width = useMemo(
    () =>
      maxPathLength > MAX_TOKEN_PATH_LENGTH ? maxPathLength * 100 : bpWidth,
    [maxPathLength, bpWidth],
  )

  const height = getSankeyHeight(breakpoint)

  return { width, height, breakpoint }
}
