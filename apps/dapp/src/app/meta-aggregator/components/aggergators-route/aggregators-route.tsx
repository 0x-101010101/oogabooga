import { useQueryClient } from '@tanstack/react-query'
import Aggregators from '@/app/meta-aggregator/components/aggergators-route/aggregators'
import UserOutOfTab from '@/app/meta-aggregator/components/aggergators-route/user-out-of-tab'
import MobileNavButton from '@/components/mobile-nav-button/mobile-nav-button'
import ObCard from '@/components/ob-card/ob-card'
import { useOutOfTab } from '@/hooks/use-out-of-tab'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'

interface AggregatorsRouteProps {
  showSwapForm?: boolean
  onToggleView?: () => void
}

const AggregatorsRoute = ({
  showSwapForm = true,
  onToggleView,
}: AggregatorsRouteProps) => {
  const isUserOutOfTab = useOBStore.use.isUserOutOfTab()
  const setIsUserOutOfTab = useOBStore.use.setIsUserOutOfTab()
  const setIsFrozenTradeData = useOBStore.use.setIsFrozenTradeData()
  const setDisableForm = useOBStore.use.setDisableForm()

  const queryClient = useQueryClient()

  const { isMobile } = usePageSize()

  const handleUserOutOfTab = () => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    setIsUserOutOfTab(true)
    setIsFrozenTradeData(true)
    setDisableForm(true)
  }

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    setIsUserOutOfTab(false)
    setIsFrozenTradeData(false)
    setDisableForm(false)
  }

  useOutOfTab({ onUserOutOfTab: handleUserOutOfTab })

  return (
    <ObCard
      content={
        isUserOutOfTab ? (
          <UserOutOfTab onResume={handleRefresh} />
        ) : (
          <Aggregators />
        )
      }
      containerClasses="min-w-[300px] max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px] h-full w-full"
      contentClasses="flex flex-col justify-center items-center border-b-0 pt-0 grow h-full w-full"
      header={isMobile ? 'Aggregators' : undefined}
      headerEndAdornment={
        isMobile && onToggleView && !isUserOutOfTab ? (
          <MobileNavButton
            showSwapForm={showSwapForm}
            onToggle={onToggleView}
          />
        ) : undefined
      }
    />
  )
}

export default AggregatorsRoute
