import useEstimateGasFeesAllTiers from '@/hooks/use-estimate-gas-all-tiers'
import { TX_SPEED_TABS } from '@/lib/constants'
import { roundAmount } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import type { GasTiers } from '@oogabooga/gas-estimator'
import { fromWeiToGwei } from '@oogabooga/gas-estimator/src/Utils'
import { useCallback, useEffect, useMemo } from 'react'
import SettingsTabs from '../swap-settings/tabs/settings-tabs'

const getGasFeeSpeed = (name: string) => {
  const tab = TX_SPEED_TABS.find((tab) => tab.name === name)
  return (tab ? tab.value : TX_SPEED_TABS[2].value) as GasTiers
}

const GasSpeedSettings = () => {
  const userGasSpeed = useOBPersistedStore.use.gasSpeed()
  const setUserGasSpeed = useOBPersistedStore.use.setGasSpeed()
  const gasFees = useEstimateGasFeesAllTiers()

  const handleSlippageTabChange = useCallback(
    (txSpeed: string) => {
      setUserGasSpeed(txSpeed as GasTiers)
    },
    [setUserGasSpeed],
  )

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
    [gasFees],
  )

  useEffect(() => {
    handleSlippageTabChange(userGasSpeed)
  }, [userGasSpeed, handleSlippageTabChange])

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
