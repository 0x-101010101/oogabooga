import {
  getPublicClient,
  getWalletClient,
  safeErrorStr,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { HONEY_ADDRESS, WNATIVE_ADDRESS } from '@oogabooga/graph'
import { OBTwapUserActions } from '@oogabooga/twap'
import { isTwapApiSupportedChainId } from '@oogabooga/twap'
import { sleep } from 'bun'
import type { Address, Hex, PublicClient } from 'viem'
import { RPC_URL_MAINNET } from '../src/config'
import type { BrahmaDeploymentParams } from '../src/types'
import {
  getAutomationSubscriptionData,
  getExistingUserTwapData,
  getTaskStatusData,
  getTwapDeployment,
  getTxIndexData,
  getUserMetaData,
  getUserTwapData,
} from './utils'

logger.init('twap-e2e-logger', '', '', '')

const scriptEnvSchema = z.object({
  PRIVATE_KEY: z.string().nonempty(),
})

const { PRIVATE_KEY } = scriptEnvSchema.parse(process.env)

// to use this script make sure yu have at least 1 HONEY on mainnet
// and pace your EOA private key in env and run bun run test:e2e
// this is just a temp file and will remove before mergeing to dev
function logStep(step: string, data?: any): void {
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
  )
  const client = getPublicClient(chainId, RPC_URL_MAINNET) as PublicClient

  //STEP 1  -check if the user has an existing brahman account
  const [existingUserError, existingUser] = await getExistingUserTwapData(
    userSigner.account.address,
    chainId,
  )

  // STEP 2 - If user has no existing account we handle oboard flow
  if (existingUserError) return safeErrorStr(existingUserError)
  if (!existingUser || !existingUser.consoleAddress) {
    // STEP 3 - fetch the users precomputed account
    const [userAccountError, userAccountInfo] = await getUserTwapData(
      userSigner.account.address,
      chainId,
      feeToken,
    )

    if (userAccountError || !userAccountInfo)
      return safeErrorStr(userAccountError)
    logStep('User Account Information', userAccountInfo)

    const amountAfterFee = (
      BigInt(totalAmount) - BigInt(userAccountInfo.feeEstimate)
    ).toString()

    // STEP 4 transfer funds from twap to users recomputed account
    const [transferError, transfer] =
      await OBTwapUserActions.transferToSubAccount(
        userSigner,
        client,
        feeToken,
        userAccountInfo.precomputedAddress,
        BigInt(totalAmount),
        userAccountInfo.feeEstimate,
      )

    if (transferError) return safeErrorStr(transferError)
    logStep('Transfer Transaction Sent', { hash: transfer.transactionHash })

    // STEP 5 - generate the users account meta data for signing before deloyment
    const [metaError, metaData] = await getUserMetaData({
      eoa: userSigner.account.address,
      chainId,
      feeToken,
      feeEstimate: userAccountInfo.feeEstimate,
      inputToken,
      inputAmount: totalAmount,
      perIterationAmount,
      outputToken,
      outputAmount: '9007199254740991',
      metadata: {
        buyToken: outputToken,
        chainId,
        every: '30',
        consoleAddress: userAccountInfo.precomputedAddress,
        duration: '604800',
        perIterationAmountMax: perIterationAmount,
        perIterationAmountMin: perIterationAmount,
        sellToken: inputToken,
        ownerAddress: userSigner.account.address,
        totalAmountIn: amountAfterFee,
        totalOrderCount: 0,
      },
      precomputedAddress: userAccountInfo.precomputedAddress,
    })
    if (metaError || !metaData) {
      return safeErrorStr('failed to generate metadata')
    }

    logStep('Automation Subaccount Generated', {
      subscriptionDraftID: metaData.subscriptionDraftID,
    })

    // STEP 6 sign the deployment metadata
    const [sigError, signature] =
      await OBTwapUserActions.signAutomationDeployment(userSigner, metaData)

    if (sigError) return safeErrorStr(sigError)
    logStep('EIP-712 Signature Obtained', { signature })

    const deploymentParams: BrahmaDeploymentParams = {
      eoa: userSigner.account.address,
      chainId,
      feeToken: feeToken,
      feeEstimate: userAccountInfo.feeEstimate,
      inputToken: inputToken,
      inputAmount: totalAmount,
      feeEstimateSignature: userAccountInfo.feeEstimateSignature as Hex,
      subAccountPolicyCommit: metaData.subAccountPolicyCommit,
      subscriptionDraftID: metaData.subscriptionDraftID,
      userSignature: signature,
      metadata: {},
    }

    // STEP 7 deploy the users brahama account
    const [deploymentError, deployment] =
      await getTwapDeployment(deploymentParams)

    logStep('Deployment Initiated', { taskId: deployment?.taskId })
    if (deploymentError || !deployment) {
      return safeErrorStr('failed to deploy account')
    }

    // sSTEP 8 - poll the deployment status (optional could bundle this in the http req)
    let txHash = undefined
    while (true) {
      const [statusError, status] = await getTaskStatusData(
        deployment.taskId,
        chainId,
      )
      if (statusError || !status) return safeErrorStr('failed to get status')
      logger.info(status.status)
      if (
        status.status === 'successful' ||
        status.status === 'failed' ||
        status.status === 'cancelled'
      ) {
        txHash = status.outputTransactionHash
        break
      }
      await sleep(2000)
    }

    logStep('Deployment Completed An Indexed', { txHash })
    return safeResult({
      consoleAddress: userAccountInfo.precomputedAddress,
      txHash,
      taskId: deployment.taskId,
    })
  }

  // Exsting ACCOUNT FLOW
  const amountAfterFee = (BigInt(totalAmount) - BigInt(0)).toString()

  // step 2 - tRANSFER Funds for twap to users existing account
  const [transferError, transfer] =
    await OBTwapUserActions.transferToSubAccount(
      userSigner,
      client,
      feeToken,
      existingUser.consoleAddress,
      BigInt(totalAmount),
      '0',
    )

  if (transferError) return safeErrorStr(transferError)
  logStep('Transfer Transaction Sent', { hash: transfer.transactionHash })

  // STEP 3 - subscribe to automation for twap execution
  const [metaError, metaData] = await getAutomationSubscriptionData({
    eoa: userSigner.account.address,
    chainId,
    feeEstimate: '0',
    inputToken,
    inputAmount: totalAmount,
    perIterationAmount,
    outputToken,
    outputAmount: '9007199254740991',
    metadata: {
      buyToken: outputToken,
      chainId,
      every: '30',
      consoleAddress: existingUser.consoleAddress,
      duration: '604800',
      perIterationAmountMax: perIterationAmount,
      perIterationAmountMin: perIterationAmount,
      sellToken: inputToken,
      ownerAddress: userSigner.account.address,
      totalAmountIn: amountAfterFee,
      totalOrderCount: 0,
    },
    existingConsoleAddress: existingUser.consoleAddress,
  })
  if (metaError || !metaData) {
    return safeErrorStr('failed to generate metadata')
  }

  logStep('Automation Subaccount Generated')

  // STEP - 4 transfer from existing user brahma account to safe
  const [txErrpr, txData] = await OBTwapUserActions.executeBrahmaTxRequest(
    userSigner,
    client,
    metaData as any,
  )

  if (txErrpr) return safeErrorStr(txErrpr)
  if (!txData) return safeErrorStr('tx data undefined')
  logStep('EIP-712 Signature Obtained', { txData: txData.transactionHash })

  // STEP 5 index user transaction (internal for braham ux)
  const [indexError, indexResult] = await getTxIndexData(
    chainId,
    txData.transactionHash,
  )

  if (indexError) return safeErrorStr(indexError)
  logStep('Transaction Successfully indexed', { status: indexResult?.status })

  return safeResult({ existingUser, txData })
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
