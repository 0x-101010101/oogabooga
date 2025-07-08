import {
  getSourceChainConfig,
  type SupportedChainId,
} from '@oogabooga/config-manager'
import { getPublicClient, getWalletClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  FeeHolder,
  getGasParameters,
  getSwapRoutes,
  prepareFunctionParams,
  type TokenSwapInfo,
} from '@oogabooga/swap-helper'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  erc20Abi,
  type Hex,
  isAddressEqual,
  zeroAddress,
} from 'viem'
import { RemoteReceiverAbi } from '../abi/RemoteReceiverAbi'
import {
  DRY_RUN,
  MAX_SLIPPAGE,
  MAXIMUM_BUYBACK_AMOUNT,
  MINIMUM_BUYBACK_AMOUNT,
  NODE_ENV,
  PRICE_IMPACT_THRESHOLD,
  ROUTER_API_URL,
  TRIGGER_BUYBACK_THRESHOLD,
} from '../config'

export class ReceivedRewardsDistributor {
  walletClient: ReturnType<typeof getWalletClient>
  publicClient: ReturnType<typeof getPublicClient>

  oogaToken: Address
  remoteFeeReceiver: Address

  stableToken: Address
  chainId: SupportedChainId

  constructor(options: {
    chainId: SupportedChainId
    rpcUrl: string
    privateKey: Hex
    oogaToken: Address
    stableToken: Address
  }) {
    this.stableToken = options.stableToken
    this.oogaToken = options.oogaToken

    this.walletClient = getWalletClient(
      options.chainId,
      options.rpcUrl,
      options.privateKey,
    )
    logger.info(`Account set to ${this.walletClient.account.address}`)

    this.publicClient = getPublicClient(options.chainId, options.rpcUrl)

    const config = getSourceChainConfig(options.chainId, NODE_ENV)

    this.remoteFeeReceiver = config.remoteFeeReceiver
    this.chainId = options.chainId
  }

  async start() {
    try {
      await this.distributeReceivedRewards()
      logger.info('Fees conversion cron job has finished successfully')
    } catch (err) {
      logger.error(
        'Error encountered while running fees conversion and deposit cron job',
        err,
      )
    }
  }

  /**
   * Generates a random amount between MINIMUM_BUYBACK_AMOUNT and MAXIMUM_BUYBACK_AMOUNT
   * @returns Random bigint amount within the configured range
   */
  private getRandomBuybackAmount(): bigint {
    const min = Number(MINIMUM_BUYBACK_AMOUNT)
    const max = Number(MAXIMUM_BUYBACK_AMOUNT)
    const randomAmount = Math.floor(Math.random() * (max - min + 1)) + min
    return BigInt(randomAmount)
  }

  /* Entry point */
  async distributeReceivedRewards() {
    logger.info('Starting fee conversion cron job')
    if (DRY_RUN) {
      logger.debug('Dry run mode is enabled')
    }

    const { number: blockNumber } = await this.publicClient.getBlock()

    const stableTokenBalance = await this.publicClient.readContract({
      address: this.stableToken,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [this.remoteFeeReceiver],
    })

    logger.info(
      `RemoteReceiver stable token balance: ${stableTokenBalance}, threshold: ${TRIGGER_BUYBACK_THRESHOLD}`,
    )

    if (stableTokenBalance < TRIGGER_BUYBACK_THRESHOLD) {
      logger.info(
        `RemoteReceiver stable token balance ${stableTokenBalance} is less than threshold: ${TRIGGER_BUYBACK_THRESHOLD}, not buying back`,
      )
      return
    }

    // Generate random buyback amount between min and max
    const buybackAmount = this.getRandomBuybackAmount()
    logger.info(
      `Generated random buyback amount: ${buybackAmount} (min: ${MINIMUM_BUYBACK_AMOUNT}, max: ${MAXIMUM_BUYBACK_AMOUNT})`,
    )

    if (buybackAmount > stableTokenBalance) {
      logger.error(
        'Buyback amount is greater than stable token balance, not buying back',
        {
          buybackAmount,
          stableTokenBalance,
        },
      )
      return
    }

    try {
      const swapRoute = await getSwapRoutes({
        token: this.stableToken,
        amount: buybackAmount,
        tokenOut: this.oogaToken,
        to: this.remoteFeeReceiver,
        chainId: this.chainId,
        routerApiUrl: ROUTER_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })

      if (!swapRoute) {
        logger.error('No swap route found')
        return
      }

      const contractParams = this.getRegularSwapContractParams(
        {
          token: this.stableToken,
          balance: buybackAmount,
          feeHolder: FeeHolder.OB_ROUTER,
          decimals: 6,
        },
        [swapRoute],
      )

      const { request } = await this.publicClient.simulateContract({
        account: this.walletClient.account,
        address: this.remoteFeeReceiver,
        ...contractParams,
      })

      if (!DRY_RUN) {
        const { gas, maxFeePerGas, maxPriorityFeePerGas } =
          await getGasParameters(
            contractParams,
            this.publicClient,
            this.walletClient,
            this.remoteFeeReceiver,
          )

        request.gas = gas
        request.maxFeePerGas = maxFeePerGas
        request.maxPriorityFeePerGas = maxPriorityFeePerGas

        const hash = await this.walletClient.writeContract(request)
        const { status } = await this.walletClient.waitForTransactionReceipt({
          hash,
        })

        if (status === 'success') {
          logger.info(
            `Conversion txn ${hash} for ${this.stableToken} has been successful`,
          )
        } else {
          logger.error(
            `Conversion txn ${hash} for ${this.stableToken} has failed`,
            new Error('Fee conversion transaction reverted'),
          )
        }
      }
      logger.info('Buyback successful')
    } catch (err) {
      if (err instanceof BaseError) {
        const revertError = err.walk(
          (err) => err instanceof ContractFunctionRevertedError,
        )
        if (revertError instanceof ContractFunctionRevertedError) {
          const errorName = revertError.data?.errorName ?? ''
          if (!errorName) {
            logger.error('Error name cannot be identified', err, blockNumber)
          } else {
            if (errorName === 'SlippageExceeded') {
              logger.warning(
                'Slippage exceeded during buyback operation. Consider adjusting slippage tolerance or retrying with a smaller amount.',
                { errorName, blockNumber },
              )
            }
            logger.error(errorName, err, blockNumber)
          }
        } else {
          logger.error(
            'Non contract revert error encountered',
            err,
            blockNumber,
          )
        }
      } else {
        logger.error('Something went wrong during buyback', err, blockNumber)
      }
    }
  }

  getRegularSwapContractParams(
    tokenInfo: TokenSwapInfo,
    swapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[] = [],
  ) {
    if (!isAddressEqual(tokenInfo.token, this.stableToken)) {
      throw new Error('Unsupported token')
    }

    const args = [
      tokenInfo.balance,
      swapParams.length > 0
        ? swapParams.map((p) => ({
            ...p.swapTokenInfo,
            inputAmount: BigInt(p.swapTokenInfo.inputAmount),
            outputMin: BigInt(p.swapTokenInfo.outputMin),
            outputQuote: BigInt(p.swapTokenInfo.outputQuote),
          }))
        : [],
      swapParams.length > 0 ? swapParams.map((p) => p.pathDefinition) : [],
      swapParams.length > 0 ? swapParams[0].executor : zeroAddress,
    ] as const

    return prepareFunctionParams({
      abi: RemoteReceiverAbi,
      functionName: 'distribute',
      args,
    })
  }
}
