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
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  type Hex,
  maxUint256,
} from 'viem'
import { VolumizerAbi } from '../abi/VolumizerAbi'
import {
  DRY_RUN,
  LOWER_BOUND_SWAP_PERCENTAGE,
  MAX_SLIPPAGE_PERCENTAGE,
  ROUTER_API_URL,
  SLEEP_INTERVAL_MS,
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

  private async getAccountBalance(): Promise<bigint> {
    const balance = await this.publicClient.readContract({
      address: this.stableToken,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [this.walletClient.account.address],
    })
    return balance
  }

  private generateRandomSwapAmount(balance: bigint): bigint {
    const lowerBoundAmount =
      (balance * BigInt(LOWER_BOUND_SWAP_PERCENTAGE)) / 100n

    // Generate random number between lowerBoundAmount and balance
    const range = balance - lowerBoundAmount
    if (range <= 0n) {
      return lowerBoundAmount
    }

    // Use Math.random() to generate a random percentage between 0 and 1
    const randomPercentage = Math.random()
    const randomAmount =
      lowerBoundAmount +
      (range * BigInt(Math.floor(randomPercentage * 1000))) / 1000n

    return randomAmount
  }

  async start() {
    try {
      logger.info(
        `Starting volumizer with ${SLEEP_INTERVAL_MS}ms sleep interval`,
      )

      logger.info('Checking allowance for stable token')

      const allowance = await this.publicClient.readContract({
        address: this.stableToken,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [this.walletClient.account.address, this.volumizer],
      })

      logger.info(`Current allowance: ${formatUnits(allowance, 6)}`)

      if (allowance === 0n) {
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

        const approveHash =
          await this.walletClient.writeContract(approveRequest)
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
      } else {
        logger.info('Sufficient allowance already exists, skipping approval')
      }

      while (true) {
        try {
          await this.executeVolumizer()
          logger.info(
            `Volumizer execution completed. Sleeping for ${SLEEP_INTERVAL_MS}ms`,
          )
          await this.sleep(SLEEP_INTERVAL_MS)
        } catch (err) {
          logger.error('Error encountered while running volumizer execution', {
            error: err instanceof Error ? err.message : String(err),
          })
          logger.info(`Sleeping for ${SLEEP_INTERVAL_MS}ms before retry`)
          await this.sleep(SLEEP_INTERVAL_MS)
        }
      }
    } catch (err) {
      logger.error(
        `Fatal error encountered while running volumizer: ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  }

  /* Entry point */
  async executeVolumizer() {
    logger.info('Starting volumizer execution')
    if (DRY_RUN) {
      logger.debug('Dry run mode is enabled')
    }

    try {
      // Get account balance and generate random swap amount
      const balance = await this.getAccountBalance()
      const randomSwapAmount = this.generateRandomSwapAmount(balance)

      logger.info(`Account balance: ${formatUnits(balance, 6)}`)
      logger.info(
        `Random swap amount: ${formatUnits(randomSwapAmount, 6)} (${LOWER_BOUND_SWAP_PERCENTAGE}% - 100% of balance)`,
      )

      const firstSwapRoute = await getSwapRoutes({
        token: this.stableToken,
        amount: randomSwapAmount,
        tokenOut: this.destinationStableToken,
        to: this.volumizer,
        chainId: this.chainId,
        routerApiUrl: ROUTER_API_URL,
        maxSlippage: 1,
        liquidityProviders: ['CurveStableNG'],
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
        maxSlippage: 1,
        liquidityProviders: ['CurveStableNG'],
      })

      if (!secondSwapRoute) {
        logger.error('No swap route found')
        return
      }

      logger.info(
        `First swap: ${formatUnits(randomSwapAmount, 6)} -> ${formatUnits(BigInt(firstSwapRoute.swapTokenInfo.outputQuote), 6)}`,
      )

      logger.info(
        `Second swap: ${formatUnits(BigInt(firstSwapRoute.swapTokenInfo.outputQuote), 6)} -> ${formatUnits(BigInt(secondSwapRoute.swapTokenInfo.outputQuote), 6)}`,
      )

      const diff =
        randomSwapAmount - BigInt(secondSwapRoute.swapTokenInfo.outputQuote)

      logger.info(`Diff: ${formatUnits(diff, 6)}`)

      const minReceivedAmount = BigInt(
        Math.floor(
          Math.min(
            Number(randomSwapAmount),
            Number((1 - MAX_SLIPPAGE_PERCENTAGE) * Number(randomSwapAmount)),
          ),
        ),
      )

      logger.info(`Min received amount: ${formatUnits(minReceivedAmount, 6)}`)

      logger.info(
        `Expected final amount: ${formatUnits(BigInt(secondSwapRoute.swapTokenInfo.outputQuote), 6)}`,
      )
      logger.info(`Slippage tolerance: ${MAX_SLIPPAGE_PERCENTAGE * 100}%`)

      const contractParams = this.buildContractCallData(
        firstSwapRoute,
        secondSwapRoute,
        minReceivedAmount,
      )

      logger.debug(encodeFunctionData(contractParams))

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
          logger.info(`Volumizer transaction successful: ${hash}`)
        } else {
          logger.error(`Volumizer transaction failed: ${hash}`)
        }
      } else {
        logger.info('Dry run mode is enabled, skipping transaction')
      }
      logger.info('Volumizer execution completed successfully')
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
            if (errorName === 'SlippageExceeded') {
            }
            logger.error(errorName, err)
          }
        } else {
          logger.error('Non contract revert error encountered', err)
        }
      } else {
        logger.error('Something went wrong during swap', err)
      }
    }
  }

  buildContractCallData(
    firstSwapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>,
    secondSwapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>,
    minReceivedAmount: bigint,
  ) {
    const args = [
      {
        ...firstSwapParams.swapTokenInfo,
        inputAmount: BigInt(firstSwapParams.swapTokenInfo.inputAmount),
        outputMin: BigInt(firstSwapParams.swapTokenInfo.outputMin),
        outputQuote: BigInt(firstSwapParams.swapTokenInfo.outputQuote),
      },
      firstSwapParams.pathDefinition,
      {
        ...secondSwapParams.swapTokenInfo,
        inputAmount: BigInt(secondSwapParams.swapTokenInfo.inputAmount),
        outputMin: BigInt(secondSwapParams.swapTokenInfo.outputMin),
        outputQuote: BigInt(secondSwapParams.swapTokenInfo.outputQuote),
      },
      secondSwapParams.pathDefinition,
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
