import { edenTreaty } from '@elysiajs/eden'
import { getBaseConfig } from '@oogabooga/config-manager'
import { OOGA_REWARDS_ABI } from '@oogabooga/config-manager/abi/oogaRewardsAbi'
import type { IndexerAPI } from '@oogabooga/indexer/src/types'
import type { RouterAPI } from '@oogabooga/router-api/src/types'
import { logger } from '@oogabooga/utils'
import { getAccount, getWalletClient } from '@oogabooga/utils/src/chainClient'
import { isSameAddress } from '@oogabooga/utils/src/data-structures/utils'
import { ChainId, OOGA_ADDRESS, TOOGA_ADDRESS } from 'sushi'
import { OBFeeVaultAbi, OBRouterAbi } from 'sushi/abi'
import { OB_ROUTER_ADDRESS } from 'sushi/config'
import { type Address, type Hex, erc20Abi } from 'viem'
import {
  CHAIN_ID,
  INDEXER_API_URL,
  NODE_ENV,
  PRIVATE_KEY,
  ROUTER_API_URL,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
const account = getAccount(PRIVATE_KEY)
const walletClient = getWalletClient(CHAIN_ID, RPC_URL, PRIVATE_KEY)

const { obFeeVaultAddress, oogaRewardsAddress } = getBaseConfig(
  ChainId.BERACHAIN_BARTIO,
  NODE_ENV,
)

const DEPRECATED_NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address
const NATIVE_TOKEN_ADDRESS =
  '0x0000000000000000000000000000000000000000' satisfies Address

const nativeTokens = [
  DEPRECATED_NATIVE_TOKEN_ADDRESS.toLowerCase(),
  NATIVE_TOKEN_ADDRESS.toLowerCase(),
]

const oogaTokenAddress = (
  NODE_ENV === 'production' ? OOGA_ADDRESS[CHAIN_ID] : TOOGA_ADDRESS[CHAIN_ID]
) as Address

logger.init(
  'fees-handling-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

type TokenBalance = [Address, bigint]

/**
 * Fetch balances for provided tokens and owner
 * @param owner Address of the user
 * @param tokens Token list whose balances are due to be fetched. ONLY be called with ERC20 token addresses
 * @returns Array of TokenBalance entries
 */
const fetchBalances = async (
  owner: Address,
  tokens: Address[],
): Promise<TokenBalance[]> =>
  Promise.all(
    tokens.map(async (token) => {
      return [
        token,
        await walletClient.readContract({
          address: token,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [owner],
        }),
      ]
    }),
  )

/**
 * Fetch token balances for obRouter and obFeeVault
 * @param obRouterAddress OBRouter address
 * @param obFeeVaultAddress OBFeeVault address
 * @returns pair of TokenBalance array entries
 */
const fetchCollectedTokens = async (
  erc20Tokens: Address[],
  obRouterAddress: Address,
  obFeeVaultAddress: Address,
): Promise<[TokenBalance[], TokenBalance[]]> => {
  const routerBalances: TokenBalance[] = await fetchBalances(
    obRouterAddress,
    erc20Tokens,
  ).then((balances) => balances.filter(([_, balance]) => balance > 0n))

  const vaultBalances: TokenBalance[] = await fetchBalances(
    obFeeVaultAddress,
    erc20Tokens,
  ).then((balances) => balances.filter(([_, balance]) => balance > 0n))

  return [routerBalances, vaultBalances]
}

/**
 * withdraw FULL tokens amounts from OBRouter contract
 * @param obRouterAddress  OBRouter address
 * @param balances pair of TokenBalance array entries
 * @param to destination
 */
const withdrawOBRouterFees = async (
  obRouterAddress: Address,
  balances: TokenBalance[],
  to: Address,
) => {
  const [tokens, amounts] = balances.reduce<[Address[], bigint[]]>(
    ([tokens, amounts], [token, balance]) => [
      [...tokens, token],
      [...amounts, balance],
    ],
    [[], []],
  )

  try {
    const { request } = await walletClient.simulateContract({
      address: obRouterAddress,
      abi: OBRouterAbi,
      functionName: 'transferRouterFunds',
      args: [tokens, amounts, to],
    })
    const hash = await walletClient.writeContract(request)
    logger.info(`Withdraw FeeVault fees txn: ${hash}`)
    const { status } = await walletClient.waitForTransactionReceipt({ hash })
    if (status === 'success') {
      logger.info('FeeVault withdrawal has been successful')
    } else {
      logger.error(
        'FeeVault withdrawal has failed',
        new Error('Transaction reverted'),
      )
    }
  } catch (err) {
    logger.error('FeeVault withdrawal has failed', err)
  }
}
/**
 * withdraw FULL tokens amounts from OBFeeVault contract
 * @param obFeeVaultAddress OBFeeVault address
 * @param balances pair of TokenBalance array entries
 * @param to destination
 */
const withdrawOBFeeVaultFees = async (
  obFeeVaultAddress: Address,
  balances: TokenBalance[],
  to: Address,
) => {
  const [tokens, amounts] = balances.reduce<[Address[], bigint[]]>(
    ([tokens, amounts], [token, balance]) => [
      [...tokens, token],
      [...amounts, balance],
    ],
    [[], []],
  )

  try {
    const { request } = await walletClient.simulateContract({
      address: obFeeVaultAddress,
      abi: OBFeeVaultAbi,
      functionName: 'withdrawBatch',
      args: [tokens, amounts, to],
    })

    const hash = await walletClient.writeContract(request)

    logger.info(`Withdraw FeeVault fees txn: ${hash}`)
    const { status } = await walletClient.waitForTransactionReceipt({ hash })
    if (status === 'success') {
      logger.info('FeeVault withdrawal has been successful')
    } else {
      logger.error(
        'FeeVault withdrawal has failed',
        new Error('Transaction reverted'),
      )
    }
  } catch (err) {
    logger.error('FeeVault withdrawal has failed', err)
  }
}
/**
 * Sequentially exchange each token balance for OOGA token
 * @param balances Array of token balance pairs
 */
const exchangeFeesToOogaToken = async (balances: [Address, bigint][]) => {
  for (const [tokenIn, balance] of balances) {
    if (isSameAddress(tokenIn, oogaTokenAddress)) {
      continue
    }
    const routeAPIClient = edenTreaty<RouterAPI>(ROUTER_API_URL)
    const { data: route, error } = await routeAPIClient.route.swap.v1[
      CHAIN_ID
    ]!.get({
      $query: {
        amount: balance,
        tokenIn,
        tokenOut: OOGA_ADDRESS[CHAIN_ID] as Address,
        to: account.address,
        maxSlippage: 0.1,
      },
    })

    if (error) {
      logger.error('Error encountered while swapping for OOGA', error)
      continue
    }

    if (route.status === 'Success' && route.hasExecutionArgs) {
      const { request } = await walletClient.simulateContract({
        address: tokenIn,
        abi: erc20Abi,
        functionName: 'approve',
        args: [route.routerAddr as Address, BigInt(route.amountIn)],
      })

      const approvalHash = await walletClient.writeContract(request)
      const { status: approvalStatus } =
        await walletClient.waitForTransactionReceipt({ hash: approvalHash })
      if (approvalStatus === 'success') {
        logger.info(
          `Approval txn ${approvalHash} for ${tokenIn} has been successful`,
        )
      } else {
        logger.error(
          `Approval txn ${approvalHash} for ${tokenIn} has failed`,
          new Error('Transaction reverted'),
        )
        continue
      }

      const { swapTokenInfo, pathDefinition, executor, referralCode } =
        route.routerArgs

      try {
        const { request } = await walletClient.simulateContract({
          abi: OBRouterAbi,
          account,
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
          logger.info(
            `Swap txn ${swapTxnHash} for ${tokenIn} has been successful`,
          )
        } else {
          logger.error(
            `Swap txn ${swapTxnHash} for ${tokenIn} has failed`,
            new Error('Transaction reverted'),
          )
        }
      } catch (err) {
        logger.error(`Swap txn for ${tokenIn} has failed`, err)
      }
    } else {
      logger.error(
        `Route processing error: status: ${route.status} ${route.status === 'Success' ? `hasExecutionArgs: ${route.hasExecutionArgs}` : ''}`,
      )
    }
  }
}

const addRewardsToPending = async (rewardsAmount: bigint) => {
  try {
    const { request: approvalRequest } = await walletClient.simulateContract({
      address: oogaTokenAddress,
      abi: erc20Abi,
      functionName: 'approve',
      args: [oogaRewardsAddress as Address, BigInt(rewardsAmount)],
    })

    const approvalHash = await walletClient.writeContract(approvalRequest)
    const { status: approvalStatus } =
      await walletClient.waitForTransactionReceipt({ hash: approvalHash })
    if (approvalStatus === 'success') {
      logger.info(
        `Approval txn ${approvalHash} for ${oogaTokenAddress} has been successful`,
      )
    } else {
      logger.error(
        `Approval txn ${approvalHash} for ${oogaTokenAddress} has failed`,
        new Error('Transaction reverted'),
      )
    }
    const { request } = await walletClient.simulateContract({
      address: oogaRewardsAddress,
      abi: OOGA_REWARDS_ABI,
      functionName: 'addRewardsToPending',
      args: [oogaTokenAddress, rewardsAmount],
    })

    const hash = await walletClient.writeContract(request)

    logger.info(`Add pending rewards txn: ${hash}`)
    const { status } = await walletClient.waitForTransactionReceipt({ hash })
    if (status === 'success') {
      logger.info('Add pending rewards has been successful')
    } else {
      logger.error(
        'Add pending rewards has failed',
        new Error('Transaction reverted'),
      )
    }
  } catch (err) {
    logger.error('Add pending rewards has failed', err)
  }
}

/**
 * This is the entry point of the cron job execution.
 * It will follow the following workflow:
 *  - Fetch balances of both OBRouter and FeeVault contracts
 *    - Filter null balances for optimization
 *  - Attempt to withdraw all the funds present in the
 */
const handleFees = async (): Promise<void> => {
  const to = account.address

  const indexerAPIClient = edenTreaty<IndexerAPI>(INDEXER_API_URL)

  const { data, error } = await indexerAPIClient.indexer.analytics.general.get({
    $query: {},
  })

  if (error) {
    logger.error('Error encountered while fetching trading stats')
  }

  if (!data) {
    return
  }

  const erc20Tokens = data.totalVolumesByToken
    .map((volume) => volume.token)
    .filter((token) => !!token)
    .filter((token) => !nativeTokens.includes(token.toLowerCase()))

  const [routerBalances, vaultBalances] = await fetchCollectedTokens(
    erc20Tokens,
    OB_ROUTER_ADDRESS[ChainId.BERACHAIN_BARTIO],
    obFeeVaultAddress,
  )

  if (routerBalances.length > 0) {
    await withdrawOBRouterFees(
      OB_ROUTER_ADDRESS[ChainId.BERACHAIN_BARTIO],
      [
        [NATIVE_TOKEN_ADDRESS, 0n],
        ...routerBalances.map(([token, _]) => [token, 0n] as [Address, bigint]),
      ], // this mapping is used in order to withdraw all the funds from the router
      to,
    )
  } else {
    logger.info('No OBRouter balances to withdraw')
  }

  if (vaultBalances.length > 0) {
    await withdrawOBFeeVaultFees(
      obFeeVaultAddress,
      [
        [NATIVE_TOKEN_ADDRESS, 0n],
        ...vaultBalances.map(([token, _]) => [token, 0n] as [Address, bigint]),
      ], // this mapping is used in order to withdraw all the funds from the router
      to,
    )
  } else {
    logger.info('No FeeVault balances to withdraw')
  }

  const walletClientBalances = await fetchBalances(account.address, erc20Tokens)

  await exchangeFeesToOogaToken(
    walletClientBalances.filter(([_, balance]) => balance > 0n),
  )

  const oogaBalance = await walletClient.readContract({
    address: oogaTokenAddress,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account.address],
  })

  await addRewardsToPending(oogaBalance)
}

handleFees()
  .then(() =>
    logger.info(
      'Fees conversion and deposit cron job has finished successfully',
    ),
  )
  .catch((err) =>
    logger.error(
      'Error encountered while running fees conversion and deposit cron job',
      err,
    ),
  )
