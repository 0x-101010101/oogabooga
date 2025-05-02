import {
  safeError,
  safeReliableTry,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type Address, ConsoleKit } from 'brahma-console-kit'
import { type Hex, encodeFunctionData, erc20Abi } from 'viem'
import {
  type TwapApiSupportedChainId,
  isTwapApiSupportedChainId as isSupportedChainId,
} from '../../config'

export class OBTwapOnboard {
  public kit: ConsoleKit
  private automation: ConsoleKit['automationContext']
  private deployer: ConsoleKit['publicDeployer']
  private core: ConsoleKit['coreActions']

  constructor(
    private readonly apiKey: string,
    private readonly registryId: string,
    private readonly baseUrl: string,
    private readonly chainId: number,
  ) {
    if (!isSupportedChainId(this.chainId)) {
      logger.error('[Twap Service]: Unsupported ChainId')
      throw new Error('[Twap Service]: Unsupported ChainId')
    }
    this.kit = new ConsoleKit(this.apiKey, this.baseUrl)
    this.automation = this.kit.automationContext
    this.deployer = this.kit.publicDeployer
    this.core = this.kit.coreActions
  }

  public async getUserAddress(
    owner: Address,
    chainId: number,
    feeToken: Address,
  ) {
    const [error, data] = await safeTry(
      this.deployer.fetchPreComputeData(owner, chainId, feeToken),
    )

    if (error) {
      logger.error('[Twap Service Error]', error.message)
      return safeError(error)
    }
    if (!data) {
      return safeError(new Error('fetchPreComputeData is null'))
    }

    return safeResult({
      precomputedAddress: data.precomputedAddress,
      feeEstimate: data.feeEstimate,
      feeEstimateSignature: data.feeEstimateSignature,
    })
  }

  public async fetchExistingBrahmaAccounts(eoa: Address, chainId: number) {
    const [accountsError, accounts] = await safeTry(
      this.core.fetchExistingAccounts(eoa, {
        chainId,
        threshold: 1,
        ownersCount: 1,
      }),
    )
    if (accountsError) {
      logger.error('[Twap Service Error]', accountsError.message)
      return safeError(accountsError)
    }
    if (accounts.length === 0)
      return safeResult({
        chainId,
        consoleAddress: null,
        createdAt: null,
        eoa,
      })

    return safeResult(accounts[0])
  }

  public async generateSubAccount(
    eoa: Address,
    chainId: number,
    feeToken: Address,
    feeEstimate: string,
    inputToken: Address,
    inputAmount: string,
    perIterationAmount: string,
    outputToken: string,
    outputAmount: string,
    metadata: Record<Address, unknown>,
    precomputedAddress: Address,
  ) {
    const amountAfterFee = String(BigInt(inputAmount) - BigInt(feeEstimate))

    const [subAccError, generateData] = await safeTry(
      this.deployer.generateAutomationSubAccount(
        eoa,
        precomputedAddress as Address,
        chainId,
        this.registryId,
        feeToken,
        feeEstimate,
        [inputToken],
        [amountAfterFee],
        {
          duration: 0,
          tokenInputs: { [inputToken]: amountAfterFee },
          tokenLimits: {
            [inputToken]: perIterationAmount,
            [outputToken]: outputAmount,
          },
          whitelistedAddresses: [eoa],
        },
        metadata,
      ),
    )

    if (subAccError) {
      logger.error('[Twap Service Error]', subAccError.message)
      return safeError(subAccError)
    }
    if (!generateData) {
      return safeError(
        new Error('generateAutomationSubAccount response is null'),
      )
    }

    return safeResult(generateData)
  }

  public async deploySubAccount(
    eoa: Address,
    chainId: number,
    feeToken: Address,
    feeEstimate: string,
    inputToken: Address,
    inputAmount: string,
    feeEstimateSignature: Hex,
    subAccountPolicyCommit: string,
    subscriptionDraftID: string,
    userSignature: Hex,
    metadata: Record<string, unknown>,
  ) {
    const amountAfterFee = String(BigInt(inputAmount) - BigInt(feeEstimate))

    const [deployError, deployData] = await safeTry(
      this.deployer.deployBrahmaAccount(
        eoa,
        chainId,
        this.registryId,
        subscriptionDraftID,
        subAccountPolicyCommit,
        feeToken,
        [inputToken],
        [amountAfterFee],
        userSignature,
        feeEstimateSignature,
        feeEstimate,
        metadata,
      ),
    )

    if (deployError) {
      logger.error('[Twap Service Error]', deployError.message)
      return safeError(deployError)
    }
    if (!deployData) {
      return safeError(new Error('deployBrahmaAccount response is null'))
    }

    return safeResult(deployData)
  }

  public async subscribeToAutomationWithExistingConsole(
    eoa: Address,
    chainId: number,
    feeEstimate: string,
    inputToken: Address,
    inputAmount: string,
    perIterationAmount: string,
    outputToken: string,
    outputAmount: string,
    metadata: Record<Address, unknown>,
    existingConsoleAddress: Address,
  ) {
    const amountAfterFee = String(BigInt(inputAmount) - BigInt(feeEstimate))

    const [subscriptionError, subscriptionResponse] = await safeTry(
      this.automation.subscribeToAutomation({
        data: {
          metadata,
          tokenInputs: { [inputToken]: amountAfterFee },
          tokenLimits: {
            [inputToken]: perIterationAmount,
            [outputToken]: outputAmount,
          },
          registryID: this.registryId,
          chainId,
          ownerAddress: existingConsoleAddress,
          duration: 0,
          whitelistedAddresses: [eoa],
        },
        chainId,
      }),
    )
    if (subscriptionError) {
      logger.error('[Twap Service Error]', subscriptionError.message)
      return safeError(subscriptionError)
    }

    const [transactionError, transactionData] = await safeTry(
      this.core.newSafeTransactionWithSingleThreshold(
        eoa,
        existingConsoleAddress,
        chainId,
        subscriptionResponse.data.transactions,
      ),
    )

    if (transactionError) {
      logger.error('[Twap Service Error]', transactionError.message)
      return safeError(transactionError)
    }
    return safeResult(transactionData)
  }

  public async withdrawAmount(
    chainId: number,
    existingConsoleAddress: Address,
    eoa: Address,
    subAccountAddress: Address,
    consoleAddress: Address,
    targetToken: Address,
    allocatedToken: Address,
  ) {
    const [cancelError, cancelResponse] = await safeTry(
      this.automation.cancelAutomation({
        chainId,
        subAccountAddress,
        data: {
          ownerConsole: consoleAddress,
          sweepTokens: [targetToken, allocatedToken],
          execViaSubAcc: [],
          sweepTokenReceiver: eoa,
        },
      }),
    )

    if (cancelError) {
      logger.error('[Twap Service Error]', cancelError.message)
      return safeError(cancelError)
    }

    const [transactionError, transactionData] = await safeTry(
      this.core.newSafeTransactionWithSingleThreshold(
        eoa,
        existingConsoleAddress,
        chainId,
        cancelResponse.data.transactions,
      ),
    )

    if (transactionError) {
      logger.error('[Twap Service Error]', transactionError.message)
      return safeError(transactionError)
    }
    return safeResult(transactionData)
  }

  public async fetchUserAutomations(
    eoa: Address,
    registryId: string,
    statusType?: number,
  ) {
    const [error, subscriptions] = await safeTry(
      this.automation.fetchSubscriptionsByRegistryID(eoa, registryId),
    )
    if (error) {
      logger.error('[Twap Service Error]', error.message)
      return safeError(error)
    }

    let filteredSubscriptions = subscriptions
    if (statusType !== undefined) {
      filteredSubscriptions = subscriptions.filter(
        (automation) => automation.status === statusType,
      )
    }

    return safeResult({ automations: filteredSubscriptions })
  }

  public async fetchTWAPTrades(subscriptionId: string) {
    const [error, trades] = await safeTry(
      this.automation.fetchAutomationLogs(subscriptionId),
    )
    if (error) {
      logger.error('[Twap Service Error]', error.message)
      return safeError(error)
    }
    return safeResult({ trades })
  }

  async withdrawFromConsoleAccount(
    consoleAddress: Address,
    chainId: TwapApiSupportedChainId,
    eoa: Address,
    to: Address,
    balance: bigint,
  ) {
    const [error, txData] = await safeTry(
      this.core.newSafeTransactionWithSingleThreshold(
        eoa,
        consoleAddress,
        chainId,
        [
          {
            to,
            data: encodeFunctionData({
              abi: erc20Abi,
              functionName: 'transfer',
              args: [eoa, balance],
            }),
            value: '0',
            operation: 0,
          },
        ],
      ),
    )
    return error ? safeError(error) : safeResult(txData)
  }

  async pollDeploymentStatus(deploymentTaskId: string, chainId: number) {
    const [error, taskStatus] = await safeTry(
      this.getTaskStatus(deploymentTaskId),
    )
    if (error) {
      logger.error('[Twap Service Error]', error.message)
      return safeError(error)
    }

    let isIndexed = false
    if (taskStatus.outputTransactionHash) {
      const txHash = taskStatus.outputTransactionHash

      const [retryError, _] = await safeReliableTry(
        async () => this.core.indexTransaction(txHash, chainId),
        { times: 3, delay: 1000 },
      )
      if (retryError) isIndexed = false
      isIndexed = true
    }

    return safeResult({ ...taskStatus, isIndexed })
  }

  public async indexTransaction(txHash: string, chainId: number) {
    await this.core.indexTransaction(txHash, chainId)
  }

  private getTaskStatus = async (taskId: string) =>
    await this.deployer.fetchDeploymentStatus(taskId)
}
