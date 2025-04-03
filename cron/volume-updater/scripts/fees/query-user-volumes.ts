import { safeErrorStr, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema } from '@oogabooga/database'
import { inArray, sql } from 'drizzle-orm'
import type { Address } from 'viem'
import { coreDb } from '../../config'

async function processAddresses() {
  const inputFilePath = './scripts/fees/chain-data/whitelisted-addresses.json'
  const outputFilePath =
    './scripts/fees/chain-data/whitelisted-addresses-with-volume.json'

  const file = Bun.file(inputFilePath)
  const addresses: string[] = await file.json()

  const seen = new Set<string>()
  const uniqueAddresses: string[] = []

  for (const addr of addresses) {
    const lower = addr.toLowerCase()
    if (!seen.has(lower)) {
      seen.add(lower)
      uniqueAddresses.push(addr)
    }
  }

  const batchSize = 1000
  const batches = chunkArray(uniqueAddresses, batchSize)
  const results: {
    address: string
    totalVolume: number
    tradeCount: number
  }[] = []

  logger.info(
    `Processing ${uniqueAddresses.length} unique addresses in ${batches.length} batches`,
  )

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]
    const [error, result] = await safeTry(
      coreDb
        .select({
          address: coreSchema.feesData.txFrom,
          tradeCount: sql`COUNT(*)`.mapWith(Number),
          totalVolume: sql`SUM(${coreSchema.feesData.amountOut})`.mapWith(
            Number,
          ),
        })
        .from(coreSchema.feesData)
        .where(
          inArray(
            coreSchema.feesData.txFrom,
            batch.map((a) => a.toLowerCase() as Address),
          ),
        )
        .groupBy(coreSchema.feesData.txFrom),
    )

    if (error) return safeErrorStr(`Failed to read db ${error}`)

    const volumeMap = new Map(
      result.map((r) => [
        r.address,
        { totalVolume: r.totalVolume, tradeCount: r.tradeCount },
      ]),
    )
    const batchResults = batch.map((address) => {
      const v = volumeMap.get(address.toLowerCase() as Address)?.totalVolume
      const tc = volumeMap.get(address.toLowerCase() as Address)?.tradeCount
      return {
        address,
        totalVolume: v ?? 0,
        tradeCount: tc ?? 0,
      }
    })

    results.push(...batchResults)
    logger.info(`Processed batch ${i + 1} of ${batches.length}`)
  }

  await Bun.write(outputFilePath, JSON.stringify(results, null, 2))
  logger.info(`Results successfully written to ${outputFilePath}`)
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }
  return chunks
}

processAddresses().catch((err) => {
  logger.error('Script failed:', err)
  process.exit(-1)
})
