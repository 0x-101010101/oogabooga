import { useEffect, useState } from 'react'
import TimerItem from '@/components/timer/timer-item'

type TimerProps = {
  endTime: number
  isFetching?: boolean
}

const Timer = ({ endTime, isFetching }: TimerProps) => {
  const [timeLeft, setTimeLeft] = useState(endTime - Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(endTime - Date.now())
    }, 1000)

    return () => clearInterval(interval)
  }, [endTime])

  const formatTime = (time: number) => {
    const totalSeconds = Math.floor(time / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    return { hours, minutes, seconds }
  }

  const { hours, minutes, seconds } = formatTime(timeLeft)

  return (
    <div className="flex flex-row gap-1 items-center">
      <TimerItem item={hours} isFetching={isFetching} />
      <p>:</p>
      <TimerItem item={minutes} isFetching={isFetching} />
      <p>:</p>
      <TimerItem item={seconds} isFetching={isFetching} />
    </div>
  )
}

export default Timer
