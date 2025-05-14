import { Button } from '@/components/ui/button'
import { useFetchTwapAutomations } from '@/hooks/twap/get-orders/use-fetch-user-automations'
import type {} from '@tanstack/react-query'
import Image from 'next/image'
import { useCallback, useState } from 'react'

const UpdateTwapHistoryButton = () => {
  const [isRotate, setIsRotate] = useState(false)
  const [isActive, setIsActive] = useState(false)
  const [isDisabled, setIsDisabled] = useState(false)

  const { refetch } = useFetchTwapAutomations()

  const handleButtonClick = useCallback(async () => {
    setIsRotate(true)
    setIsActive(true)
    setIsDisabled(true)
    try {
      await refetch()
    } finally {
      setIsRotate(false)
      setIsActive(false)
      setIsDisabled(false)
    }
  }, [refetch])

  return (
    <Button
      className={`h-[32px] xl:h-[40px] w-[32px] xl:w-[40px] p-1 lg:p-2 text-[13px] font-normal active:scale-92 transition-transform duration-500 ${
        isDisabled ? 'cursor-not-allowed opacity-80' : ''
      } disabled:bg-gray-400`}
      onClick={handleButtonClick}
      variant="secondary"
      disabled={isDisabled}
    >
      <Image
        src="/icons/refresh.svg"
        alt="refresh"
        width={13}
        height={13}
        className={`${isRotate && isActive ? 'animate-spin' : ''}`}
      />
    </Button>
  )
}

export default UpdateTwapHistoryButton
