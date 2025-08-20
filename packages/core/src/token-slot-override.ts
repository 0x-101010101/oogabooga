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
import type { DebugClient } from './chainClient'
import { toLowerCaseAddress } from './data-structures'
import { type SafePromise, safeError, safeErrorStr, safeResult } from './safe'
import type { PrestateTrace } from './tracer-schema'

// Type for storage slot cache
type TokenStorageSlots = {
  balanceSlot: Hex
  allowanceSlot: Hex
}

// Interfaces for tracing functionality
interface BalanceSimulation {
  type: 'balanceOf' | 'allowance'
  tokenAddress: Address
  from: Address
  to: Address
  callData: Hex
}

interface TokenStorageInfo {
  address: Address
  balanceSlot?: string
  allowanceSlot?: string
}

interface TraceResult {
  simulationType: 'balanceOf' | 'allowance'
  tokenAddress: Address
  from: Address
  to: Address
  callData: Hex
  prestateTrace: PrestateTrace
  storageSlots: { slot: string; value: string }[]
}

// Simple in-memory cache without expiration
const STORAGE_SLOT_CACHE = new Map<string, TokenStorageSlots>()

/**
 * Helper function to get cached storage slots for a token
 */
function getCachedStorageSlots(
  chainId: number,
  from: Address,
  to: Address,
  tokenAddress: Address,
): TokenStorageSlots | null {
  const cacheKey = `${chainId}-${from.toLowerCase()}-${to.toLowerCase()}-${tokenAddress.toLowerCase()}`
  return STORAGE_SLOT_CACHE.get(cacheKey) || null
}

/**
 * Helper function to cache storage slots for a token
 */
function setCachedStorageSlots(
  chainId: number,
  from: Address,
  to: Address,
  tokenAddress: Address,
  slots: { balanceSlot: Hex; allowanceSlot: Hex },
): void {
  const cacheKey = `${chainId}-${from.toLowerCase()}-${to.toLowerCase()}-${tokenAddress.toLowerCase()}`
  STORAGE_SLOT_CACHE.set(cacheKey, slots)
}

/**
 * Creates balance and allowance simulations for reading operations
 */
function createBalanceSimulations(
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
function extractStorageSlots(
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
async function traceBalanceSimulation(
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
    const storageSlots = extractStorageSlots(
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
async function traceTokenStorageSlots(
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
    const simulations = createBalanceSimulations(tokenAddress, from, to)
    const traces: TraceResult[] = []

    // Trace each simulation
    for (const simulation of simulations) {
      const [err, traceResult] = await traceBalanceSimulation(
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
async function discoverTokenStorageSlots(
  chainId: number,
  from: Address,
  to: Address,
  tokenAddress: Address,
  debugClient: DebugClient,
): SafePromise<
  { isNative: false; balanceSlot: Hex; allowanceSlot: Hex } | { isNative: true }
> {
  // Check cache first
  const cached = getCachedStorageSlots(chainId, from, to, tokenAddress)
  if (cached) {
    return safeResult({
      isNative: false,
      balanceSlot: cached.balanceSlot,
      allowanceSlot: cached.allowanceSlot,
    })
  }

  const result = await traceTokenStorageSlots(
    chainId,
    from,
    to,
    tokenAddress,
    debugClient,
  )
  const status = result.status

  switch (status) {
    case 'success': {
      const slots = {
        balanceSlot: result.storageInfo.balanceSlot as Hex,
        allowanceSlot: result.storageInfo.allowanceSlot as Hex,
      }

      setCachedStorageSlots(chainId, from, to, tokenAddress, slots)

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
export async function getUnlimitedBalanceStateOverrides(
  from: Address,
  to: Address,
  token: Address,
  chainId: number,
  debugClient: DebugClient,
  allowance: bigint = maxUint128,
  balance: bigint = maxUint128,
): SafePromise<StateOverride> {
  // Discover storage slots for this specific token
  const [err, discoveredSlots] = await discoverTokenStorageSlots(
    chainId,
    from,
    to,
    token,
    debugClient,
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

//https://geth.ethereum.org/docs/interacting-with-geth/rpc/objects#state-override-set
export type TraceStateOverride = {
  [key: Address]: {
    stateDiff?: {
      [key: Hex]: Hex
    }
    balance?: bigint
    nonce?: bigint
    code?: Hex
    state?: {
      [key: Hex]: Hex
    }
    movePrecompileToAddress?: Address
  }
}

export async function getUnlimitedBalanceStateOverridesTraceCall(
  from: Address,
  to: Address,
  token: Address,
  chainId: number,
  debugClient: DebugClient,
  allowance: bigint = maxUint128,
  balance: bigint = maxUint128,
): SafePromise<TraceStateOverride> {
  // Discover storage slots for this specific token
  const [err, discoveredSlots] = await discoverTokenStorageSlots(
    chainId,
    from,
    to,
    token,
    debugClient,
  )
  if (err) return safeError(err)

  const nativeBalanceOverride = {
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
          [discoveredSlots.allowanceSlot]: numberToHex(allowance, { size: 32 }),
          [discoveredSlots.balanceSlot]: numberToHex(balance, { size: 32 }),
        },
      },
    })
  }
}
