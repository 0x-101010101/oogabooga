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
    const grouped = new Map<string, { new?: RouteEntry; old?: RouteEntry }>()
    for (const e of arr) {
      const k = `${e.swapTokenInfo.inputToken}->${e.swapTokenInfo.outputToken}@${e.swapTokenInfo.inputAmount}`
      const g = grouped.get(k) ?? {}
      if (e.pricingMode === 'optimal') g.new = e
      else g.old = e
      grouped.set(k, g)
    }

    let newWins = 0
    let oldWins = 0
    let ties = 0
    let comps = 0

    for (const g of grouped.values()) {
      if (!g.new || !g.old) continue
      if (g.new.status !== 'Success' || g.old.status !== 'Success') continue

      const tc: TradeCompare = {
        timestamp: ts,
        inputToken: toLowerCaseAddress(g.new.swapTokenInfo.inputToken),
        outputToken: toLowerCaseAddress(g.new.swapTokenInfo.outputToken),
        inputAmount: BigInt(g.new.swapTokenInfo.inputAmount),
        newQuote: BigInt(g.new.swapTokenInfo.outputQuote),
        oldQuote: BigInt(g.old.swapTokenInfo.outputQuote),
      }
      comparisons.push(tc)

      comps++
      if (tc.newQuote > tc.oldQuote) newWins++
      else if (tc.oldQuote > tc.newQuote) oldWins++
      else ties++
    }

    perTimestampWins.set(ts, { newWins, oldWins, ties, comps })
  }

  for (const c of comparisons) {
    const k = `${tokenByAddr.get(c.inputToken)?.symbol ?? c.outputToken}->${tokenByAddr.get(c.outputToken)?.symbol ?? c.outputToken}`
    const agg = perPair.get(k) ?? {
      count: 0,
      newWins: 0,
      oldWins: 0,
      ties: 0,
      sumNew: 0n,
      sumOld: 0n,
    }
    agg.count++
    agg.sumNew += c.newQuote
    agg.sumOld += c.oldQuote
    if (c.newQuote > c.oldQuote) agg.newWins++
    else if (c.oldQuote > c.newQuote) agg.oldWins++
    else agg.ties++
    perPair.set(k, agg)
  }

  const timestamps = [...routeByTimetsmp.keys()].sort((a, b) => a - b)

  for (const [k, a] of perPair) {
    const avgNew = a.count ? a.sumNew / BigInt(a.count) : 0n
    const avgOld = a.count ? a.sumOld / BigInt(a.count) : 0n
    const better =
      avgNew > avgOld ? 'newPricing' : avgOld > avgNew ? 'oldPricing' : 'equal'
    console.log(
      [
        `Pair ${k}`,
        `wins(new:${a.newWins} old:${a.oldWins} ties:${a.ties})`,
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
