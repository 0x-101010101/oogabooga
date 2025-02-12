import { TX_SPEED_TABS } from '@/lib/constants'
import { roundAmount } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { fromWeiToGwei } from '@oogabooga/gas-estimator/src/Utils'
import type { GAS_FEE_TIERS } from '@oogabooga/gas-estimator/src/config'
import { useEffect, useMemo } from 'react'
import SettingsTabs from '../swap-settings/tabs/settings-tabs'

const getGasFeeSpeed = (name: string) => {
  const tab = TX_SPEED_TABS.find((tab) => tab.name === name)
  return (
    tab ? tab.value : TX_SPEED_TABS[2].value
  ) as keyof typeof GAS_FEE_TIERS
}

const GasSpeedSettings = () => {
  const userGasSpeed = useOBPersistedStore.use.gasSpeed()
  const setUserGasSpeed = useOBPersistedStore.use.setGasSpeed()
  const gasFees = useOBStore.use.gasFees()

  const handleSlippageTabChange = (txSpeed: string) => {
    setUserGasSpeed(txSpeed as keyof typeof GAS_FEE_TIERS)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const curTabs = useMemo(
    () =>
      gasFees
        ? TX_SPEED_TABS.map((x) => ({
            ...x,
            name: String(
              roundAmount(
                fromWeiToGwei(gasFees[getGasFeeSpeed(x.name)].maxFee),
                4,
              ),
            ),
          }))
        : TX_SPEED_TABS,
    [gasFees, userGasSpeed],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    handleSlippageTabChange(userGasSpeed)
  }, [curTabs])

  return (
    <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
      <p className="text-[14px] ">Gas Speed Settings (Bwei)</p>

      <SettingsTabs
        columns={4}
        tabs={curTabs}
        measure="%"
        handleChange={handleSlippageTabChange}
        defaultValue={userGasSpeed}
      />
    </div>
  )
}

export default GasSpeedSettings
