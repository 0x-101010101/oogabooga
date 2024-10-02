import CooldownItem from '@/app/stake/cooldowns/cooldown-item'
import { useUserRedeems } from '@/app/stake/hooks/use-user-redeems'
import ContentLoader from '@/components/ob-loader/content-loader'
import { useConnectedAccount } from '@/hooks/use-connected-account'

const CooldownTable = () => {
  const { isConnected } = useConnectedAccount()
  const { redeems, isPending, refetch } = useUserRedeems({
    refetchInterval: 10000,
  })

  const isPassedEndTime = (endTime: number) =>
    Number.parseInt(endTime.toString()) * 1000 - Date.now() < 0

  const humanizeRemainingTime = (endTime: bigint) => {
    const diffMs = Number.parseInt(endTime.toString()) * 1000 - Date.now()
    const diffSeconds = Math.floor(diffMs / 1000)
    const diffMinutes = Math.floor(diffSeconds / 60)
    const diffHours = Math.floor(diffMinutes / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffDays > 0)
      return `${diffDays}d ${Math.floor((diffHours % 24) / 10)}h`
    if (diffMinutes > 0 || diffHours > 0)
      return `${diffHours}h ${diffMinutes % 60}m`
    if (diffSeconds > 0) return `${diffSeconds}s`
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
          <div className="flex flex-col flex-grow">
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
