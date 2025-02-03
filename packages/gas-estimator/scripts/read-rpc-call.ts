import { logger } from '@oogabooga/core/logger'
import type { FeeHistory } from 'viem'
import { RpcCaller } from '../src/rpc'

logger.init('gas-estimator-logger', 'N/A', '', '')
const RPC_URL = ''

const main = async (rpcUrl: string) => {
  try {
    const fetcher = new RpcCaller(rpcUrl)
    const result = await fetcher.makeRpcCall<{ result: FeeHistory }>({
      method: 'eth_feeHistory',
      params: [10, 'latest', [5]],
    })

    if (result) {
      return result
    }

    throw new Error(`Fetch gasPrice from default RPC failed..`)
  } catch (e) {
    logger.error('Error', e)
  }
}

main(RPC_URL)
  .then((r) => console.log(r))
  .catch(console.error)
