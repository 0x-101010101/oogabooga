import { formatDuration, intervalToDuration } from 'date-fns'
import CooldownItem from '@/app/bond/cooldowns/cooldown-item'
import { useUserRedeems } from '@/app/bond/hooks/use-user-redeems'
import ContentLoader from '@/components/ob-loader/content-loader'
import { useObConfig } from '@/hooks/use-ob-config'

const CooldownTable = () => {
  const { isConnected } = useObConfig()
  const { redeems, isPending, refetch } = useUserRedeems({
    refetchInterval: 10000,
  })

  const isPassedEndTime = (endTime: number) =>
    Number.parseInt(endTime.toString(), 10) * 1000 - Date.now() < 0

  const humanizeRemainingTime = (endTime: bigint) => {
    const endDate = new Date(Number(endTime) * 1000)
    const duration = intervalToDuration({ start: new Date(), end: endDate })
    return formatDuration(duration, {
      format: ['days', 'hours', 'minutes'],
      delimiter: ' ',
      zero: false,
      locale: {
        formatDistance: (token, count) => {
          switch (token) {
            case 'xDays':
              return `${count}d`
            case 'xHours':
              return `${count}h`
            case 'xMinutes':
              return `${count}m`
            default:
              return ''
          }
        },
      },
    })
  }

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex text-[#787878] text-[10px] font-medium">
        <div className="flex-1 py-2 text-left">Receive</div>
        <div className="flex-1 py-2 text-right">Cooldown</div>
      </div>
      <div
        className={`flex flex-col min-h-80 overflow-y-auto ${!redeems?.length ? 'justify-center' : 'justify-start'}`}
      >
        {isPending ? (
          <div className="flex flex-col grow">
            <ContentLoader />
          </div>
        ) : !redeems?.length ? (
          <div className="flex flex-col items-center justify-center text-[#787878] text-[13px] py-4 h-full">
            No cooldowns in progress
          </div>
        ) : (
          redeems.map((redeem, index) => {
            const [oogaAmount, _, endTime] = redeem

            return (
              <CooldownItem
                key={index}
                oogaAmount={oogaAmount}
                endTime={endTime}
                index={index}
                isPassedEndTime={isPassedEndTime}
                humanizeRemainingTime={humanizeRemainingTime}
                refetch={refetch}
                isShowClaimButton={isConnected}
              />
            )
          })
        )}
      </div>
    </div>
  )
}

export default CooldownTable
