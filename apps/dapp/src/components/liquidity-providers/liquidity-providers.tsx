import {
  getProviderIndex,
  isProviderInList,
  type LiquidityProvider,
} from '@/api/ob-api/types'
import { Checkbox } from '@/components/ui/checkbox'
import { formatLPName } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'

const LiquidityProviders = () => {
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders()

  const toggleProvider = (provider: LiquidityProvider) => {
    const currentIndex = getProviderIndex(selectedLiquidityProviders, provider)
    const newSelected = [...selectedLiquidityProviders]

    if (currentIndex === -1) {
      newSelected.push(provider)
    } else {
      newSelected.splice(currentIndex, 1)
    }

    setSelectedLiquidityProviders(Object.assign([], newSelected))
  }

  const toggleAllProviders = () => {
    if (selectedLiquidityProviders.length === liquidityProviders.length) {
      setSelectedLiquidityProviders([])
    } else {
      setSelectedLiquidityProviders(Object.assign([], liquidityProviders))
    }
  }

  return (
    <div>
      <div className="flex flex-row justify-between">
        <p className="text-[14px] text-white mb-3">Liquidity Sources</p>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            toggleAllProviders()
          }}
          className="text-primary text-[12px] cursor-pointer"
        >
          {selectedLiquidityProviders.length === liquidityProviders.length
            ? 'Unselect All'
            : 'Select All'}
        </a>
      </div>
      <div className="text-white grid grid-cols-2 gap-1 gap-x-14">
        {liquidityProviders.map((provider) => (
          <div key={provider} className="flex items-center mb-2">
            <Checkbox
              id={provider}
              checked={isProviderInList(selectedLiquidityProviders, provider)}
              onCheckedChange={() => toggleProvider(provider)}
              className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
            />
            <label
              htmlFor={provider}
              className="ml-2 text-[12px] cursor-pointer "
            >
              {formatLPName(provider)}
            </label>
          </div>
        ))}
      </div>

      {selectedLiquidityProviders.length === 0 && (
        <p className="text-red-500 text-[10px]">
          Please choose one or more liquidity sources.
        </p>
      )}
    </div>
  )
}

export default LiquidityProviders
