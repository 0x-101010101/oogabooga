import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { useQueryClient } from '@tanstack/react-query'
import { debounce } from 'lodash'
import Image from 'next/image'
import { useState } from 'react'

const UpdateTradeDataButton = () => {
  const queryClient = useQueryClient()
  const { documentDimension } = usePageSize()
  const [rotate, setRotate] = useState(false)
  const [isDisabled, setIsDisabled] = useState(false)

  const handleButtonClick = () => {
    queryClient.invalidateQueries({
      queryKey: ['TradeDataQueryKey'],
    })
    setRotate(!rotate)
    setIsDisabled(true)
    setTimeout(() => {
      setIsDisabled(false)
      setRotate(false)
    }, 1000)
  }

  const debouncedHandleClick = debounce(handleButtonClick, 500)

  const isLessXL = (documentDimension?.width ?? 0) < 1280

  return (
    <Button
      className={`h-[32px] xl:h-[40px] w-[32px] xl:w-[85px] p-1 lg:p-2 text-[13px] font-normal active:scale-92 transition-transform duration-100 ${isDisabled ? 'cursor-not-allowed opacity-80' : ''}`}
      onClick={debouncedHandleClick}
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
      <span className={`${isLessXL ? '' : 'ml-2'}`}>
        {isLessXL ? '' : 'Refresh'}
      </span>
    </Button>
  )
}

export default UpdateTradeDataButton
