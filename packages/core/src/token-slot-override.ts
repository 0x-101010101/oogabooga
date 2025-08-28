import {
  type Address,
  erc20Abi,
  type Hex,
  maxUint128,
  numberToHex,
  type StateOverride,
  zeroAddress,
  zeroHash,
} from 'viem'
import { encodeFunctionData, isAddressEqual } from 'viem/utils'
import type { DebugClient, getDebugClient } from './chainClient'
import { AddressMap, toLowerCaseAddress } from './data-structures'
import { type SafePromise, safeError, safeErrorStr, safeResult } from './safe'
import type {
  BalanceSimulation,
  PrestateTrace,
  TokenStorageInfo,
  TokenStorageSlots,
  TraceResult,
  TraceStateOverride,
} from './tracer-schema'

export class TokenSlotTracer {
  private debugClient: DebugClient
  private storageSlotCache: Map<string, TokenStorageSlots>
  private stateOverrideCache: Map<string, StateOverride>
  private traceStateOverrideCache: Map<string, TraceStateOverride>
  private chainId: number

  constructor(options: {
    chainId: number
    debugClient: ReturnType<typeof getDebugClient>
  }) {
    this.chainId = options.chainId
    this.debugClient = options.debugClient
    this.storageSlotCache = new AddressMap<TokenStorageSlots>()
    this.stateOverrideCache = new AddressMap<StateOverride>()
    this.traceStateOverrideCache = new AddressMap<TraceStateOverride>()

    this.stateOverrideCache.set('0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', [
      {
        address: '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1',
        stateDiff: [
          // sthype balance slot
          {
            slot: '0x0d4abc24ae6d53d8ad7b6c24bc381d97122344d64f19d9222382d1b8332bafcc',
            value:
              '0x00000000000000000000ffffffffffffffffffffffffffffffff0000000186a0',
          },
          // sthype checkpoint length slot
          {
            slot: '0x2b3b44d1355335c61fd4f35515d657456b87537df1754884f917a39874726e96',
            value:
              '0x0000000000000000000000000000000000000000000000000000000000000001',
          },
          // sthype allowance
          {
            slot: '0xea72ea17ef4e67097093bb68dd3fa272becc3591cf99767ec49101262c1f774c',
            value:
              '0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff',
          },
        ],
      },
    ])

    this.stateOverrideCache.set('0x94e8396e0869c9F2200760aF0621aFd240E1CF38', [
      {
        address: '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1',
        stateDiff: [
          // sthype balance slot
          {
            slot: '0x0d4abc24ae6d53d8ad7b6c24bc381d97122344d64f19d9222382d1b8332bafcc',
            value:
              '0x00000000000000000000ffffffffffffffffffffffffffffffff0000000186a0',
          },
          // sthype checkpoint length slot
          {
            slot: '0x2b3b44d1355335c61fd4f35515d657456b87537df1754884f917a39874726e96',
            value:
              '0x0000000000000000000000000000000000000000000000000000000000000001',
          },
          // sthype allowance
          {
            slot: '0xea72ea17ef4e67097093bb68dd3fa272becc3591cf99767ec49101262c1f774c',
            value:
              '0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff',
          },
        ],
      },
      {
        address: '0x94e8396e0869c9F2200760aF0621aFd240E1CF38',
        stateDiff: [
          {
            // wsthype allowance
            slot: '0xeeb57b05493db92b957eff674cf62fd8c550b3050318b4531bff397a8c9dba39',
            value:
              '0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff',
          },
        ],
      },
    ])

    this.traceStateOverrideCache.set(
      '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1',
      {
        '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1': {
          stateDiff: {
            // sthype balance slot
            '0x0d4abc24ae6d53d8ad7b6c24bc381d97122344d64f19d9222382d1b8332bafcc':
              '0x00000000000000000000ffffffffffffffffffffffffffffffff0000000186a0',
            // sthype checkpoint length slot
            '0x2b3b44d1355335c61fd4f35515d657456b87537df1754884f917a39874726e96':
              '0x0000000000000000000000000000000000000000000000000000000000000001',
            // sthype allowance
            '0xea72ea17ef4e67097093bb68dd3fa272becc3591cf99767ec49101262c1f774c':
              '0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff',
          },
        },
      },
    )

    this.traceStateOverrideCache.set(
      '0x94e8396e0869c9F2200760aF0621aFd240E1CF38',
      {
        '0x94e8396e0869c9F2200760aF0621aFd240E1CF38': {
          stateDiff: {
            '0xeeb57b05493db92b957eff674cf62fd8c550b3050318b4531bff397a8c9dba39':
              '0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff',
          },
        },
      },
    )
  }

  // Simple in-memory cache without expiration
  /**
   * Helper function to get cached storage slots for a token
   */
  private getCachedStorageSlots(
    chainId: number,
    from: Address,
    to: Address,
    tokenAddress: Address,
  ): TokenStorageSlots | null {
    const cacheKey = `${chainId}-${from.toLowerCase()}-${to.toLowerCase()}-${tokenAddress.toLowerCase()}`
    return this.storageSlotCache.get(cacheKey) || null
  }

  /**
   * Helper function to cache storage slots for a token
   */
  private setCachedStorageSlots(
    chainId: number,
    from: Address,
    to: Address,
    tokenAddress: Address,
    slots: { balanceSlot: Hex; allowanceSlot: Hex },
  ) {
    const cacheKey = `${chainId}-${from.toLowerCase()}-${to.toLowerCase()}-${tokenAddress.toLowerCase()}`
    this.storageSlotCache.set(cacheKey, slots)
  }

  /**
   * Creates balance and allowance simulations for reading operations
   */
  private createBalanceSimulations(
    tokenAddress: Address,
    from: Address,
    to: Address,
  ): BalanceSimulation[] {
    const simulations: BalanceSimulation[] = []

    // ERC20 BalanceOf: balanceOf(address owner)
    const balanceOfCallData = encodeFunctionData({
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [from],
    })

    simulations.push({
      type: 'balanceOf',
      tokenAddress,
      from,
      to,
      callData: balanceOfCallData,
    })

    // ERC20 Allowance: allowance(address owner, address spender)
    const allowanceCallData = encodeFunctionData({
      abi: erc20Abi,
      functionName: 'allowance',
      args: [from, to],
    })

    simulations.push({
      type: 'allowance',
      tokenAddress,
      from,
      to,
      callData: allowanceCallData,
    })

    return simulations
  }

  /**
   * Extracts storage slots from prestate trace
   */
  private extractStorageSlots(
    prestateTrace: PrestateTrace,
    tokenAddress: Address,
  ): { slot: string; value: string }[] {
    const tokenContract = prestateTrace[toLowerCaseAddress(tokenAddress)]
    if (!tokenContract?.storage) {
      return []
    }

    const storageSlots = Object.entries(tokenContract.storage).map(
      ([slot, value]) => ({
        slot,
        value: value as string,
      }),
    )

    return storageSlots
  }

  /**
   * Traces a balance simulation using prestate tracer
   */
  private async traceBalanceSimulation(
    simulation: BalanceSimulation,
    chainId: number,
    debugClient: DebugClient,
  ): SafePromise<TraceResult, string> {
    const traceCallParams = {
      account: simulation.from,
      to: simulation.tokenAddress, // Call the token contract
      data: simulation.callData,
      gas: 1000000n, // 1M gas should be way more than enough for ERC20 operations
      tracer: 'prestateTracer' as const,
      stateOverride: {
        [simulation.from]: {
          balance: maxUint128, // Give the from address plenty of ETH for gas fees
        },
      },
      tracerConfig: {
        diffMode: false, // Show prestate, not diff
      },
    }

    try {
      const prestateTrace = (await debugClient.traceCall(
        traceCallParams,
      )) as PrestateTrace

      // Extract storage slots from the prestate trace
      const storageSlots = this.extractStorageSlots(
        prestateTrace,
        simulation.tokenAddress,
      )

      return safeResult({
        simulationType: simulation.type,
        tokenAddress: simulation.tokenAddress,
        from: simulation.from,
        to: simulation.to,
        callData: simulation.callData,
        prestateTrace,
        storageSlots,
        timestamp: new Date().toISOString(),
        chainId,
      })
    } catch (error) {
      return safeErrorStr(
        `Error tracing token storage slots: ${error instanceof Error ? error.message : error}, ${simulation.type}, ${simulation.tokenAddress}`,
      )
    }
  }

  /**
   * Traces storage slots for a specific token's balance and allowance operations
   * safe function doesnt throw
   * @param chainId - The chain ID to trace on
   * @param tokenAddress - The token contract address to trace
   * @param rpcUrl - The RPC URL for the debug client
   * @returns Promise resolving to trace results and storage slot information
   */
  private async traceTokenStorageSlots(
    chainId: number,
    from: Address,
    to: Address,
    tokenAddress: Address,
    debugClient: DebugClient,
  ): Promise<
    | {
        status: 'success'
        traces: TraceResult[]
        storageInfo: TokenStorageInfo
      }
    | {
        status: 'skip'
        skipReason: 'Native token (zero address)'
      }
    | {
        status: 'failure'
        error: Error
      }
  > {
    try {
      // Check if token should be skipped
      if (isAddressEqual(tokenAddress, zeroAddress)) {
        return {
          status: 'skip',
          skipReason: 'Native token (zero address)',
        }
      }

      // Create balance simulations for this token
      const simulations = this.createBalanceSimulations(tokenAddress, from, to)
      const traces: TraceResult[] = []

      // Trace each simulation
      for (const simulation of simulations) {
        const [err, traceResult] = await this.traceBalanceSimulation(
          simulation,
          chainId,
          debugClient,
        )
        if (err) return { status: 'failure', error: new Error(err) }

        if (traceResult) {
          traces.push(traceResult)
        }

        // Small delay between traces to avoid overwhelming the node
        await new Promise((resolve) => setTimeout(resolve, 500))
      }

      // Extract stora  ge slot information
      let storageInfo: TokenStorageInfo = {
        address: tokenAddress,
      }

      // Analyze traces to find zero-value storage slots
      for (const trace of traces) {
        if (trace.prestateTrace) {
          const tokenContract =
            trace.prestateTrace[toLowerCaseAddress(tokenAddress)]
          if (tokenContract?.storage) {
            // Find storage slots with zero values
            const zeroValueSlots = Object.entries(tokenContract.storage)
              .filter(([_, value]) => value === zeroHash)
              .map(([slot]) => slot)

            if (zeroValueSlots.length > 0) {
              // Assign the first zero-value slot to the appropriate type
              if (trace.simulationType === 'balanceOf' && zeroValueSlots[0]) {
                storageInfo = {
                  ...storageInfo,
                  balanceSlot: zeroValueSlots[0],
                }
              } else if (
                trace.simulationType === 'allowance' &&
                zeroValueSlots[0]
              ) {
                storageInfo = {
                  ...storageInfo,
                  allowanceSlot: zeroValueSlots[0],
                }
              }
            }
          }
        }
      }

      return {
        status: 'success',
        traces,
        storageInfo,
      }
    } catch (error) {
      return {
        status: 'failure',
        error: error instanceof Error ? error : Error(JSON.stringify(error)),
      }
    }
  }

  /**
   * Dynamically discovers storage slots for a token using TokenService tracing
   */
  private async discoverTokenStorageSlots(
    from: Address,
    to: Address,
    tokenAddress: Address,
  ): SafePromise<
    | { isNative: false; balanceSlot: Hex; allowanceSlot: Hex }
    | { isNative: true }
  > {
    // Check cache first
    const cached = this.getCachedStorageSlots(
      this.chainId,
      from,
      to,
      tokenAddress,
    )
    if (cached) {
      return safeResult({
        isNative: false,
        balanceSlot: cached.balanceSlot,
        allowanceSlot: cached.allowanceSlot,
      })
    }

    const result = await this.traceTokenStorageSlots(
      this.chainId,
      from,
      to,
      tokenAddress,
      this.debugClient,
    )
    const status = result.status

    switch (status) {
      case 'success': {
        const slots = {
          balanceSlot: result.storageInfo.balanceSlot as Hex,
          allowanceSlot: result.storageInfo.allowanceSlot as Hex,
        }

        this.setCachedStorageSlots(this.chainId, from, to, tokenAddress, slots)

        return safeResult({ isNative: false, ...slots })
      }
      case 'skip': {
        return safeResult({ isNative: true })
      }
      case 'failure': {
        return safeError(result.error)
      }
      default:
        throw status satisfies never
    }
  }

  /**
   * Dynamic version that discovers storage slots on-demand using TokenService
   * @param owner - The address that will have the balance/allowance
   * @param token - The token contract address
   * @param approvalRecipient - The address that will be approved to spend tokens
   * @param chainId - The chain ID for the token
   * @param tokenService - TokenService instance for storage slot discovery
   * @param rpcUrl - RPC URL for tracing
   * @param allowance - The allowance amount to set (default: maxUint128 - 1)
   * @param balance - The balance amount to set (default: maxUint128 - 1)
   */
  public async getUnlimitedBalanceStateOverrides(
    from: Address,
    to: Address,
    token: Address,
    allowance: bigint = maxUint128,
    balance: bigint = maxUint128,
  ): SafePromise<StateOverride> {
    const cached = this.stateOverrideCache.get(token)
    if (cached) {
      return safeResult(cached)
    }

    // Discover storage slots for this specific token
    const [err, discoveredSlots] = await this.discoverTokenStorageSlots(
      from,
      to,
      token,
    )
    if (err) return safeError(err)
    const nativeBalanceOverride = {
      address: from,
      balance,
    }

    if (discoveredSlots.isNative) {
      return safeResult([nativeBalanceOverride])
    } else {
      return safeResult([
        nativeBalanceOverride,
        {
          address: token,
          stateDiff: [
            {
              slot: discoveredSlots.allowanceSlot,
              value: numberToHex(allowance, { size: 32 }),
            },
            {
              slot: discoveredSlots.balanceSlot,
              value: numberToHex(balance, { size: 32 }),
            },
          ],
        },
      ])
    }
  }

  public async getUnlimitedBalanceStateOverridesTraceCall(
    from: Address,
    to: Address,
    token: Address,
    allowance: bigint = maxUint128,
    balance: bigint = maxUint128,
  ): SafePromise<TraceStateOverride> {
    const cached = this.traceStateOverrideCache.get(token)
    if (cached) {
      return safeResult(cached)
    }

    // Discover storage slots for this specific token
    const [err, discoveredSlots] = await this.discoverTokenStorageSlots(
      from,
      to,
      token,
    )
    if (err) return safeError(err)

    const nativeBalanceOverride: TraceStateOverride = {
      [from]: {
        balance: maxUint128,
      },
    }
    if (discoveredSlots.isNative) {
      return safeResult(nativeBalanceOverride)
    } else {
      return safeResult({
        ...nativeBalanceOverride,
        [token]: {
          stateDiff: {
            [discoveredSlots.allowanceSlot]: numberToHex(allowance, {
              size: 32,
            }),
            [discoveredSlots.balanceSlot]: numberToHex(balance, { size: 32 }),
          },
        },
      })
    }
  }
}
