import { logger } from '@oogabooga/core/logger'
import { JsonRpcProvider } from 'ethers'
import { gasFee } from '../src/Utils'

logger.init('gas-estimator-logger', 'N/A', '', '')
const RPC_URL = ''

const main = async (rpcUrl: string) => {
  const provider = new JsonRpcProvider(rpcUrl)
  provider.on('block', async (blockNumber) => {
    try {
      const fee = await gasFee(provider, false)
      logger.info(blockNumber, fee)
    } catch (err) {
      logger.error('Error fetching gas fee:', err)
    }
  })
}

main(RPC_URL).catch(console.error)
