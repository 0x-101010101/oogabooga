import {
  getPublicClient,
  getWalletClient,
  safeErrorStr,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { HONEY_ADDRESS, WNATIVE_ADDRESS } from '@oogabooga/graph'
import { isTwapApiSupportedChainId } from '@oogabooga/twap'
import { sleep } from 'bun'
import type { Address, Hex, PublicClient, WalletClient } from 'viem'
import { RPC_URL_MAINNET } from '../src/config'
import type { BrahmaDeploymentParams } from '../src/types'
import {
  executeBrahmaTxRequest,
  getAutomationSubscriptionData,
  getTaskStatusData,
  getTwapDeployment,
  getTxIndexData,
  getUserMetaData,
  getUserTwapAccountData,
  signAutomationDeployment,
  transferToSubAccount,
} from './utils.script'

logger.init('twap-e2e-logger', '', '', '')

const scriptEnvSchema = z.object({
  PRIVATE_KEY: z.string().nonempty(),
})

const { PRIVATE_KEY } = scriptEnvSchema.parse(process.env)

// to use this script make sure yu have at least 1 HONEY on mainnet
// and pace your EOA private key in env and run bun run test:e2e
// this is just a temp file and will remove before mergeing to dev
function logStep(step: string, data?: unknown): void {
  logger.info(`\n[${step}]`)
  if (data) logger.info(JSON.stringify(data, null, 2))
}

const main = async (
  chainId: number,
  feeToken: Address,
  inputToken: Address,
  outputToken: Address,
  totalAmount: string,
  perIterationAmount: string,
) => {
  if (!isTwapApiSupportedChainId(chainId))
    return safeErrorStr('unsupported chainId')

  const userSigner = getWalletClient(
    chainId,
    RPC_URL_MAINNET,
    PRIVATE_KEY as Hex,
  ) as WalletClient
  const client = getPublicClient(chainId, RPC_URL_MAINNET) as PublicClient

  //STEP 1  -check if the user has an existing brahman account
  const [accountError, userAccount] = await getUserTwapAccountData(
    userSigner.account!.address,
    chainId,
    feeToken,
  )

  if (accountError) return safeErrorStr(accountError)

  // STEP 2- If user has no existing account we handle oboard flow
  if (userAccount && !userAccount.consoleAddress) {
    const amountAfterFee = (
      BigInt(totalAmount) - BigInt(userAccount.feeEstimate)
    ).toString()

    // STEP 4 transfer funds from twap to users recomputed account
    logStep('Step 2: Sending Funds To Precomputed Account', {
      account: userAccount.precomputedAddress,
      boogaBalance: userAccount.boogaBalance,
    })

    const [transferError, transfer] = await transferToSubAccount(
      userSigner,
      client,
      feeToken,
      userAccount.precomputedAddress,
      BigInt(totalAmount),
      userAccount.feeEstimate,
    )

    if (transferError) return safeErrorStr(transferError)
    logStep('Step 3: Transfer Transaction Sent', {
      hash: transfer.transactionHash,
    })

    // STEP 5 - generate the users account meta data for signing before deloyment
    const [metaError, metaData] = await getUserMetaData({
      eoa: userSigner.account!.address,
      chainId,
      feeToken,
      feeEstimate: userAccount.feeEstimate.toString(),
      inputToken,
      inputAmount: totalAmount.toString(),
      perIterationAmount: perIterationAmount.toString(),
      outputToken,
      outputAmount: '9007199254740991',
      metadata: {
        buyToken: outputToken,
        chainId,
        every: '30',
        consoleAddress: userAccount.precomputedAddress,
        duration: '604800',
        slippage: 0.001 * 100,
        perIterationAmountMax: perIterationAmount,
        perIterationAmountMin: perIterationAmount,
        sellToken: inputToken,
        ownerAddress: userSigner.account!.address,
        totalAmountIn: amountAfterFee,
        totalOrderCount: 0,
      },
      precomputedAddress: userAccount.precomputedAddress,
    })

    if (metaError || !metaData) {
      return safeErrorStr('failed to generate metadata')
    }

    logStep('Step 4: Automation Subaccount Generated', {
      subscriptionDraftID: metaData.subscriptionDraftID,
    })

    // STEP 6 sign the deployment metadata
    logStep('Step 5: Sigining Account Deployment metadata')

    const [sigError, signature] = await signAutomationDeployment(
      userSigner,
      metaData,
    )

    if (sigError) return safeErrorStr(sigError)
    logStep('Step 6: EIP-712 Signature Obtained', { signature })

    const deploymentParams: BrahmaDeploymentParams = {
      eoa: userSigner.account!.address,
      chainId,
      feeToken: feeToken,
      feeEstimate: userAccount.feeEstimate,
      inputToken: inputToken,
      inputAmount: totalAmount,
      feeEstimateSignature: userAccount.feeEstimateSignature as Hex,
      subAccountPolicyCommit: metaData.subAccountPolicyCommit,
      subscriptionDraftID: metaData.subscriptionDraftID,
      userSignature: signature,
    }

    // STEP 7 deploy the users brahama account
    logStep('Step 7: Preparing to deploy Brahma Account')

    const [deploymentError, deployment] =
      await getTwapDeployment(deploymentParams)

    if (deploymentError || !deployment || !deployment.taskId) {
      return safeErrorStr('failed to deploy account')
    }

    if (deployment.error) {
      return safeErrorStr(`failed to deploy account ${deployment.error}`)
    }

    // STEP 8 - poll the deployment status (optional could bundle this in the http req)
    let txHash
    while (true) {
      const [statusError, status] = await getTaskStatusData(
        deployment.taskId,
        chainId,
      )
      if (statusError || !status) return safeErrorStr('failed to get status')
      logStep('Step 9: Pooling Deployment Status', { status: status.status })

      if (status.status === 'successful') {
        txHash = status.outputTransactionHash
        break
      } else if (status.status === 'failed' || status.status === 'cancelled') {
        logStep('Step 10: Deployment Failed', { status })
        return safeResult({
          precomputedAccount: userAccount.precomputedAddress,
          txHash,
          taskId: deployment.taskId,
        })
      }
      await sleep(2000)
    }

    logStep('Step 10: Deployment Completed And Indexed', { txHash })
    return safeResult({
      precomputedAccount: userAccount.precomputedAddress,
      txHash,
      taskId: deployment.taskId,
    })
  } else if (userAccount?.consoleAddress) {
    // Exsting ACCOUNT FLOW
    logStep('Step1: User Account Information', userAccount)
    const amountAfterFee = (BigInt(totalAmount) - BigInt(0)).toString()

    // step 2 - tRANSFER Funds for twap to users existing account
    logStep('Step 2: Sending Funds To Console Account', {
      account: userAccount.precomputedAddress,
    })

    const [transferError, transfer] = await transferToSubAccount(
      userSigner,
      client,
      feeToken,
      userAccount.consoleAddress,
      BigInt(totalAmount),
      '0',
    )

    if (transferError) return safeErrorStr(transferError)
    logStep('Step 3: Transfer Transaction Sent', {
      hash: transfer.transactionHash,
    })

    // STEP 3 - subscribe to automation for twap execution
    const [metaError, metaData] = await getAutomationSubscriptionData({
      eoa: userSigner.account!.address,
      chainId,
      feeEstimate: '0',
      inputToken,
      inputAmount: totalAmount.toString(),
      perIterationAmount: perIterationAmount.toString(),
      outputToken,
      outputAmount: '9007199254740991',
      metadata: {
        buyToken: outputToken,
        chainId,
        every: '30',
        consoleAddress: userAccount.consoleAddress,
        duration: '604800',
        slippage: 0.001 * 100,
        perIterationAmountMax: perIterationAmount,
        perIterationAmountMin: perIterationAmount,
        sellToken: inputToken,
        ownerAddress: userSigner.account!.address,
        totalAmountIn: amountAfterFee,
        totalOrderCount: 0,
      },
      existingConsoleAddress: userAccount.consoleAddress,
    })

    if (metaError || !metaData) {
      return safeErrorStr('failed to generate metadata')
    }

    // STEP - 4 transfer from existing user brahma account to safe
    logStep(
      'Step 4: Automation Subaccount Generated, Sending Transaction To Safe Account',
    )
    const [txError, txData] = await executeBrahmaTxRequest(
      userSigner,
      client,
      metaData as any,
    )

    if (txError) return safeErrorStr(txError)
    if (!txData) return safeErrorStr('tx data undefined')

    // STEP 5 index user transaction (internal for braham ux)
    logStep('Step 6: Transaction Sent, Indexing Brahma Transaction', {
      txData: txData.transactionHash,
    })
    const [indexError, indexResult] = await getTxIndexData(
      chainId,
      txData.transactionHash,
    )

    if (indexError) return safeErrorStr(indexError)
    logStep('Step 7: Transaction Successfully indexed', {
      isIndexed: indexResult?.isIndexed,
    })

    return safeResult({ userAccount, txData })
  }
  return safeErrorStr('error fetcing user precomputed and console accounts')
}

if (import.meta.main) {
  main(
    80094,
    HONEY_ADDRESS[80094],
    HONEY_ADDRESS[80094],
    WNATIVE_ADDRESS[80094],
    '1974277359122510',
    '594855471824502',
  )
    .then(console.log)
    .catch((err) => {
      console.error(err)
      process.exit(1)
    })
}
