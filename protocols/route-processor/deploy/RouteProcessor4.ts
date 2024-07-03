import { logger } from '@oogabooga/utils'
import type { DeployFunction } from 'hardhat-deploy/dist/types'
import type { HardhatRuntimeEnvironment } from 'hardhat/types'

const func: DeployFunction = async ({
  getNamedAccounts,
  deployments,
  run,
  getChainId,
}: HardhatRuntimeEnvironment) => {
  const { deploy } = deployments
  const { deployer } = await getNamedAccounts()

  const _chainId = await getChainId()

  const args = ['0x0000000000000000000000000000000000000000', []]

  const { address } = await deploy('RouteProcessor4', {
    from: deployer,
    args,
    waitConfirmations: 16,
  })

  logger.info(`RouteProcessor4 deployed to ${address}`)

  await run('verify:verify', {
    address,
    constructorArguments: args,
  })

  logger.info('RouteProcessor4 verified')
}

func.tags = ['RouteProcessor4']

export default func
