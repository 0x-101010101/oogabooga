import type { PricingMode } from '@oogabooga/graph/tines'
import type { Address } from 'viem'
import { db, EXTRACTOR_URL } from '../config'
import type { RouteStatus, RouteSuccessWithExecution } from '../types'

export function insertRoute(route: RouteSuccessWithExecution): number {
  const stmt = db.query(`
      INSERT INTO route_success
        (status, pricing_mode, timestamp, input_token, input_amount, output_token, output_quote)
      VALUES
        ($status, $pricing_mode, $timestamp, $input_token, $input_amount, $output_token, $output_quote)
      RETURNING id
    `)

  const row = stmt.get({
    $status: route.status,
    $pricing_mode: route.pricingMode,
    $timestamp: route.timestamp,
    $input_token: route.swapTokenInfo.inputToken,
    $input_amount: route.swapTokenInfo.inputAmount,
    $output_token: route.swapTokenInfo.outputToken,
    $output_quote: route.swapTokenInfo.outputQuote,
  }) as { id: number }

  return row.id
}

export function getAllRoutes(): RouteSuccessWithExecution[] {
  const rows = db
    .query(`
        SELECT
          status,
          pricing_mode,
          timestamp,
          input_token,
          input_amount,
          output_token,
          output_quote
        FROM route_success
        ORDER BY id DESC
      `)
    .all() as Array<{
    status: RouteStatus
    pricing_mode: PricingMode
    timestamp: number
    input_token: string
    input_amount: string
    output_token: string
    output_quote: string
  }>

  return rows.map((r) => ({
    status: r.status,
    pricingMode: r.pricing_mode,
    timestamp: r.timestamp,
    swapTokenInfo: {
      inputToken: r.input_token as Address,
      inputAmount: r.input_amount,
      outputToken: r.output_token as Address,
      outputQuote: r.output_quote,
    },
  }))
}

export async function getExtractorSnapshot() {
  const url = `${EXTRACTOR_URL}/pool-codes-bin`
  const resp = await fetch(url)
  return {
    data: new Uint8Array(await resp.arrayBuffer()),
    timestamp: Date.now(),
  }
}
