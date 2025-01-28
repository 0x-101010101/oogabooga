import { getWalletClient, toLowerCaseAddress } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { ChainId, WNATIVE_ADDRESS } from 'sushi'
import { OBFeeVaultAbi, OBRouterAbi } from 'sushi/abi'
import { OB_ROUTER_ADDRESS } from 'sushi/config'
import { type Address, type Hex, erc20Abi } from 'viem'
import {
  CHAIN_ID,
  DRY_RUN,
  MAX_SLIPPAGE,
  MINIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  PRIVATE_KEY,
  ROUTER_API_URL,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from '../config'
import {
  DEPRECATED_NATIVE_TOKEN_ADDRESS,
  FeeHolder,
  type FeeHolderTokenBalance,
  NATIVE_TOKEN_ADDRESS,
} from '../types'
import {
  fetchCollectedTokens,
  getTokenList,
  getTokenPrices,
  getTradingVolumes,
} from './convert-fees'

logger.init(
  'fee-vault-tokens',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const nativeTokens = [
  DEPRECATED_NATIVE_TOKEN_ADDRESS.toLowerCase(),
  NATIVE_TOKEN_ADDRESS.toLowerCase(),
]

const obFeeVault: Address = '0xA10A247Eef0dA94cf16f5CB46b991880D2Ff9693'

const walletClient = getWalletClient(CHAIN_ID, RPC_URL, PRIVATE_KEY)

/**
 * withdraw token amount from OBFeeVault contract
 * @param obFeeVaultAddress OBFeeVault address
 * @param balance token balance entry
 * @param to destination
 */
const withdrawOBFeeVaultFees = async (
  obFeeVaultAddress: Address,
  { balance, token }: FeeHolderTokenBalance,
  to: Address,
) => {
  try {
    const { request } = await walletClient.simulateContract({
      address: obFeeVaultAddress,
      abi: OBFeeVaultAbi,
      functionName: 'withdrawBatch',
      args: [[token], [balance], to],
    })

    const hash = await walletClient.writeContract(request)

    logger.info(`Withdraw FeeVault fees txn: ${hash}`)
    const { status } = await walletClient.waitForTransactionReceipt({ hash })
    if (status === 'success') {
      logger.info('FeeVault withdrawal has been successful for token', token)
    } else {
      logger.error(
        'FeeVault withdrawal has failed',
        new Error('Transaction reverted'),
        token,
      )
    }
  } catch (err) {
    logger.error('FeeVault withdrawal has failed', err)
  }
}

async function exchangeFees({ balance, token }: FeeHolderTokenBalance) {
  const routeAPIClient = edenTreaty<RouterAPI>(ROUTER_API_URL)

  const { data: route, error } = await routeAPIClient.route.swap.v1.get({
    $query: {
      amount: balance,
      tokenIn: token,
      tokenOut: WNATIVE_ADDRESS[CHAIN_ID] as Address,
      to: walletClient.account.address,
      maxSlippage: MAX_SLIPPAGE,
    },
  })

  if (error) {
    logger.error(
      `Error encountered while fetching route for token ${token}`,
      error,
    )

    return
  }

  if (route.status === 'Success' && route.hasExecutionArgs) {
    const { request } = await walletClient.simulateContract({
      address: token,
      abi: erc20Abi,
      functionName: 'approve',
      args: [route.routerAddr as Address, BigInt(route.amountIn)],
    })

    const approvalHash = await walletClient.writeContract(request)

    const { status: approvalStatus } =
      await walletClient.waitForTransactionReceipt({ hash: approvalHash })

    if (approvalStatus === 'success') {
      logger.info(
        `Approval txn ${approvalHash} for ${token} has been successful`,
      )
    } else {
      logger.error(
        `Approval txn ${approvalHash} for ${token} has failed`,
        new Error('Transaction reverted'),
      )
      return
    }

    const { swapTokenInfo, pathDefinition, executor, referralCode } =
      route.routerArgs

    try {
      const { request } = await walletClient.simulateContract({
        abi: OBRouterAbi,
        account: walletClient.account,
        address: route.routerAddr,
        functionName: 'swap',
        args: [
          {
            ...swapTokenInfo,
            inputAmount: BigInt(swapTokenInfo.inputAmount),
            outputQuote: BigInt(swapTokenInfo.outputQuote),
            outputMin: BigInt(swapTokenInfo.outputMin),
          },
          pathDefinition as Hex,
          executor,
          referralCode,
        ],
      })

      const swapTxnHash = await walletClient.writeContract(request)

      const { status } = await walletClient.waitForTransactionReceipt({
        hash: swapTxnHash,
      })

      if (status === 'success') {
        logger.info(`Swap txn ${swapTxnHash} for ${token} has been successful`)
      } else {
        logger.error(
          `Swap txn ${swapTxnHash} for ${token} has failed`,
          new Error('Transaction reverted'),
        )
      }
    } catch (err) {
      logger.error(`Swap txn for ${token} has failed`, err)
    }
  } else {
    logger.error(
      `Route processing error: status: ${route.status} ${route.status === 'Success' ? `hasExecutionArgs: ${route.hasExecutionArgs}` : ''}`,
    )
  }
}

async function convertTokens() {
  const [totalVolumesByToken, prices, tokenList] = await Promise.all([
    getTradingVolumes(),
    getTokenPrices(),
    getTokenList(),
  ])

  if (!totalVolumesByToken || !prices || !tokenList) {
    logger.error('Failed to fetch required data')
    return
  }

  logger.debug('Succesfully fetched required data')

  const tokenMap = tokenList.reduce<{ [x: Address]: { decimals: number } }>(
    (acc, { address, decimals }) => {
      acc[toLowerCaseAddress(address)] = { decimals }
      return acc
    },
    {},
  )

  const erc20Tokens = totalVolumesByToken
    .map((volume) => volume.token)
    .filter((token) => !!token && !nativeTokens.includes(token.toLowerCase()))

  const feeBalances = await fetchCollectedTokens(
    erc20Tokens,
    OB_ROUTER_ADDRESS[ChainId.BERACHAIN_BARTIO],
    obFeeVault,
  )
  logger.debug('Successfully fetched fee balances')

  const feeVaultBalances = feeBalances.filter(
    ({ feeHolder }) => FeeHolder.OB_FEE_VAULT === feeHolder,
  )
  for (const feeVaultBalance of feeVaultBalances) {
    try {
      const { token, balance } = feeVaultBalance
      const tokenMetadata = tokenMap[token]
      if (!tokenMetadata) {
        logger.info('No metadata for token', token)
        continue
      }
      if (
        (Number(balance) / 10 ** tokenMetadata.decimals) * prices[token] >
        MINIMUM_VALUE_FOR_TOKEN_EXCHANGE
      ) {
        if (!DRY_RUN) {
          await withdrawOBFeeVaultFees(
            obFeeVault,
            feeVaultBalance,
            walletClient.account.address,
          )

          await exchangeFees({
            ...feeVaultBalance,
            token: nativeTokens.includes(toLowerCaseAddress(token))
              ? WNATIVE_ADDRESS[CHAIN_ID]
              : token,
          })
        }

        logger.info(`Successfully swapped token ${token}`)
      }
    } catch (err) {
      logger.error(
        `Error encountered while processing ${feeVaultBalance.balance}`,
        err,
      )
    }
  }
}

convertTokens()
