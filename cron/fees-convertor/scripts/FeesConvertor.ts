import {
  type CommonConfigSupportedChainId,
  getCommonConfig,
} from '@oogabooga/config-manager'
import {
  getPublicClient,
  getWalletClient,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { WNATIVE_ADDRESS, isPromiseFulfilled } from '@oogabooga/graph'
import { OBFeeManagerV2Abi } from '@oogabooga/graph/abi'
import { OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import type { PonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { eq } from 'drizzle-orm'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  type Hex,
  erc20Abi,
  getAddress,
  isAddressEqual,
  zeroAddress,
} from 'viem'
import {
  DRY_RUN,
  IGNORED_TOKENS,
  MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  MAX_SLIPPAGE,
  MINIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  NODE_ENV,
  OOGA_PERCENTAGE_SPLIT,
  PRICE_IMPACT_THRESHOLD,
  ROUTER_API_URL,
  STABLE_PERCENTAGE_SPLIT,
  TOKEN_LIST_API_URL,
} from '../config'
import {
  FeeHolder,
  type FeeHolderTokenBalance,
  type FunctionParams,
  NATIVE_TOKEN_ADDRESS,
  type TokenBalance,
  type TokenSwapInfo,
  nativeTokens,
  prepareFunctionParams,
} from '../types'

export class FeesConvertor {
  swapStats = {
    slippageExceeded: 0,
    nonContractRevert: 0,
    noErrorName: 0,
    unknownError: 0,
    namedError: 0,
    priceImpactTooHigh: 0,
    successful: 0,
  }

  ponderDb: PonderDb
  walletClient: ReturnType<typeof getWalletClient>
  publicClient: ReturnType<typeof getPublicClient>

  oogaTokenAddress: Address | null = null
  obFeeVault: Address
  obFeeManager: Address
  feeCollector: Address
  stableToken: Address
  obRouter: Address
  chainId: CommonConfigSupportedChainId

  constructor(options: {
    ponderDb: PonderDb
    chainId: CommonConfigSupportedChainId
    rpcUrl: string
    privateKey: Hex
    oogaTokenAddress: Address | null
    usdcAddress: Address | null
    usdtAddress: Address | null
  }) {
    this.ponderDb = options.ponderDb

    if (!options.usdcAddress && !options.usdtAddress) {
      throw new Error('Either USDC or USDT address must be provided')
    }

    this.stableToken = (options.usdcAddress || options.usdtAddress) as Address
    this.oogaTokenAddress = options.oogaTokenAddress

    this.walletClient = getWalletClient(
      options.chainId,
      options.rpcUrl,
      options.privateKey,
    )
    logger.info(`Account set to ${this.walletClient.account.address}`)

    this.publicClient = getPublicClient(options.chainId, options.rpcUrl)

    const config = getCommonConfig(options.chainId, NODE_ENV)

    this.obFeeVault = config.obFeeVault
    this.obFeeManager = config.obFeeManager
    this.feeCollector = config.feeCollector
    this.obRouter = OB_ROUTER_ADDRESS[options.chainId]
    this.chainId = options.chainId
  }
  /**
   * Fetch balances for provided tokens and owner
   * @param owner Address of the user
   * @param tokens Token list whose balances are due to be fetched. ONLY be called with ERC20 token addresses
   * @returns Array of TokenBalance entries
   */
  async fetchBalances(
    owner: Address,
    tokens: Address[],
  ): Promise<TokenBalance[]> {
    return Promise.all(
      tokens.map(async (token) => {
        const balance = await this.publicClient.readContract({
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
  async fetchCollectedTokens(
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
      this.fetchBalances(obRouterAddress, erc20Tokens).then((balances) =>
        balances.filter(({ balance }) => balance > 0n),
      ),
      this.fetchBalances(obFeeVaultAddress, erc20Tokens).then((balances) =>
        balances.filter(({ balance }) => balance > 0n),
      ),
      this.publicClient.getBalance({
        address: obRouterAddress,
      }),
      this.publicClient.getBalance({
        address: obFeeVaultAddress,
      }),
    ])

    return (
      (
        [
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
        ] satisfies FeeHolderTokenBalance[]
      )
        // Filter out tokens that are present in the IGNORED_TOKENS blacklist
        .filter(({ token }) =>
          IGNORED_TOKENS.every(
            (ignored) => !isAddressEqual(ignored, getAddress(token)),
          ),
        )
    )
  }

  async start() {
    try {
      await this.instantFeesConversion()
      logger.info('Fees conversion cron job has finished successfully')
    } catch (err) {
      logger.error(
        'Error encountered while running fees conversion and deposit cron job',
        err,
      )
    }
  }

  /* Entry point */
  async instantFeesConversion() {
    logger.info('Starting fee conversion cron job')
    if (DRY_RUN) {
      logger.debug('Dry run mode is enabled')
    }

    const [tradedTokens, prices, tokenList] = await Promise.all([
      this.getTradedTokens(),
      this.getTokenPrices(),
      this.getTokenList(),
    ])

    if (!prices || !tokenList) {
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

    const untrackedTokens: Address[] = []
    const tokenInfoPromises = []

    for (const tradedToken of tradedTokens) {
      const lowercaseAddress = toLowerCaseAddress(tradedToken)
      if (!tokenMap[lowercaseAddress]) {
        untrackedTokens.push(tradedToken)
        tokenInfoPromises.push(() =>
          this.publicClient.readContract({
            address: tradedToken,
            abi: erc20Abi,
            functionName: 'decimals',
          }),
        )
      }
    }

    const untrackedTokensInfo = await Promise.allSettled(
      tokenInfoPromises.map((c) => c()),
    )
    logger.info(
      'Fetching decimals for untracked tokens',
      untrackedTokens.length,
    )

    untrackedTokensInfo.forEach((untrackedTokenInfo, index) => {
      const tokenAddress = untrackedTokens[index]
      if (isPromiseFulfilled(untrackedTokenInfo)) {
        tokenMap[toLowerCaseAddress(tokenAddress)] = {
          decimals: untrackedTokenInfo.value,
        }
      } else {
        logger.warning(`Failed to fetch decimals for ${tokenAddress}`)
      }
    })

    const erc20Tokens = tradedTokens.filter(
      (token) => !!token && !nativeTokens.includes(token.toLowerCase()),
    )

    const feeBalances = await this.fetchCollectedTokens(
      erc20Tokens,
      this.obRouter,
      this.obFeeVault,
    )
    logger.info('Successfully fetched fee balances', feeBalances.length)

    const tokensToBeSwapped = this.instantSwapBalancesPreparation(
      feeBalances,
      tokenMap,
      prices,
    )

    logger.info(
      `Found ${tokensToBeSwapped.length} tokens that need to be swapped`,
    )

    await this.processTokenSwaps(tokensToBeSwapped)

    const {
      successful,
      slippageExceeded,
      priceImpactTooHigh,
      namedError,
      noErrorName,
      nonContractRevert,
      unknownError,
    } = this.swapStats
    logger.info(
      `Swap stats: successful: ${successful}, priceImpactTooHigh: ${priceImpactTooHigh}, slippageExceeded: ${slippageExceeded}`,
    )
    if (!successful && !slippageExceeded && !priceImpactTooHigh) {
      // this means that the run hasn't resulted in any positively concluding swaps
      logger.warning('Fees conversion run unsuccessful', {
        namedError,
        noErrorName,
        nonContractRevert,
        unknownError,
      })
    }
  }

  instantSwapBalancesPreparation(
    feeBalances: FeeHolderTokenBalance[],
    tokenMap: { [x: Address]: { decimals: number } },
    prices: { [x: `0x${string}`]: number },
  ): TokenSwapInfo[] {
    return feeBalances
      .map((feeBalance) => {
        const tokenInfo = tokenMap[feeBalance.token]
        const price = prices[feeBalance.token]
        if (!tokenInfo) {
          logger.warning('Token info could not be found', [feeBalance])

          return null
        }

        if (!price) {
          logger.info('Price could not be found', [feeBalance])

          // convert the whole balance of tokens that don't have pricing set
          return {
            token: feeBalance.token,
            balance: feeBalance.balance,
            decimals: tokenInfo.decimals,
            feeHolder: feeBalance.feeHolder,
          }
        }

        const netValue =
          (Number(feeBalance.balance) / 10 ** tokenInfo.decimals) * price
        logger.debug(
          `Net value for token ${feeBalance.token}  in ${feeBalance.feeHolder} is ${netValue}`,
        )

        if (netValue < MINIMUM_VALUE_FOR_TOKEN_EXCHANGE) {
          return null
        }

        if (netValue > MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE) {
          const adjustedAmount =
            (BigInt(MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE) * feeBalance.balance) /
            BigInt(Math.floor(netValue))
          logger.debug(
            `Adjusted balance to be withdrawn for ${feeBalance.token} is ${adjustedAmount}. Previous ${feeBalance.balance}`,
          )
          return {
            token: feeBalance.token,
            balance: adjustedAmount,
            decimals: tokenInfo.decimals,
            feeHolder: feeBalance.feeHolder,
          }
        }

        return {
          token: feeBalance.token,
          balance: feeBalance.balance,
          decimals: tokenInfo.decimals,
          feeHolder: feeBalance.feeHolder,
        }
      })
      .filter((tsi) => !!tsi)
  }

  /**
   * Fetch all time trading volumes from analytics module
   * @returns Array of volumes for each token that has been historically traded
   */
  async getTradedTokens() {
    const tradedTokens = await this.ponderDb
      .selectDistinctOn([obRouterSwap.outputToken], {
        token: obRouterSwap.outputToken,
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))

    return tradedTokens.map(({ token }) => token)
  }

  /**
   * Fetch all the instantaneous prices for tokens tracked by our protocol
   * @returns Map of all prices by tokens tracked by our protocol
   */
  async getTokenPrices() {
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
  async getTokenList() {
    const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKEN_LIST_API_URL)

    const { data, error } = await tokenListAPIClient['token-list'].tokens.get({
      $query: {
        chainId: this.chainId,
      },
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
   * Calls router API in order to get data for swapping two tokens
   * @param token Input token
   * @param amount Amount of input token
   * @param tokenOut Output token
   * @param to Receiver of the swap result
   */
  async getSwapRoutes(
    token: Address,
    amount: bigint,
    tokenOut: Address,
    to: Address,
  ) {
    const routeAPIClient = edenTreaty<RouterAPI>(ROUTER_API_URL)
    const { data: route, error } = await routeAPIClient.route.swap.v1.get({
      $query: {
        amount,
        tokenIn: nativeTokens.includes(token)
          ? WNATIVE_ADDRESS[this.chainId]
          : token, // this is necessary because the contract automatically wraps native tokens into wrapped tokens before submitting the swap request
        tokenOut,
        to,
        maxSlippage: MAX_SLIPPAGE,
        liquidityProviders: [],
      },
    })

    // Ignore the case for NoWay no need to log
    if (route?.status === 'NoWay') {
      logger.info('No way found for token', { token })
      return null
    }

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
      this.swapStats.priceImpactTooHigh++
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
  async getGasParameters(
    contractParams: FunctionParams<typeof OBFeeManagerV2Abi>,
  ) {
    const gasEstimate = await this.publicClient.estimateContractGas({
      account: this.walletClient.account,
      address: this.obFeeManager,
      ...contractParams,
    })

    const feeEstimates = await this.publicClient.estimateFeesPerGas()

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
  async getSwapParams(
    tokenInfo: TokenSwapInfo,
  ): Promise<
    NonNullable<Awaited<ReturnType<typeof this.getSwapRoutes>>>[] | null
  > {
    if (!this.oogaTokenAddress) {
      throw new Error('Ooga token address is not set')
    }
    if (isAddressEqual(tokenInfo.token, this.oogaTokenAddress)) {
      // Swap 40% to stable
      const amount = (tokenInfo.balance * STABLE_PERCENTAGE_SPLIT) / 100n
      const route = await this.getSwapRoutes(
        tokenInfo.token,
        amount,
        this.stableToken,
        this.feeCollector,
      )

      if (route) return [route]
    } else if (isAddressEqual(tokenInfo.token, this.stableToken)) {
      // Swap 60% to OOGA
      const amount = (tokenInfo.balance * OOGA_PERCENTAGE_SPLIT) / 100n
      const route = await this.getSwapRoutes(
        tokenInfo.token,
        amount,
        this.oogaTokenAddress,
        this.obFeeManager,
      )
      if (route) return [route]
    } else {
      // Split 40/60 between stable and OOGA
      const stableAmount = (tokenInfo.balance * STABLE_PERCENTAGE_SPLIT) / 100n
      const oogaAmount = tokenInfo.balance - stableAmount

      const stableRoute = await this.getSwapRoutes(
        tokenInfo.token,
        stableAmount,
        this.stableToken,
        this.feeCollector,
      )
      const oogaRoute = await this.getSwapRoutes(
        tokenInfo.token,
        oogaAmount,
        this.oogaTokenAddress,
        this.obFeeManager,
      )

      if (stableRoute && oogaRoute) return [stableRoute, oogaRoute]
    }

    return null
  }

  // this method is meant to be called on networks where we don't have ooga token (Hyperliquid)
  async getStableSwapParams(tokenInfo: TokenSwapInfo) {
    if (!this.stableToken) {
      throw new Error('Stable token address is not set')
    }

    const route = await this.getSwapRoutes(
      tokenInfo.token,
      tokenInfo.balance,
      this.stableToken,
      this.obFeeManager,
    )

    if (route) return [route]

    return null
  }

  getOogaSwapContractParams(tokenInfo: TokenSwapInfo) {
    if (
      this.oogaTokenAddress &&
      !isAddressEqual(tokenInfo.token, this.oogaTokenAddress)
    ) {
      throw new Error('Unsupported token')
    }

    return prepareFunctionParams({
      abi: OBFeeManagerV2Abi,
      functionName:
        tokenInfo.feeHolder === FeeHolder.OB_ROUTER
          ? 'convertRouterOogaToken'
          : 'convertFeeVaultOogaToken',
      args: [tokenInfo.balance, STABLE_PERCENTAGE_SPLIT * 100n],
    })
  }

  getRegularSwapContractParams(
    tokenInfo: TokenSwapInfo,
    swapParams: NonNullable<
      Awaited<ReturnType<typeof this.getSwapRoutes>>
    >[] = [],
  ) {
    if (
      this.oogaTokenAddress &&
      isAddressEqual(tokenInfo.token, this.oogaTokenAddress)
    ) {
      throw new Error('Unsupported token')
    }
    const functionName =
      tokenInfo.feeHolder === FeeHolder.OB_ROUTER
        ? 'convertRouterToken'
        : 'convertFeeVaultToken'
    const args = [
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
    ] as const

    return prepareFunctionParams({
      abi: OBFeeManagerV2Abi,
      functionName,
      args,
    })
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
  async processTokenSwaps(tokensOverThreshold: TokenSwapInfo[]) {
    logger.debug('Enter processTokenSwaps')
    for (const tokenInfo of tokensOverThreshold) {
      const { number: blockNumber } = await this.publicClient.getBlock()

      try {
        let contractParams
        if (
          this.oogaTokenAddress &&
          isAddressEqual(tokenInfo.token, this.oogaTokenAddress)
        ) {
          contractParams = this.getOogaSwapContractParams(tokenInfo)
        } else {
          const swapParams = this.oogaTokenAddress
            ? await this.getSwapParams(tokenInfo)
            : await this.getStableSwapParams(tokenInfo)
          if (swapParams === null) {
            logger.debug(`Could not get swap params for ${tokenInfo.token}`)
            continue
          }

          logger.debug(`Processed a total of ${swapParams.length} swapParams`)
          contractParams = this.getRegularSwapContractParams(
            tokenInfo,
            swapParams,
          )
          const { request } = await this.publicClient.simulateContract({
            account: this.walletClient.account,
            address: this.obFeeManager,
            ...contractParams,
          })

          if (!DRY_RUN) {
            const { gas, maxFeePerGas, maxPriorityFeePerGas } =
              await this.getGasParameters(contractParams)

            request.gas = gas
            request.maxFeePerGas = maxFeePerGas
            request.maxPriorityFeePerGas = maxPriorityFeePerGas

            const hash = await this.walletClient.writeContract(request)
            const { status } =
              await this.walletClient.waitForTransactionReceipt({
                hash,
              })

            if (status === 'success') {
              logger.info(
                `Conversion txn ${hash} for ${tokenInfo.token} has been successful`,
              )
            } else {
              logger.error(
                `Conversion txn ${hash} for ${tokenInfo.token} has failed`,
                new Error('Fee conversion transaction reverted'),
              )
            }
          }
          logger.info('Successful', tokenInfo.token)
          this.swapStats.successful++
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
              this.swapStats.noErrorName++
            } else {
              if (errorName === 'SlippageExceeded') {
                this.swapStats.slippageExceeded++
              }
              logger.error(errorName, err, tokenInfo, blockNumber)
              this.swapStats.namedError++
            }
          } else {
            logger.error(
              'Non contract revert error encountered',
              err,
              tokenInfo,
              blockNumber,
            )
            this.swapStats.nonContractRevert++
          }
        } else {
          logger.error(
            'Something went wrong during swap',
            err,
            tokenInfo,
            blockNumber,
          )
          this.swapStats.unknownError++
        }
      }
    }

    logger.debug('Exit processTokenSwaps')
  }
}
