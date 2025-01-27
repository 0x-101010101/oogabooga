import { getBaseConfig } from '@oogabooga/config-manager'
import {
  getPublicClient,
  getWalletClient,
  isSameAddress,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { createDb } from '@oogabooga/database'
import { feesPriceEvolution } from '@oogabooga/database/src/schema/main-schema'
import type { IndexerAPI } from '@oogabooga/indexer/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { and, eq, sql, sum } from 'drizzle-orm'
import { ChainId, HONEY_ADDRESS, OOGA_ADDRESS, WNATIVE_ADDRESS } from 'sushi'
import { OBFeeManagerAbi } from 'sushi/abi'
import { OB_ROUTER_ADDRESS } from 'sushi/config'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  type Hex,
  erc20Abi,
  zeroAddress,
} from 'viem'
import {
  CHAIN_ID,
  DATABASE_URL,
  DRY_RUN,
  HONEY_PERCENTAGE_SPLIT,
  INDEXER_API_URL,
  MAX_SLIPPAGE,
  MINIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  NODE_ENV,
  OOGA_PERCENTAGE_SPLIT,
  PRICE_IMPACT_THRESHOLD,
  PRIVATE_KEY,
  ROUTER_API_URL,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  TOKEN_LIST_API_URL,
} from '../config'
import {
  DEPRECATED_NATIVE_TOKEN_ADDRESS,
  FeeHolder,
  type FeeHolderTokenBalance,
  NATIVE_TOKEN_ADDRESS,
  type TokenBalance,
  type TokenSwapInfo,
} from '../types'

logger.init(
  'fees-convertor-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const nativeTokens = [
  DEPRECATED_NATIVE_TOKEN_ADDRESS.toLowerCase(),
  NATIVE_TOKEN_ADDRESS.toLowerCase(),
]

const oogaTokenAddress = OOGA_ADDRESS[CHAIN_ID] as Address //  we only treat the production case

const walletClient = getWalletClient(CHAIN_ID, RPC_URL, PRIVATE_KEY)
const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

const db = createDb(DATABASE_URL)

const { obFeeVaultAddress, obFeeManager, feeCollector } = getBaseConfig(
  ChainId.BERACHAIN_BARTIO,
  NODE_ENV,
)

const swapStats = {
  slippageExceeded: 0,
  nonContractRevert: 0,
  noErrorName: 0,
  unknownError: 0,
  namedError: 0,
  priceImpactTooHigh: 0,
  successful: 0,
}

/**
 * Fetch balances for provided tokens and owner
 * @param owner Address of the user
 * @param tokens Token list whose balances are due to be fetched. ONLY be called with ERC20 token addresses
 * @returns Array of TokenBalance entries
 */
async function fetchBalances(
  owner: Address,
  tokens: Address[],
): Promise<TokenBalance[]> {
  return Promise.all(
    tokens.map(async (token) => {
      const balance = await walletClient.readContract({
        address: token,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [owner],
      })
      return {
        token,
        balance,
      }
    }),
  )
}

/**
 * Fetch token balances for obRouter and obFeeVault
 * @param erc20Tokens All tokens that have been historically traded
 * @param obRouterAddress OBRouter address
 * @param obFeeVaultAddress OBFeeVault address
 * @returns Array of balances that can be identified by the fee holder
 */
export async function fetchCollectedTokens(
  erc20Tokens: Address[],
  obRouterAddress: Address,
  obFeeVaultAddress: Address,
): Promise<FeeHolderTokenBalance[]> {
  const [
    routerBalances,
    vaultBalances,
    routerNativeBalance,
    vaultNativeBalance,
  ] = await Promise.all([
    fetchBalances(obRouterAddress, erc20Tokens).then((balances) =>
      balances.filter(({ balance }) => balance > 0n),
    ),
    fetchBalances(obFeeVaultAddress, erc20Tokens).then((balances) =>
      balances.filter(({ balance }) => balance > 0n),
    ),
    publicClient.getBalance({
      address: obRouterAddress,
    }),
    publicClient.getBalance({
      address: obFeeVaultAddress,
    }),
  ])

  return [
    ...routerBalances.map(({ token, balance }) => ({
      token,
      balance,
      feeHolder: FeeHolder.OB_ROUTER,
    })),
    ...vaultBalances.map(({ token, balance }) => ({
      token,
      balance,
      feeHolder: FeeHolder.OB_FEE_VAULT,
    })),
    {
      token: NATIVE_TOKEN_ADDRESS,
      balance: routerNativeBalance,
      feeHolder: FeeHolder.OB_ROUTER,
    },
    {
      token: NATIVE_TOKEN_ADDRESS,
      balance: vaultNativeBalance,
      feeHolder: FeeHolder.OB_FEE_VAULT,
    },
  ]
}

/**
 * Fetch all time trading volumes from analytics module
 * @returns Array of volumes for each token that has been historically traded
 */
export async function getTradingVolumes() {
  const indexerAPIClient = edenTreaty<IndexerAPI>(INDEXER_API_URL)

  const { data, error } = await indexerAPIClient.indexer.analytics.general.get({
    $query: {},
  })

  if (error) {
    logger.error('Error encountered while fetching trading stats')
    return
  }

  if (!data) {
    return
  }

  return data.totalVolumesByToken
}

/**
 * Fetch all the instantaneous prices for tokens tracked by our protocol
 * @returns Map of all prices by tokens tracked by our protocol
 */
export async function getTokenPrices() {
  const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_API_URL)

  const { data, error } = await routerAPIClient.route.price.v1.get({
    $query: {},
  })

  if (error) {
    logger.error('Error encountered while fetching trading stats')
    return
  }

  if (!data) {
    return
  }

  return data
}

/**
 * Fetch all the available tokens of our protocol
 * @returns List of token metadata
 */
export async function getTokenList() {
  const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKEN_LIST_API_URL)

  const { data, error } = await tokenListAPIClient['token-list'].tokens.get({
    $query: {},
  })

  if (error) {
    logger.error('Error encountered while fetching trading stats')
    return
  }

  if (!data) {
    return
  }

  return data
}

/**
 * Tracks token evolution and saves the delta between the current amount and the previously tracked amount.
 * Also does a price snapshot for the respective delta. The reasoning behind is that we want to track price movements
 * @param feeBalances All the balances of the traded tokens
 * @param prices Map of prices by token
 * @param tokenMap List of all tokens supported by our protocol
 */
async function trackFeesEvolution(
  feeBalances: FeeHolderTokenBalance[],
  prices: { [x: `0x${string}`]: number },
  tokenMap: { [x: `0x${string}`]: { decimals: number } },
) {
  logger.debug('Enter trackFeesEvolution')
  const entries = []

  for (const balance of feeBalances) {
    const price = prices[toLowerCaseAddress(balance.token)]
    const tokenInfo = tokenMap[toLowerCaseAddress(balance.token)]

    if (!price || !tokenInfo) {
      logger.warning('Missing price or token info for', balance.token)
      continue
    }

    const currentAmount = balance.balance
    logger.debug(
      `Current amount for ${balance.token} on ${balance.feeHolder}: ${balance.balance}`,
    )
    const previousTotal = await db
      .select({ totalAmount: sum(feesPriceEvolution.amountDelta) })
      .from(feesPriceEvolution)
      .where(
        and(
          eq(feesPriceEvolution.tokenAddress, balance.token),
          eq(feesPriceEvolution.holder, balance.feeHolder),
        ),
      )
      .execute()
      .then((res) => res[0]?.totalAmount || '0')

    logger.debug(
      `Previous total for ${balance.token} on ${balance.feeHolder}: ${previousTotal}`,
    )
    const amountDelta = currentAmount - BigInt(previousTotal)

    if (amountDelta > 0) {
      // token has been monitored for a while, but hasn't reached the threshold yet
      entries.push({
        tokenAddress: balance.token,
        price,
        amountDelta,
        holder: balance.feeHolder,
        decimals: tokenInfo.decimals,
      })
    } else if (amountDelta < 0) {
      /*
        There are less tokens
        They have either been manually subtracted (should never happen)
        The cron job has failed to delete the entries after it swapped the token 
       */

      // remove all previous entries
      logger.warning(
        `Encountered a negative delta for ${balance.token} on ${balance.feeHolder}: ${amountDelta}`,
      )
      await db
        .delete(feesPriceEvolution)
        .where(
          and(
            eq(feesPriceEvolution.tokenAddress, balance.token),
            eq(feesPriceEvolution.holder, balance.feeHolder),
          ),
        )
      entries.push({
        tokenAddress: balance.token,
        price,
        amountDelta: currentAmount,
        holder: balance.feeHolder,
        decimals: tokenInfo.decimals,
      })
    }
  }

  if (entries.length > 0) {
    logger.debug(`Inserting ${entries.length} entries`)
    await db.insert(feesPriceEvolution).values(entries)
  }

  logger.debug('Exit trackFeesEvolution')

  return entries
}

/**
 * Fetches all tokens that have a net value greater than the swap threshold
 * @returns Array of tracked tokens metadata that will be used for conversion
 */
async function getTokensOverThreshold(): Promise<TokenSwapInfo[]> {
  logger.debug('Enter getTokensOverThreshold')
  const results = await db
    .select({
      tokenAddress: feesPriceEvolution.tokenAddress,
      holder: feesPriceEvolution.holder,
      decimals: feesPriceEvolution.decimals,
      totalValue: sql<
        number | null
      >`sum(${feesPriceEvolution.price} * ${feesPriceEvolution.amountDelta})`,
      balance: sum(feesPriceEvolution.amountDelta),
    })
    .from(feesPriceEvolution)
    .groupBy(
      feesPriceEvolution.tokenAddress,
      feesPriceEvolution.holder,
      feesPriceEvolution.decimals,
    )
    .having(
      sql`abs(sum(${feesPriceEvolution.price} * ${feesPriceEvolution.amountDelta})) / power(10, ${feesPriceEvolution.decimals}) >= ${MINIMUM_VALUE_FOR_TOKEN_EXCHANGE}`,
    )

  logger.debug(`Found ${results.length} tokens over threshold`)

  logger.debug('Exit getTokensOverThreshold')

  return Promise.all(
    results.map(async (r) => ({
      token: r.tokenAddress,
      balance: BigInt(r.balance || '0'),
      decimals: r.decimals,
      feeHolder: r.holder,
      netValue: BigInt(Math.floor(r.totalValue || 0)),
    })),
  )
}

/**
 * Calls router API in order to get data for swapping two tokens
 * @param token Input token
 * @param amount Amount of input token
 * @param tokenOut Output token
 * @param to Receiver of the swap result
 */
async function getSwapRoutes(
  token: Address,
  amount: bigint,
  tokenOut: Address,
  to: Address,
) {
  const routeAPIClient = edenTreaty<RouterAPI>(ROUTER_API_URL)
  const { data: route, error } = await routeAPIClient.route.swap.v1.get({
    $query: {
      amount,
      tokenIn: nativeTokens.includes(token) ? WNATIVE_ADDRESS[CHAIN_ID] : token, // this is necessary because the contract automatically wraps native tokens into wrapped tokens before submitting the swap request
      tokenOut,
      to,
      maxSlippage: MAX_SLIPPAGE,
    },
  })

  if (
    error ||
    !route ||
    route.status !== 'Success' ||
    !route.hasExecutionArgs
  ) {
    logger.error('Failed to get swap route', { token, error })
    return null
  }

  if (route.priceImpact < PRICE_IMPACT_THRESHOLD) {
    swapStats.priceImpactTooHigh++
    logger.warning('Price impact too high', token)
    return null
  }

  return {
    swapTokenInfo: route.routerArgs.swapTokenInfo,
    pathDefinition: route.routerArgs.pathDefinition as Hex,
    executor: route.routerArgs.executor,
    referralCode: route.routerArgs.referralCode,
  }
}

/**
 * Calculate gas parameters for conversion execution.
 * We increase the priority fee in order to avoid slippage problems
 * We increase gas limit because transactions sometimes run out of gas
 * @param swapParams Swap parameters that are about to be passed to the smart contract
 * @param tokenInfo Token metadata that will be used in order to pass the contract the token to be withdrawn
 * @returns Gas parameters that will be passed to viem's writeContract function
 */
async function getGasParameters(
  swapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[],
  tokenInfo: TokenSwapInfo,
) {
  const gasEstimate = await publicClient.estimateContractGas({
    account: walletClient.account,
    address: obFeeManager,
    abi: OBFeeManagerAbi,
    functionName:
      tokenInfo.feeHolder === FeeHolder.OB_ROUTER
        ? 'convertRouterToken'
        : 'convertFeeVaultToken',
    args: [
      tokenInfo.token,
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
      swapParams.length > 0 ? swapParams[0].referralCode : 0,
    ],
  })

  const feeEstimates = await publicClient.estimateFeesPerGas()

  const adjustedGas = gasEstimate + (gasEstimate * 10n) / 100n

  const adjustedMaxPriorityFeePerGas = feeEstimates.maxPriorityFeePerGas
    ? (feeEstimates.maxPriorityFeePerGas * 15n) / 10n
    : undefined

  const adjustedMaxFeePerGas = feeEstimates.maxFeePerGas
    ? (feeEstimates.maxFeePerGas * 15n) / 10n
    : undefined

  return {
    gas: adjustedGas,
    maxPriorityFeePerGas: adjustedMaxPriorityFeePerGas,
    maxFeePerGas: adjustedMaxFeePerGas,
  }
}

/**
 * Map typescript enum value to solidity enum value
 * @param tokenInfo Object that contains the metadata about a token that should be swapped
 * @returns Array of swap parameters that will be used for swap call inside OBFeeManager contract
 */
async function getSwapParams(
  tokenInfo: TokenSwapInfo,
): Promise<NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[] | null> {
  const { balance, feeHolder, token } = tokenInfo

  if (feeHolder === FeeHolder.OB_ROUTER) {
    if (isSameAddress(token, HONEY_ADDRESS[CHAIN_ID])) return []

    const route = await getSwapRoutes(
      tokenInfo.token,
      balance,
      HONEY_ADDRESS[CHAIN_ID],
      feeCollector,
    )

    if (route) return [route]
  } else if (feeHolder === FeeHolder.OB_FEE_VAULT) {
    if (isSameAddress(tokenInfo.token, oogaTokenAddress)) {
      // Swap 40% to HONEY
      const amount = (balance * HONEY_PERCENTAGE_SPLIT) / 100n
      const route = await getSwapRoutes(
        tokenInfo.token,
        amount,
        HONEY_ADDRESS[CHAIN_ID],
        feeCollector,
      )

      if (route) return [route]
    } else if (isSameAddress(tokenInfo.token, HONEY_ADDRESS[CHAIN_ID])) {
      // Swap 60% to OOGA
      const amount = (balance * OOGA_PERCENTAGE_SPLIT) / 100n
      const route = await getSwapRoutes(
        tokenInfo.token,
        amount,
        oogaTokenAddress,
        obFeeManager,
      )
      if (route) return [route]
    } else {
      // Split 40/60 between HONEY and OOGA
      const honeyAmount = (balance * HONEY_PERCENTAGE_SPLIT) / 100n
      const oogaAmount = balance - honeyAmount

      const honeyRoute = await getSwapRoutes(
        tokenInfo.token,
        honeyAmount,
        HONEY_ADDRESS[CHAIN_ID],
        feeCollector,
      )
      const oogaRoute = await getSwapRoutes(
        tokenInfo.token,
        oogaAmount,
        oogaTokenAddress,
        obFeeManager,
      )

      if (honeyRoute && oogaRoute) return [honeyRoute, oogaRoute]
    }
  }

  return null
}

/**
 * Processes all tokens that need to be converted. It will do the following steps:
 *  1. Call the router API in order to obtain swap data needed for exchanging the collected tokens,
 *    a. All tokens are subject to a 40/60 split that will result in 40% of the token being swapped for a stable token
 *       and 60% of the token going into our rewards mechanism
 *    b. Corner cases such as stable/reward token being the input token are being handled accordingly
 *  2. Submit conversion transaction to chain
 *  3. If 2. is successful erase all db stored data specific to the converted token
 * @param tokensOverThreshold All tokens that are subject to conversion due to passing the threshold
 */
async function processTokenSwaps(tokensOverThreshold: TokenSwapInfo[]) {
  logger.debug('Enter processTokenSwaps')
  for (const tokenInfo of tokensOverThreshold) {
    const { number: blockNumber } = await publicClient.getBlock()

    try {
      const swapParams = await getSwapParams(tokenInfo)
      if (swapParams !== null) {
        logger.debug(`Processed a total of ${swapParams.length} swapParams`)

        const { request } = await publicClient.simulateContract({
          account: walletClient.account,
          address: obFeeManager,
          abi: OBFeeManagerAbi,
          functionName:
            tokenInfo.feeHolder === FeeHolder.OB_ROUTER
              ? 'convertRouterToken'
              : 'convertFeeVaultToken',
          args: [
            tokenInfo.token,
            tokenInfo.balance,
            swapParams.length > 0
              ? swapParams.map((p) => ({
                  ...p.swapTokenInfo,
                  inputAmount: BigInt(p.swapTokenInfo.inputAmount),
                  outputMin: BigInt(p.swapTokenInfo.outputMin),
                  outputQuote: BigInt(p.swapTokenInfo.outputQuote),
                }))
              : [],
            swapParams.length > 0
              ? swapParams.map((p) => p.pathDefinition)
              : [],
            swapParams.length > 0 ? swapParams[0].executor : zeroAddress,
            swapParams.length > 0 ? swapParams[0].referralCode : 0,
          ],
        })

        if (!DRY_RUN) {
          const { gas, maxFeePerGas, maxPriorityFeePerGas } =
            await getGasParameters(swapParams, tokenInfo)

          request.gas = gas
          request.maxFeePerGas = maxFeePerGas
          request.maxPriorityFeePerGas = maxPriorityFeePerGas

          const hash = await walletClient.writeContract(request)
          const { status } = await walletClient.waitForTransactionReceipt({
            hash,
          })

          if (status === 'success') {
            logger.info(
              `Conversion txn ${hash} for ${tokenInfo.token} has been successful`,
            )

            await db
              .delete(feesPriceEvolution)
              .where(
                and(
                  eq(feesPriceEvolution.tokenAddress, tokenInfo.token),
                  eq(feesPriceEvolution.holder, tokenInfo.feeHolder),
                ),
              )

            logger.info(`Successfully erased ${tokenInfo.token} entries`)
          } else {
            logger.error(
              `Conversion txn ${hash} for ${tokenInfo.token} has failed`,
              new Error('Fee conversion transaction reverted'),
            )
          }
        }
        logger.info('Successful', tokenInfo.token)
        swapStats.successful++
      }
    } catch (err) {
      if (err instanceof BaseError) {
        const revertError = err.walk(
          (err) => err instanceof ContractFunctionRevertedError,
        )
        if (revertError instanceof ContractFunctionRevertedError) {
          const errorName = revertError.data?.errorName ?? ''
          if (!errorName) {
            logger.error('Error name cannot be identified', err, blockNumber)
            swapStats.noErrorName++
          } else {
            if (errorName === 'SlippageExceeded') {
              swapStats.slippageExceeded++
            }
            logger.error(errorName, err, tokenInfo, blockNumber)
            swapStats.namedError++
          }
        } else {
          logger.error(
            'Non contract revert error encountered',
            err,
            tokenInfo,
            blockNumber,
          )
          swapStats.nonContractRevert++
        }
      } else {
        logger.error(
          'Something went wrong during swap',
          err,
          tokenInfo,
          blockNumber,
        )
        swapStats.unknownError++
      }
    }
  }

  logger.debug('Exit processTokenSwaps')
}

/* Entry point */
async function convertFees() {
  logger.debug('Starting fee conversion cron job')
  if (DRY_RUN) {
    logger.debug('Dry run mode is enabled')
  }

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
    obFeeVaultAddress,
  )
  logger.debug('Successfully fetched fee balances')

  await trackFeesEvolution(feeBalances, prices, tokenMap)

  const tokensOverThreshold = await getTokensOverThreshold()

  await processTokenSwaps(tokensOverThreshold)

  const { successful, slippageExceeded, priceImpactTooHigh } = swapStats
  logger.info(
    `Swap stats: successful: ${successful}, priceImpactTooHigh: ${priceImpactTooHigh}, slippageExceeded: ${slippageExceeded}`,
  )
}

export async function main() {
  try {
    await convertFees()
    logger.info('Fees conversion cron job has finished successfully')
  } catch (err) {
    logger.error(
      'Error encountered while running fees conversion and deposit cron job',
      err,
    )
  }
}
