import { Address as zAddress } from 'abitype/zod'
import type {
  Account,
  Address,
  BlockTag,
  Chain,
  ExactPartial,
  FormattedTransactionRequest,
  Hash,
  Hex,
  RpcTransactionRequest,
  StateOverride,
  UnionOmit,
} from 'viem'
import { z } from 'zod'
import { zHex } from './schemas/utils'

export type TraceCallRpcSchema = {
  Method: 'debug_traceCall'
  Parameters:
    | [ExactPartial<RpcTransactionRequest>, Hex | BlockTag]
    | [
        ExactPartial<RpcTransactionRequest>,
        BlockTag | Hex,
        {
          tracer: 'callTracer' | 'prestateTracer'
          tracerConfig?: {
            onlyTopCall?: boolean
            withLog?: boolean
            diffMode?: boolean
          }
          stateOverrides?: TraceStateOverride | StateOverride
        },
      ]
  ReturnType: RpcCallTrace
}

export type RpcCallType =
  | 'CALL'
  | 'STATICCALL'
  | 'DELEGATECALL'
  | 'CREATE'
  | 'CREATE2'
  | 'SELFDESTRUCT'
  | 'CALLCODE'

export type RpcLogTrace = {
  address: Address
  data: Hex
  position: Hex
  topics: [Hex, ...Hex[]]
}

export type RpcCallTrace = {
  from: Address
  gas: Hex
  gasUsed: Hex
  to: Address
  input: Hex | '0x' // Allow both valid hex and empty input
  output?: Hex
  error?: string
  revertReason?: string
  calls?: RpcCallTrace[]
  logs?: RpcLogTrace[]
  value?: Hex
  type: RpcCallType
}

// Zod schemas for trace call validation
export const rpcCallTypeSchema = z.enum([
  'CALL',
  'STATICCALL',
  'DELEGATECALL',
  'CREATE',
  'CREATE2',
  'SELFDESTRUCT',
  'CALLCODE',
])

export const rpcLogTraceSchema = z.object({
  address: zAddress,
  data: zHex,
  position: zHex,
  topics: z.array(zHex).min(1),
})

export const rpcCallTraceSchema: z.ZodSchema = z.lazy(() =>
  z.object({
    from: zAddress,
    gas: zHex,
    gasUsed: zHex,
    to: zAddress,
    input: z.union([zHex, z.literal('0x')]), // Allow both valid hex and empty input
    output: zHex.optional(),
    error: z.string().optional(),
    revertReason: z.string().optional(),
    calls: z.array(z.lazy(() => rpcCallTraceSchema)).optional(),
    logs: z.array(rpcLogTraceSchema).optional(),
    value: zHex.optional(),
    type: rpcCallTypeSchema,
  }),
)

// Prestate trace validation (for prestateTracer)
export const prestateTraceContractSchema = z.object({
  balance: zHex.optional(),
  code: zHex.optional(),
  nonce: z.coerce.number().int().min(0).optional(),
  storage: z.record(zHex, zHex).optional(),
})

export const prestateTraceSchema = z.record(
  zAddress,
  prestateTraceContractSchema,
)

export type PrestateTrace = z.infer<typeof prestateTraceSchema>

// Union type for all possible trace results
export const traceCallResultSchema = z.union([
  rpcCallTraceSchema,
  prestateTraceSchema,
])

export type TraceCallResult = z.infer<typeof traceCallResultSchema>

export type TraceCallParameters<
  chain extends Chain | undefined = Chain | undefined,
> = UnionOmit<FormattedTransactionRequest<chain>, 'from'> & {
  account?: Account | Address | undefined
  tracer?: 'callTracer' | 'prestateTracer'
  tracerConfig?: {
    onlyTopCall?: boolean
    withLog?: boolean
    diffMode?: boolean
  }
  stateOverride?: StateOverride | TraceStateOverride | undefined
} & (
    | {
        blockNumber?: bigint | undefined
        blockTag?: undefined
      }
    | {
        blockNumber?: undefined
        blockTag?: BlockTag | undefined
      }
  )

export type TraceTransactionRpcSchema = {
  Method: 'debug_traceTransaction'
  Parameters:
    | [Hash]
    | [
        Hash,
        {
          tracer?: 'callTracer' | 'prestateTracer' | '4byteTracer' | string
          tracerConfig?: {
            onlyTopCall?: boolean
            withLog?: boolean
            diffMode?: boolean
            [key: string]: unknown
          }
        },
      ]
  ReturnType: RpcCallTrace | RpcPrestateTrace | Rpc4ByteTrace
}

export type RpcPrestateTrace = {
  pre?: Record<
    string,
    {
      balance?: string
      nonce?: number
      code?: string
      storage?: Record<string, string>
    }
  >
  post?: Record<
    string,
    {
      balance?: string
      nonce?: number
      code?: string
      storage?: Record<string, string>
    }
  >
}

export type Rpc4ByteTrace = Record<string, number>

export type TraceTransactionParameters = {
  hash: Hash
  tracer?: 'callTracer' | 'prestateTracer' | '4byteTracer' | string
  tracerConfig?: {
    onlyTopCall?: boolean
    withLog?: boolean
    diffMode?: boolean
    [key: string]: unknown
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

// Type for storage slot cache
export type TokenStorageSlots = {
  balanceSlot: Hex
  allowanceSlot: Hex
}

// Interfaces for tracing functionality
export interface BalanceSimulation {
  type: 'balanceOf' | 'allowance'
  tokenAddress: Address
  from: Address
  to: Address
  callData: Hex
}

export interface TokenStorageInfo {
  address: Address
  balanceSlot?: string
  allowanceSlot?: string
}

export interface TraceResult {
  simulationType: 'balanceOf' | 'allowance'
  tokenAddress: Address
  from: Address
  to: Address
  callData: Hex
  prestateTrace: PrestateTrace
  storageSlots: { slot: string; value: string }[]
}
