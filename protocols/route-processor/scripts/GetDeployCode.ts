import { logger } from '@oogabooga/utils'
import { ethers } from 'hardhat'
import { chainName } from 'sushi/chain'
import { BENTOBOX_ADDRESS, type BentoBoxChainId } from 'sushi/config'

const chainId = Number.parseInt(process.argv[2]) as BentoBoxChainId
logger.info(`Deployment code for network ${chainName[chainId]} (${chainId})`)
logger.info('BentoBox: ', BENTOBOX_ADDRESS[chainId])

getCode()

async function getCode() {
  const RouteProcessor = await ethers.getContractFactory('RouteProcessor3')
  const deplTrans = RouteProcessor.getDeployTransaction(
    BENTOBOX_ADDRESS[chainId] || '0x0000000000000000000000000000000000000000',
  )
  logger.info(deplTrans.data)
}
