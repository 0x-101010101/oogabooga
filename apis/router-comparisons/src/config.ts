import { Database } from 'bun:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { K_HYPE, USDT0, WHYPE } from '@oogabooga/graph'
import { parseEther, parseUnits } from 'viem'

export const ChainId = {
  HYPER_EVM: 999,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const isSupportedChainId = (chainId: number): chainId is ChainId => {
  return Object.values(ChainId).includes(chainId as ChainId)
}

export const {
  NODE_ENV,
  DB_FILE_PATH,
  EXTRACTOR_URL,
  CHAIN_ID,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  COMPARISONS_URL,
  INTERVAL_SECONDS,
} = getEnvVarsWithBase({
  EXTRACTOR_URL: z.string().url(),
  COMPARISONS_URL: z.string().url().default('http://localhost:99'),
  DB_FILE_PATH: z.string(),
  INTERVAL_SECONDS: z.coerce.number(),
  CHAIN_ID: z.coerce.number().refine(isSupportedChainId),
  PORT: zPort(99),
})

fs.mkdirSync(path.dirname(DB_FILE_PATH), { recursive: true })
export const db = new Database(DB_FILE_PATH, { create: true })
export const INTERVAL_MS = INTERVAL_SECONDS * 1000

export const TRADES = [
  {
    tokenIn: K_HYPE[CHAIN_ID],
    tokenOut: USDT0[CHAIN_ID],
    amount: parseEther('1'),
  },
  {
    tokenIn: USDT0[CHAIN_ID],
    tokenOut: K_HYPE[CHAIN_ID],
    amount: parseUnits('1', 6),
  },
  {
    tokenIn: WHYPE[CHAIN_ID],
    tokenOut: K_HYPE[CHAIN_ID],
    amount: parseEther('1'),
  },
  {
    tokenIn: K_HYPE[CHAIN_ID],
    tokenOut: WHYPE[CHAIN_ID],
    amount: parseEther('1'),
  },
  {
    tokenIn: USDT0[CHAIN_ID],
    tokenOut: WHYPE[CHAIN_ID],
    amount: parseUnits('1', 6),
  },
  {
    tokenIn: WHYPE[CHAIN_ID],
    tokenOut: USDT0[CHAIN_ID],
    amount: parseEther('1'),
  },
]

export const TO = '0x24acD39c91ef16FA810D20883D80078FEc969E4B'
