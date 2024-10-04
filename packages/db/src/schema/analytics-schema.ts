import {
  bigint,
  doublePrecision,
  integer,
  numeric,
  pgTable,
  text,
} from 'drizzle-orm/pg-core'
import { address, goldskyNumericInt } from './main-schema'

export const routerLogs = pgTable('router_logs', {
  id: text('id').notNull(),
  hash: text('hash'),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  nonce: bigint('nonce', { mode: 'number' }),
  blockHash: text('block_hash'),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  blockNumber: bigint('block_number', { mode: 'number' }),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  transactionIndex: bigint('transaction_index', { mode: 'number' }),
  fromAddress: text('from_address'),
  toAddress: text('to_address'),
  value: numeric('value'),
  gas: numeric('gas'),
  gasPrice: numeric('gas_price'),
  input: text('input'),
  maxFeePerGas: numeric('max_fee_per_gas'),
  maxPriorityFeePerGas: numeric('max_priority_fee_per_gas'),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  transactionType: bigint('transaction_type', { mode: 'number' }),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  blockTimestamp: bigint('block_timestamp', { mode: 'number' }),
  receiptCumulativeGasUsed: numeric('receipt_cumulative_gas_used'),
  receiptGasUsed: numeric('receipt_gas_used'),
  receiptContractAddress: text('receipt_contract_address'),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  receiptStatus: bigint('receipt_status', { mode: 'number' }),
  receiptEffectiveGasPrice: numeric('receipt_effective_gas_price'),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  receiptRoot: bigint('receipt_root', { mode: 'number' }),
  receiptRootHash: text('receipt_root_hash'),
  receiptL1Fee: numeric('receipt_l1_fee'),
  receiptL1GasUsed: numeric('receipt_l1_gas_used'),
  receiptL1GasPrice: numeric('receipt_l1_gas_price'),
  receiptL1FeeScalar: doublePrecision('receipt_l1_fee_scalar'),
})

export const obRouterStats = pgTable('ob_router_stats', {
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  vid: bigint('vid', { mode: 'number' }).notNull(),
  block: integer('block').notNull(),
  id: text('id').notNull(),
  blockNumber: numeric('block_number').notNull(),
  timestamp: numeric('timestamp').notNull(),
  transactionHash: text('transaction_hash').notNull(),
  contractId: text('contract_id').notNull(),
  sender: text('sender'),
  inputAmount: goldskyNumericInt('input_amount'),
  inputToken: address('input_token'),
  amountOut: goldskyNumericInt('amount_out'),
  outputToken: address('output_token'),
  slippage: numeric('slippage'),
  referralCode: goldskyNumericInt('referral_code'),
  to: text('to'),
  gsChain: text('_gs_chain').notNull(),
  gsGid: text('_gs_gid').notNull(),
})

export const routerStats = pgTable('router_stats', {
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  vid: bigint('vid', { mode: 'number' }).notNull(),
  block: integer('block').notNull(),
  id: text('id').notNull(),
  blockNumber: numeric('block_number').notNull(),
  timestamp: numeric('timestamp').notNull(),
  transactionHash: text('transaction_hash').notNull(),
  contractId: text('contract_id').notNull(),
  from: text('from'),
  to: text('to'),
  tokenIn: address('token_in'),
  tokenOut: address('token_out'),
  amountIn: goldskyNumericInt('amount_in'),
  amountOutMin: goldskyNumericInt('amount_out_min'),
  amountOut: goldskyNumericInt('amount_out'),
  gsChain: text('_gs_chain').notNull(),
  gsGid: text('_gs_gid').notNull(),
})
