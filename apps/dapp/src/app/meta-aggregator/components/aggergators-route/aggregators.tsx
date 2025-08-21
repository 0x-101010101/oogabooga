import Image from 'next/image'
import { useState } from 'react'
import AggregatorsList from '@/app/meta-aggregator/components/aggergators-route/aggregators-list'
import { Button } from '@/components/ui/button'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'

const Aggregators = () => {
  const [isRotate, setIsRotate] = useState(false)
  const [isDisabled, setIsDisabled] = useState(false)
  const setIsFrozenTradeData = useOBStore.use.setIsFrozenTradeData()
  const setIsRefreshing = useOBStore.use.setIsRefreshing()

  const { isMobile } = usePageSize()

  const handleRefresh = () => {
    setIsRotate(true)
    setIsDisabled(true)
    setIsFrozenTradeData(true)
    setIsRefreshing(true)

    setTimeout(() => {
      setIsFrozenTradeData(false)
      setIsRotate(false)
      setIsDisabled(false)
      setIsRefreshing(false)
    }, 1000)
  }

  return (
    <div className="flex flex-col gap-2 pt-4 w-full">
      {isMobile ? (
        <div>
          <div className="flex items-center gap-0 justify-start mb-2">
            <Image
              src="/simulated.svg"
              alt="simulated"
              width={20}
              height={20}
            />
            <p className="text-[#99D5A6] text-[13px]">Simulated Quotes</p>
          </div>
          <p className="text-[13px] text-[#9DA7B5]">
            The route with the highest net return after deducting transaction
            fees is selected
          </p>
        </div>
      ) : (
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-0 justify-start mb-2">
              <Image
                src="/simulated.svg"
                alt="simulated"
                width={20}
                height={20}
              />
              <p className="text-[#99D5A6] text-[13px]">Simulated Quotes</p>
            </div>
            <h3 className="text-[20px]">Select Aggregator</h3>
            <p className="text-[13px] text-[#9DA7B5]">
              The route with the highest net return after deducting transaction
              fees is selected
            </p>
          </div>

          <Button
            className={`h-[32px] xl:h-[40px] w-[32px] min-w-[32px] lg:min-w-[40px]! p-1 lg:p-2 text-[13px] font-normal active:scale-92 transition-transform duration-100 ${
              isDisabled ? 'cursor-not-allowed opacity-80' : ''
            }`}
            onClick={handleRefresh}
            variant="secondary"
            disabled={isDisabled}
          >
            <Image
              src="/icons/refresh.svg"
              alt="refresh"
              width={16}
              height={16}
              className={`${isRotate ? 'animate-spin' : ''}`}
            />
          </Button>
        </div>
      )}

      <AggregatorsList />
    </div>
  )
}

export default Aggregators
