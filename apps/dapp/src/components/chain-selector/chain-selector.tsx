import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { CONFIG, type SupportedChainIds, getChainIdConfig } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants'
import { isBerachainMainnet } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Image from 'next/image'
import { useEffect } from 'react'
import { berachain } from 'viem/chains'
import { useSwitchChain } from 'wagmi'

const ChainSelector = () => {
  const { chainId } = useObConfig()
  const { switchChain } = useSwitchChain()

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (chainId) {
      setFromToken(DEFAULT_FROM_TOKEN)
      setToToken({
        ...DEFAULT_TO_TOKEN,
        address: getChainIdConfig(chainId).HONEY_ADDRESS,
      })
    }
  }, [chainId])

  const chainIds = Object.keys(CONFIG.CHAIN_CONFIG).map<SupportedChainIds>(
    (chainId) => Number(chainId) as SupportedChainIds,
  )

  const changeChain = (newChainId: string) => {
    switchChain({ chainId: Number(newChainId) })
  }

  if (!chainId || chainIds.length <= 1) return null

  return (
    <Select
      defaultValue={String(berachain.id)}
      value={String(chainId)}
      onValueChange={changeChain}
    >
      <SelectTrigger
        className={`${isBerachainMainnet(chainId) ? 'w-[150px]' : 'w-[130px]'} `}
      >
        <div className="flex flex-row">
          <Image
            src={`/logos/berachain.${isBerachainMainnet(chainId) ? 'png' : 'svg'}`}
            alt="Berachain"
            width={isBerachainMainnet(chainId) ? 30 : 23}
            height={isBerachainMainnet(chainId) ? 30 : 23}
            className="mr-2"
          />
          <p className="leading-[30px] m-0">
            {getChainIdConfig(chainId).CHAIN_NAME}
          </p>
        </div>
      </SelectTrigger>
      <SelectContent>
        {chainIds
          .sort((a, b) => b - a)
          .map((curChainId) => (
            // @ts-ignore
            <SelectItem key={curChainId} value={curChainId}>
              <div className="flex flex-row">
                <Image
                  src={`/logos/berachain.${isBerachainMainnet(curChainId) ? 'png' : 'svg'}`}
                  alt="Berachain"
                  width={isBerachainMainnet(curChainId) ? 30 : 23}
                  height={isBerachainMainnet(curChainId) ? 30 : 23}
                  className="mr-2"
                />
                <p className="leading-[30px] m-0">
                  {getChainIdConfig(curChainId).CHAIN_NAME}
                </p>
              </div>
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  )
}

export default ChainSelector
