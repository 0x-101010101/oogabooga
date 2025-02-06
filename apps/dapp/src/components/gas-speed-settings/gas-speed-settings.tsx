import SettingsTabs from '@/components/swap-settings/tabs/settings-tabs'
import { TX_SPEED_TABS } from '@/lib/constants'
import type { TxSpeed } from '@/lib/types'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'

const formatGasPriceOption = (option: string) => {
  if (option === 'Low') return 'slow'
  if (option === 'Mid') return 'average'
  if (option === 'High') return 'fast'

  return 'average'
}

const GasSpeedSettings = () => {
  const userGasSpeed = useOBPersistedStore.use.gasSpeed()
  const setUserGasSpeed = useOBPersistedStore.use.setGasSpeed()
  const gasFees = useOBStore.use.gasFees()

  const handleSlippageTabChange = (txSpeed: string) => {
    setUserGasSpeed(txSpeed as TxSpeed)
  }

  const curTabs = useMemo(
    () =>
      gasFees
        ? [...TX_SPEED_TABS].map((x) => ({
            ...x,
            name: String(
              gasFees[formatGasPriceOption(x.name) as TxSpeed]?.maxFee,
            ),
          }))
        : TX_SPEED_TABS,
    [gasFees],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    handleSlippageTabChange(userGasSpeed)
  }, [curTabs])

  return (
    <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
      <p className="text-[14px] ">Gas Speed Settings</p>

      <SettingsTabs
        tabs={curTabs}
        measure="%"
        handleChange={handleSlippageTabChange}
        defaultValue={userGasSpeed}
      />
    </div>
  )
}

export default GasSpeedSettings
