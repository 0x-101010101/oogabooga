import { useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useOBStore } from '@/store/store'

const UpdateTradeDataButton = () => {
  const queryClient = useQueryClient()
  const [rotate, setRotate] = useState(false)
  const [isDisabled, setIsDisabled] = useState(false)

  const setIsRefreshing = useOBStore.use.setIsRefreshing()

  const handleButtonClick = () => {
    setIsRefreshing(true)
    queryClient.invalidateQueries({
      queryKey: ['TradeDataQueryKey'],
    })
    setRotate(!rotate)
    setIsDisabled(true)
    setTimeout(() => {
      setIsDisabled(false)
      setRotate(false)
      setIsRefreshing(false)
    }, 1000)
  }

  return (
    <Button
      className={`h-[32px] xl:h-[40px] w-[32px] xl:w-[40px] p-1 lg:p-2 text-[13px] font-normal active:scale-92 transition-transform duration-100 ${isDisabled ? 'cursor-not-allowed opacity-80' : ''}`}
      onClick={handleButtonClick}
      variant="secondary"
      disabled={isDisabled}
    >
      <Image
        src="/icons/refresh.svg"
        alt="refresh"
        width={13}
        height={13}
        className={`${rotate ? 'rotate' : ''}`}
      />
    </Button>
  )
}

export default UpdateTradeDataButton
