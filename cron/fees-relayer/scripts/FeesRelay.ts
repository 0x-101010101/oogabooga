import { getFeeRelayerConfig } from '@oogabooga/config-manager'
import { getPublicClient, getWalletClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  erc20Abi,
  type Hex,
  parseEther,
} from 'viem'
import { RemoteFeeManagerAbi } from '../abi/RemoteFeeManagerAbi'
import {
  DRY_RUN,
  type FeeRelayerChainId,
  NODE_ENV,
  TRIGGER_BRIDGE_THRESHOLD,
} from '../config'

export class FeesRelay {
  walletClient: ReturnType<typeof getWalletClient>
  publicClient: ReturnType<typeof getPublicClient>

  stableToken: Address
  chainId: FeeRelayerChainId
  remoteFeeManager: Address

  constructor(options: {
    chainId: FeeRelayerChainId
    rpcUrl: string
    privateKey: Hex
    stableToken: Address
  }) {
    this.stableToken = options.stableToken
    this.walletClient = getWalletClient(
      options.chainId,
      options.rpcUrl,
      options.privateKey,
    )
    logger.info(`Account set to ${this.walletClient.account.address}`)
    this.publicClient = getPublicClient(options.chainId, options.rpcUrl)
    this.chainId = options.chainId

    const config = getFeeRelayerConfig(this.chainId, NODE_ENV)
    this.remoteFeeManager = config.remoteFeeManager
  }

  async start() {
    try {
      await this.bridgeFees()
      logger.info('Fees relay cron job has finished successfully')
    } catch (err) {
      logger.error('Error encountered while running fees relay cron job', err)
    }
  }

  async bridgeFees() {
    logger.info('Enter bridgeFees')
    try {
      // check if obFeeManager stable token balance is over a threshold
      const obFeeManagerBalance = await this.publicClient.readContract({
        address: this.stableToken,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [this.remoteFeeManager],
      })

      logger.info(
        `ObFeeManager stable token balance: ${obFeeManagerBalance}, threshold: ${TRIGGER_BRIDGE_THRESHOLD}`,
      )

      if (obFeeManagerBalance < TRIGGER_BRIDGE_THRESHOLD) {
        logger.info(
          `ObFeeManager stable token balance ${obFeeManagerBalance} is less than threshold: ${TRIGGER_BRIDGE_THRESHOLD}, not bridging`,
        )
        return
      }

      const { request } = await this.publicClient.simulateContract({
        account: this.walletClient.account,
        address: this.remoteFeeManager,
        abi: RemoteFeeManagerAbi,
        functionName: 'bridge',
        value: parseEther('0.001'),
      })

      if (!DRY_RUN) {
        const hash = await this.walletClient.writeContract(request)
        const { status } = await this.walletClient.waitForTransactionReceipt({
          hash,
        })

        if (status === 'success') {
          logger.info(
            `Bridge txn ${hash} for ${this.stableToken} has been successful`,
          )
        } else {
          logger.error(
            `Bridge txn ${hash} for ${this.stableToken} has failed`,
            new Error('Fee relay transaction reverted'),
          )
        }
      } else {
        logger.info('Bridge txn would have been sent, but dry run is enabled')
      }
    } catch (err) {
      if (err instanceof BaseError) {
        const revertError = err.walk(
          (err) => err instanceof ContractFunctionRevertedError,
        )
        if (revertError instanceof ContractFunctionRevertedError) {
          const errorName = revertError.data?.errorName ?? ''
          if (!errorName) {
            logger.error('Error name cannot be identified', err)
          } else {
            logger.error(errorName, err)
          }
        } else {
          logger.error('Non contract revert error encountered', err)
        }
      } else {
        logger.error('Something went wrong during bridge', err)
      }
    }

    logger.info('Exit bridgeFees')
  }
}
