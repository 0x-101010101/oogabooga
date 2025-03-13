import { Checkbox } from '@/components/ui/checkbox'
import { RPC_LIST } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useOBPersistedStore } from '@/store/persisted-store'

const RpcSettings = () => {
  const { chainId } = useObConfig()

  const currentRpc = useOBPersistedStore.use.currentRpc()
  const setCurrentRpc = useOBPersistedStore.use.setCurrentRpc()

  if (!chainId) return null

  return (
    <div className="text-white flex flex-col gap-2.5 max-w-[350px]">
      <p className="text-[14px] ">RPC Endpoint</p>
      <div className="flex flex-row  justify-between flex-wrap">
        {RPC_LIST[chainId].map((rpc) => (
          <div className="flex items-center mb-2" key={rpc.name}>
            <Checkbox
              id={rpc.url}
              checked={currentRpc.url === rpc.url}
              onCheckedChange={() => setCurrentRpc(rpc)}
              className="form-checkbox h-5 w-5 text-blue-600 focus:ring-blue-500"
            />
            <label
              htmlFor={rpc.url}
              className="ml-2 text-[12px] cursor-pointer"
            >
              {rpc.name}
            </label>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RpcSettings
