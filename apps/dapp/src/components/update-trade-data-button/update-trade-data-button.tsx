import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { useQueryClient } from '@tanstack/react-query'
import { debounce } from 'lodash'
import Image from 'next/image'

const UpdateTradeDataButton = () => {
  const queryClient = useQueryClient()
  const { documentDimension } = usePageSize()

  const handleButtonClick = () => {
    queryClient.invalidateQueries({
      queryKey: ['TradeDataQueryKey'],
    })
  }

  const debouncedHandleClick = debounce(handleButtonClick, 500)

  const isLessXL = (documentDimension?.width ?? 0) < 1280

  return (
    <Button
      className={`h-[32px] leading-[32px] xl:h-[40px] xl:leading-[40px] w-[32px] xl:w-[85px] p-1 lg:p-2 text-[13px] font-normal`}
      onClick={debouncedHandleClick}
      variant="secondary"
    >
      <Image
        src="/icons/update.svg"
        alt="refresh"
        width={17}
        height={17}
        className={isLessXL ? '' : 'mr-1'}
      />
      {isLessXL ? '' : 'Update'}
    </Button>
  )
}

export default UpdateTradeDataButton
