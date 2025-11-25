import {
  type CommonConfigSupportedChainId,
  getCommonConfig,
} from '@oogabooga/config-manager'
import {
  getPublicClient,
  getWalletClient,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { isPromiseFulfilled } from '@oogabooga/graph'
import { OBFeeManagerV2Abi } from '@oogabooga/graph/abi'
import { OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { eq, type PonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import type { PublicAPI } from '@oogabooga/public-api/types'
import {
  FeeHolder,
  type FeeHolderTokenBalance,
  getGasParameters,
  getSwapRoutes,
  NATIVE_TOKEN_ADDRESS,
  nativeTokens,
  prepareFunctionParams,
  type TokenBalance,
  type TokenSwapInfo,
} from '@oogabooga/swap-helper'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import {
  type Address,
  BaseError,
  ContractFunctionRevertedError,
  erc20Abi,
  getAddress,
  type Hex,
  isAddressEqual,
  zeroAddress,
} from 'viem'
import {
  DRY_RUN,
  IGNORED_TOKENS,
  MAX_SLIPPAGE,
  MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  MINIMUM_VALUE_FOR_TOKEN_EXCHANGE,
  NODE_ENV,
  OOGA_PERCENTAGE_SPLIT,
  PRICE_IMPACT_THRESHOLD,
  PUBLIC_API_URL,
  STABLE_PERCENTAGE_SPLIT,
  TOKEN_LIST_API_URL,
} from '../config'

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
      prices.reduce(
        (acc, { address, price }) => {
          acc[address] = price
          return acc
        },
        {} as { [x: `0x${string}`]: number },
      ),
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
    const publicAPIClient = treaty<PublicAPI>(PUBLIC_API_URL)

    const { data, error } = await publicAPIClient.v1.prices.get({
      query: {},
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
    const tokenListAPIClient = treaty<TokenListAPI>(TOKEN_LIST_API_URL)

    const { data, error } = await tokenListAPIClient['token-list'].tokens.get({
      query: {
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
   * Map typescript enum value to solidity enum value
   * @param tokenInfo Object that contains the metadata about a token that should be swapped
   * @returns Array of swap parameters that will be used for swap call inside OBFeeManager contract
   */
  async getSwapParams(
    tokenInfo: TokenSwapInfo,
  ): Promise<NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[] | null> {
    if (!this.oogaTokenAddress) {
      throw new Error('Ooga token address is not set')
    }
    if (isAddressEqual(tokenInfo.token, this.oogaTokenAddress)) {
      // Swap 40% to stable
      const amount = (tokenInfo.balance * STABLE_PERCENTAGE_SPLIT) / 100n
      const route = await getSwapRoutes({
        token: tokenInfo.token,
        amount,
        tokenOut: this.stableToken,
        to: this.feeCollector,
        chainId: this.chainId,
        publicApiUrl: PUBLIC_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })

      if (route) return [route]
    } else if (isAddressEqual(tokenInfo.token, this.stableToken)) {
      // Swap 60% to OOGA
      const amount = (tokenInfo.balance * OOGA_PERCENTAGE_SPLIT) / 100n
      const route = await getSwapRoutes({
        token: tokenInfo.token,
        amount,
        tokenOut: this.oogaTokenAddress,
        to: this.obFeeManager,
        chainId: this.chainId,
        publicApiUrl: PUBLIC_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })
      if (route) return [route]
    } else {
      // Split 40/60 between stable and OOGA
      const stableAmount = (tokenInfo.balance * STABLE_PERCENTAGE_SPLIT) / 100n
      const oogaAmount = tokenInfo.balance - stableAmount

      const stableRoute = await getSwapRoutes({
        token: tokenInfo.token,
        amount: stableAmount,
        tokenOut: this.stableToken,
        to: this.feeCollector,
        chainId: this.chainId,
        publicApiUrl: PUBLIC_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })
      const oogaRoute = await getSwapRoutes({
        token: tokenInfo.token,
        amount: oogaAmount,
        tokenOut: this.oogaTokenAddress,
        to: this.obFeeManager,
        chainId: this.chainId,
        publicApiUrl: PUBLIC_API_URL,
        maxSlippage: MAX_SLIPPAGE,
        priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
      })

      if (stableRoute && oogaRoute) return [stableRoute, oogaRoute]
    }

    return null
  }

  // this method is meant to be called on networks where we don't have ooga token (Hyperliquid)
  async getStableSwapParams(tokenInfo: TokenSwapInfo) {
    if (!this.stableToken) {
      throw new Error('Stable token address is not set')
    }

    const route = await getSwapRoutes({
      token: tokenInfo.token,
      amount: tokenInfo.balance,
      tokenOut: this.stableToken,
      to: this.obFeeManager,
      chainId: this.chainId,
      publicApiUrl: PUBLIC_API_URL,
      maxSlippage: MAX_SLIPPAGE,
      priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
    })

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

  getStableTokenSwapContractParams(tokenInfo: TokenSwapInfo) {
    if (!this.stableToken) {
      throw new Error('Stable token address is not set')
    }

    return prepareFunctionParams({
      abi: OBFeeManagerV2Abi,
      functionName:
        tokenInfo.feeHolder === FeeHolder.OB_ROUTER
          ? 'convertRouterToken'
          : 'convertFeeVaultToken',
      args: [
        tokenInfo.token,
        tokenInfo.balance,
        [], // empty swap params
        [], // empty pathDefinition
        zeroAddress, // executor
        0, // referralCode
      ],
    })
  }

  getRegularSwapContractParams(
    tokenInfo: TokenSwapInfo,
    swapParams: NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[] = [],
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
          // If ooga dont convert for now...
          // contractParams = this.getOogaSwapContractParams(tokenInfo)
          continue
        } else if (isAddressEqual(tokenInfo.token, this.stableToken)) {
          contractParams = this.getStableTokenSwapContractParams(tokenInfo)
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
        }
        const { request } = await this.publicClient.simulateContract({
          account: this.walletClient.account,
          address: this.obFeeManager,
          ...contractParams,
        })

        if (!DRY_RUN) {
          const { gas, maxFeePerGas, maxPriorityFeePerGas } =
            await getGasParameters(
              contractParams,
              this.publicClient,
              this.walletClient,
              this.obFeeManager,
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
              `Conversion txn ${hash} for ${tokenInfo.token} has been successful`,
            )
          } else {
            logger.error(
              `Conversion txn ${hash} for ${tokenInfo.token} has failed`,
              new Error('Fee conversion transaction reverted'),
            )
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
