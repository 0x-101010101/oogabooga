import { safeError, safeResult, toLowerCaseAddress } from '@oogabooga/core'
import { comparisonsClient, tokensClient } from '../config'
import type { RoundSummary, RouteEntry, Summary, TradeCompare } from '../types'

export const getRoteComparisons = async () => {
  const { data: comparisons, error } =
    await comparisonsClient['router-comparison'].get()

  if (error) return safeError(new Error('failed to get comparisons'))
  return safeResult(comparisons)
}

export const getTokenList = async () => {
  const { error, data: tokens } = await tokensClient['token-list'].tokens.get({
    query: { chainId: 999 },
  })

  if (error) return safeError(new Error(error.value.message))
  return safeResult(tokens)
}

async function main() {
  const comparisons: TradeCompare[] = []
  const perTimestampWins = new Map<number, RoundSummary>()
  const perPair = new Map<string, Summary>()
  const routeByTimetsmp = new Map<number, RouteEntry[]>()

  const [errc, routes] = await getRoteComparisons()
  const [errt, tokens] = await getTokenList()

  if (errc) return safeError(errc)
  if (errt) return safeError(errt)

  const tokenByAddr = new Map(
    tokens.map((t) => [toLowerCaseAddress(t.address), t]),
  )

  for (const r of routes) {
    const timetsmpForRoute = routeByTimetsmp.get(r.timestamp)
    if (timetsmpForRoute) timetsmpForRoute.push(r)
    else routeByTimetsmp.set(r.timestamp, [r])
  }

  for (const [ts, arr] of routeByTimetsmp) {
    const grouped = new Map<
      string,
      { stable?: RouteEntry; stableEnhanced?: RouteEntry; optimal?: RouteEntry }
    >()
    for (const e of arr) {
      const k = `${e.swapTokenInfo.inputToken}->${e.swapTokenInfo.outputToken}@${e.swapTokenInfo.inputAmount}`
      const g = grouped.get(k) ?? {}
      if (e.pricingMode === 'optimal') g.optimal = e
      else if (e.pricingMode === 'stable') g.stable = e
      else g.stableEnhanced = e
      grouped.set(k, g)
    }

    let stableWins = 0
    let stableEnhancedWins = 0
    // const optimalWins = 0
    let ties = 0
    let comps = 0

    for (const g of grouped.values()) {
      if (!g.stable || !g.stableEnhanced) continue
      if (
        g.stable.status !== 'Success' ||
        g.stableEnhanced.status !== 'Success'
      )
        continue

      const tc: TradeCompare = {
        timestamp: ts,
        inputToken: toLowerCaseAddress(g.stable.swapTokenInfo.inputToken),
        outputToken: toLowerCaseAddress(g.stable.swapTokenInfo.outputToken),
        inputAmount: BigInt(g.stable.swapTokenInfo.inputAmount),
        stableQuote: BigInt(g.stable.swapTokenInfo.outputQuote),
        stableEnhancedQuote: BigInt(g.stableEnhanced.swapTokenInfo.outputQuote),
      }
      comparisons.push(tc)

      comps++
      if (tc.stableQuote > tc.stableEnhancedQuote) stableWins++
      else if (tc.stableEnhancedQuote > tc.stableQuote) stableEnhancedWins++
      else if (tc.stableEnhancedQuote === tc.stableQuote) ties++
    }

    perTimestampWins.set(ts, { stableWins, stableEnhancedWins, ties, comps })
  }

  for (const c of comparisons) {
    const k = `${tokenByAddr.get(c.inputToken)?.symbol ?? c.outputToken}->${tokenByAddr.get(c.outputToken)?.symbol ?? c.outputToken}`
    const agg = perPair.get(k) ?? {
      count: 0,
      stableWins: 0,
      stableEnhancedWins: 0,
      ties: 0,
      sumStable: 0n,
      sumStableEnhanced: 0n,
    }
    agg.count++
    agg.sumStable += c.stableQuote
    agg.sumStableEnhanced += c.stableEnhancedQuote

    if (c.stableQuote > c.stableEnhancedQuote) agg.stableWins++
    else if (c.stableEnhancedQuote > c.stableQuote) agg.stableEnhancedWins++
    else if (c.stableQuote === c.stableEnhancedQuote) agg.ties++
    perPair.set(k, agg)
  }

  const timestamps = [...routeByTimetsmp.keys()].sort((a, b) => a - b)

  for (const [k, a] of perPair) {
    const better =
      a.stableEnhancedWins > a.stableWins ? 'StableEnhanced' : 'Stable'
    console.log(
      [
        `Pair ${k}`,
        `wins(stable:${a.stableWins} stableEnhanced:${a.stableEnhancedWins} ties:${a.ties})`,
        `avgBetter=${better}`,
      ].join(' | '),
    )
  }

  console.log(
    `\nSummary: ${timestamps.length} unique timestamps, ${comparisons.length} matched trade comparisons.\n`,
  )
}

if (import.meta.main) {
  main()
    .then((r) => {
      console.log(r)
      process.exit(0)
    })
    .catch((e) => {
      console.log(e)
      process.exit(1)
    })
}
