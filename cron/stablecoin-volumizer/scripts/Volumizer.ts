import type { VolumizerSupportedChainId } from '@oogabooga/config-manager'
import { getPublicClient, getWalletClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  getGasParameters,
  getSwapRoutes,
  prepareFunctionParams,
} from '@oogabooga/swap-helper'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  erc20Abi,
  formatUnits,
  type Hex,
  maxUint256,
} from 'viem'
import { VolumizerAbi } from '../abi/VolumizerAbi'
import {
  DRY_RUN,
  MAX_DIFFERENCE,
  MAX_SLIPPAGE,
  PRICE_IMPACT_THRESHOLD,
  ROUTER_API_URL,
  SLEEP_INTERVAL_MS,
  STABLE_SWAP_AMOUNT,
} from '../config'

export class Volumizer {
  walletClient: ReturnType<typeof getWalletClient>
  publicClient: ReturnType<typeof getPublicClient>

  volumizer: Address

  stableToken: Address
  destinationStableToken: Address
  chainId: VolumizerSupportedChainId

  constructor(options: {
    chainId: VolumizerSupportedChainId
    rpcUrl: string
    privateKey: Hex
    stableToken: Address
    destinationStableToken: Address
    volumizer: Address
  }) {
    this.stableToken = options.stableToken
    this.destinationStableToken = options.destinationStableToken

    this.walletClient = getWalletClient(
      options.chainId,
      options.rpcUrl,
      options.privateKey,
    )
    logger.info(`Account set to ${this.walletClient.account.address}`)

    this.publicClient = getPublicClient(options.chainId, options.rpcUrl)

    this.volumizer = options.volumizer

    this.chainId = options.chainId
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async start() {
    try {
      logger.info(
        `Starting volumizer with ${SLEEP_INTERVAL_MS}ms sleep interval`,
      )

      logger.info('Approving stable token for volumizer')

      const { request: approveRequest } =
        await this.publicClient.simulateContract({
          account: this.walletClient.account,
          address: this.stableToken,
          abi: erc20Abi,
          functionName: 'approve',
          args: [this.volumizer, maxUint256],
        })

      const { gas, maxFeePerGas, maxPriorityFeePerGas } =
        await getGasParameters(
          {
            abi: erc20Abi,
            functionName: 'approve',
            args: [this.volumizer, maxUint256],
          },
          this.publicClient,
          this.walletClient,
          this.stableToken,
        )

      approveRequest.gas = gas
      approveRequest.maxFeePerGas = maxFeePerGas
      approveRequest.maxPriorityFeePerGas = maxPriorityFeePerGas

      const approveHash = await this.walletClient.writeContract(approveRequest)
      const { status: approveStatus } =
        await this.walletClient.waitForTransactionReceipt({
          hash: approveHash,
        })

      if (approveStatus === 'success') {
        logger.info(`Approval transaction ${approveHash} successful`)
      } else {
        logger.error(`Approval transaction ${approveHash} failed`)
        throw new Error('Approval transaction failed')
      }

      while (true) {
        try {
          await this.executeVolumizer()
          logger.info(
            `Volumizer execution completed. Sleeping for ${SLEEP_INTERVAL_MS}ms`,
          )
          await this.sleep(SLEEP_INTERVAL_MS)
        } catch (err) {
          logger.error(
            'Error encountered while running volumizer execution',
            err,
          )
          logger.info(`Sleeping for ${SLEEP_INTERVAL_MS}ms before retry`)
          await this.sleep(SLEEP_INTERVAL_MS)
        }
      }
    } catch (err) {
      logger.error(`Fatal error encountered while running volumizer: ${err}`)
    }
  }

  /* Entry point */
  async executeVolumizer() {
    logger.info('Starting volumizer execution')
    if (DRY_RUN) {
      logger.debug('Dry run mode is enabled')
    }

    const { number: blockNumber } = await this.publicClient.getBlock()

    try {
      const firstSwapRoute = await getSwapRoutes({
        token: this.stableToken,
        amount: STABLE_SWAP_AMOUNT,
        tokenOut: this.destinationStableToken,
        to: this.volumizer,
        chainId: this.chainId,
        routerApiUrl: ROUTER_API_URL,
        maxSlippage: 0,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })

      if (!firstSwapRoute) {
        logger.error('No swap route found')
        return
      }

      const secondSwapRoute = await getSwapRoutes({
        token: this.destinationStableToken,
        amount: BigInt(firstSwapRoute.swapTokenInfo.outputQuote),
        tokenOut: this.stableToken,
        to: this.volumizer,
        chainId: this.chainId,
        routerApiUrl: ROUTER_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })

      if (!secondSwapRoute) {
        logger.error('No swap route found')
        return
      }

      const diff =
        STABLE_SWAP_AMOUNT - BigInt(secondSwapRoute.swapTokenInfo.outputQuote)

      logger.info(`Diff: ${formatUnits(diff, 6)}`)

      //check that the diff is less than the MAX difference
      if (diff > MAX_DIFFERENCE) {
        logger.error(
          'Diff is greater than the MAX difference, MAX_DIFFERENCE: ',
          formatUnits(MAX_DIFFERENCE, 6),
          formatUnits(diff, 6),
        )
        return
      }

      const minReceivedAmount = STABLE_SWAP_AMOUNT - diff

      const contractParams = this.buildContractCallData(
        firstSwapRoute,
        secondSwapRoute,
        minReceivedAmount,
      )

      const { request } = await this.publicClient.simulateContract({
        account: this.walletClient.account,
        address: this.volumizer,
        ...contractParams,
      })

      if (!DRY_RUN) {
        const { gas, maxFeePerGas, maxPriorityFeePerGas } =
          await getGasParameters(
            contractParams,
            this.publicClient,
            this.walletClient,
            this.volumizer,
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
      } else {
        logger.info('Dry run mode is enabled, skipping transaction')
      }
      logger.info('Volumizer successful')
    } catch (err) {
      if (err instanceof BaseError) {
        const revertError = err.walk(
          (err) => err instanceof ContractFunctionRevertedError,
        )
        if (revertError instanceof ContractFunctionRevertedError) {
          const errorName = revertError.data?.errorName ?? ''
          if (!errorName) {
            logger.error('Error name cannot be identified', blockNumber)
          } else {
            if (errorName === 'SlippageExceeded') {
              logger.error(
                'Slippage exceeded during volumizer operation. Consider adjusting slippage tolerance or retrying with a smaller amount.',
                { errorName, blockNumber },
              )
            } else if (errorName === 'PriceImpactExceeded') {
              logger.error(
                'Price impact exceeded during volumizer operation.',
                { errorName, blockNumber },
              )
            } else {
              logger.error(errorName, blockNumber)
            }
          }
        } else {
          logger.error(
            'Non contract revert error encountered',
            err,
            blockNumber,
          )
        }
      } else {
        logger.error('Something went wrong during volumizer', err, blockNumber)
      }
    }
  }

  buildContractCallData(
    firstSwapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>,
    secondSwapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>,
    minReceivedAmount: bigint,
  ) {
    const args = [
      [
        {
          ...firstSwapParams.swapTokenInfo,
          inputAmount: BigInt(firstSwapParams.swapTokenInfo.inputAmount),
          outputMin: BigInt(firstSwapParams.swapTokenInfo.outputMin),
          outputQuote: BigInt(firstSwapParams.swapTokenInfo.outputQuote),
        },
      ],
      [firstSwapParams.pathDefinition],
      [
        {
          ...secondSwapParams.swapTokenInfo,
          inputAmount: BigInt(secondSwapParams.swapTokenInfo.inputAmount),
          outputMin: BigInt(secondSwapParams.swapTokenInfo.outputMin),
          outputQuote: BigInt(secondSwapParams.swapTokenInfo.outputQuote),
        },
      ],
      [secondSwapParams.pathDefinition],
      firstSwapParams.executor,
      minReceivedAmount,
    ] as const

    return prepareFunctionParams({
      abi: VolumizerAbi,
      functionName: 'executeVolumizer',
      args,
    })
  }
}
