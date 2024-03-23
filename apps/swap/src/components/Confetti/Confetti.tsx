import React, { useEffect } from 'react'
import ReactConfetti from 'react-confetti'
import { useUnit } from 'effector-react'
import { setIsConfettiShown, useModals } from '@/store/modals/model'
import { useWindowDimensions } from '@/hooks/useWindowDimensions'

export function Confetti() {
  const { height, width } = useWindowDimensions()
  const setIsConfettiShownEvt = useUnit(setIsConfettiShown)
  const { isConfettiShown } = useModals()

  useEffect(() => {
    if (isConfettiShown) {
      const timeout = setTimeout(() => {
        setIsConfettiShownEvt(false)
      }, 10000)
      return () => clearTimeout(timeout)
    }
  }, [isConfettiShown, setIsConfettiShownEvt])

  if (!isConfettiShown) return null

  return (
    <ReactConfetti
      height={height}
      width={width}
      style={{ zIndex: 1000 }}
      recycle={false}
      tweenDuration={10000}
      initialVelocityX={(Math.random() * 2 - 1) * 10}
      initialVelocityY={(Math.random() * 2 - 1) * 10}
    />
  )
}
