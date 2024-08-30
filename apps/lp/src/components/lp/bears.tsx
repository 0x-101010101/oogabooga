'use client'

import { useWindowDimensions } from '@/hooks/use-window-dimensions'
import { getImageSize } from '@/lib/utils'
import Image from 'next/image'
import React, { useMemo } from 'react'

const Bears = () => {
  const { height, width } = useWindowDimensions()
  const imageWidth = useMemo(() => getImageSize(height, width), [height, width])

  return (
    <>
      <Image
        className="absolute bottom-0 left-0"
        width={imageWidth}
        height={imageWidth}
        src="/lp/ob-left.png"
        alt="Funny bear"
        style={{ zIndex: 1 }}
      />
      <Image
        className="absolute bottom-0 right-0"
        width={imageWidth}
        height={imageWidth}
        src="/lp/ob-right.png"
        alt="Funny bear"
        style={{ zIndex: 1 }}
      />
    </>
  )
}

export default Bears
