import { chunkArray, safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema } from '@oogabooga/database'
import { WNATIVE } from '@oogabooga/graph'
import {} from '@oogabooga/ponder/ponder-schema'
import BigNumber from 'bignumber.js'
import { type Address, erc20Abi, zeroAddress } from 'viem'
import { CHAIN_ID, coreDb, publicClient } from '../../config'
import { type TokenPrice, getTokenPrices } from '../../graph'
import type { UserFeesEvent } from '../../types'

// make this directory with the requred data files
const path = `./scripts/fees/chain-data/unique-events.csv`
const file = Bun.file(path)
const text = await file.text()

interface TCodexInput {
  address: string
  networkId: number
  timestamp: number
  sender: Address
  txFrom: Address
  amountOut: bigint
  totalFee: bigint
  executorFee: bigint
  positiveSlippage: bigint
  txnHash: Address
}

const readUniqueEventsCsv = (): UserFeesEvent[] => {
  return text
    .split('\n')
    .slice(1, -1)
    .map((l) => {
      const [
        sender,
        inputAmount,
        inputToken,
        amountOut,
        outputToken,
        slippage,
        referralCode,
        fee,
        executorFee,
        positiveSlippage,
        to,
        swapIndex,
        feeIndex,
        blockNumber,
        blockTime,
        txFrom,
        txHash,
      ] = l.split(',')

      return {
        sender: sender as Address,
        inputToken: inputToken as Address,
        outputToken: outputToken as Address,
        inputAmount: BigInt(inputAmount),
        amountOut: BigInt(amountOut),
        slippage: BigInt(slippage),
        referralCode: Number(referralCode),
        txHash: txHash as Address,
        to: to as Address,
        fee: BigInt(fee),
        executorFee: BigInt(executorFee),
        positiveSlippage: BigInt(positiveSlippage),
        txFrom: txFrom as Address,
        blockTime: new Date(blockTime).getTime() / 1000,
        blockNumber,
        swapIndex,
        feeIndex,
      }
    })
}

export async function getAssetPrices(tokens: TCodexInput[], isNative: boolean) {
  const [allPricesError, allPrices] = await getTokenPrices(
    tokens.map((token) => ({
      address: isNative ? WNATIVE[CHAIN_ID].address : token.address,
      networkId: token.networkId,
      timestamp: token.timestamp,
    })),
  )
  if (allPricesError) return safeErrorStr(allPricesError)

  const allEntries = allPrices.map((price, i) => ({
    price: price,
    token: tokens[i],
  }))

  const validEntries = allEntries.filter(
    (entry): entry is { price: TokenPrice; token: TCodexInput } =>
      entry.price !== null,
  )

  if (validEntries.length < tokens.length) {
    const missingCount = tokens.length - validEntries.length
    logger.warning(`Prices not found for ${missingCount} tokens`)
  }

  const addresses = validEntries.map(({ price }) => price.address as Address)
  const decimalsResults = await publicClient.multicall({
    contracts: addresses.map((address) => ({
      allowFailure: false,
      batchSize: 0,
      address,
      abi: erc20Abi,
      functionName: 'decimals',
      args: [],
    })),
  })

  if (decimalsResults.find((r) => r.status !== 'success')) {
    return safeErrorStr('Decimals call failed')
  }

  return safeResult(
    validEntries.map(({ price, token }, i) => {
      const priceBN = new BigNumber(price.priceUsd)
      const volumeBN = new BigNumber(Number(token.amountOut))
      const decimals = Number(decimalsResults[i].result) ?? 18

      const fee = new BigNumber(token.totalFee.toString())
      const executorFee = new BigNumber(token.executorFee.toString())
      const positiveSlippage = new BigNumber(token.positiveSlippage.toString())

      const totalFeeInUsd = priceBN.multipliedBy(fee).dividedBy(10 ** decimals)
      const volume = priceBN.multipliedBy(volumeBN).dividedBy(10 ** decimals)

      const executorFeeInUsd = priceBN
        .multipliedBy(executorFee)
        .dividedBy(10 ** decimals)
      const positiveSlippageInUsd = priceBN
        .multipliedBy(positiveSlippage)
        .dividedBy(10 ** decimals)

      return {
        feeInAsset: fee.toNumber(),
        totalFee: totalFeeInUsd.toNumber(),
        executorFee: executorFee.toNumber(),
        executorFeeInUsd: executorFeeInUsd.toNumber(),
        positiveSlippage: positiveSlippage.toNumber(),
        positiveSlippageInUsd: positiveSlippageInUsd.toNumber(),
        amountOut: BigInt(Math.floor(volume.toNumber())),
        txnHash: token.txnHash,
        address: isNative ? zeroAddress : (price.address as Address),
        networkId: CHAIN_ID,
        priceUsd: price.priceUsd,
        sender: token.sender,
        txFrom: token.txFrom,
        timestamp: token.timestamp,
      }
    }),
  )
}

export const main = async () => {
  // STEP 1 get all transactions for current hour
  const allFeeEvents = readUniqueEventsCsv()
  const chunks = chunkArray(allFeeEvents, 2000)

  let chunksLen = chunks[0].length
  const totalEvents = allFeeEvents.length

  for (const chunk of chunks) {
    // STEP 2 construct query from codex to get fee prices
    const tokenEntries: TCodexInput[] = chunk
      .filter((res) => res.outputToken !== zeroAddress)
      .map((res) => ({
        networkId: CHAIN_ID,
        address: res.outputToken,
        timestamp: res.blockTime,
        sender: res.sender,
        amountOut: res.amountOut,
        txFrom: res.txFrom as Address,
        txnHash: res.txHash as Address,
        executorFee: res.executorFee,
        positiveSlippage: res.positiveSlippage,
        totalFee: res.fee,
      }))

    const nativeEntries: TCodexInput[] = chunk
      .filter((res) => res.outputToken === zeroAddress)
      .map((res) => ({
        networkId: CHAIN_ID,
        address: res.outputToken,
        timestamp: res.blockTime,
        sender: res.sender,
        amountOut: res.amountOut,
        txFrom: res.txFrom as Address,
        txnHash: res.txHash as Address,
        executorFee: res.executorFee,
        positiveSlippage: res.positiveSlippage,
        totalFee: res.fee,
      }))

    // STEP 3  get prices for all unique fee entries and return all fee info
    const [nativeErr, nativeFees] = await getAssetPrices(nativeEntries, true)
    const [tokenErr, tokenFees] = await getAssetPrices(tokenEntries, false)

    if (tokenErr || nativeErr) {
      logger.warning(
        `[Volume Cron Error]: failed to get asset prices ${nativeErr ?? tokenErr}`,
      )
      return
    }

    // STEP 4: Map feeResults to the schema for insertion
    const entriesToInsert = [...nativeFees, ...tokenFees].map((entry) => ({
      outputToken: entry.address,
      txnHash: entry.txnHash,
      amountOut: entry.amountOut,
      timetsamp: new Date(entry.timestamp * 1000),
      totalFee: String(entry.totalFee),
      feeInAsset: String(entry.feeInAsset),
      executorFee: String(entry.executorFee),
      executorFeeInUsd: String(entry.executorFeeInUsd),
      positiveSlippage: String(entry.positiveSlippage),
      positiveSlippageInUsd: String(entry.positiveSlippageInUsd),
      sender: entry.sender,
      txFrom: entry.txFrom,
      price: String(entry.priceUsd),
    }))

    if (entriesToInsert.length === 0) {
      logger.info(`No Fee entries to process`)
      return
    }

    // STEP 5: Insert the fee entries into the database, skipping duplicates
    const [insertError, insertResult] = await safeTry(
      coreDb
        .insert(coreSchema.feesData)
        .values(entriesToInsert)
        .onConflictDoNothing()
        .execute(),
    )
    if (insertError) {
      logger.error(
        `[Volume Cron Error]: failed to add to db ${insertError.message}`,
      )
      return
    }

    // STEP 6: Log the results
    const insertedCount = insertResult.count || 0
    logger.info(
      `Added ${insertedCount} new Fee entries (out of ${entriesToInsert.length} attempted)`,
    )
    if (insertedCount < entriesToInsert.length) {
      logger.warning(
        `Skipped ${entriesToInsert.length - insertedCount} duplicate entries`,
      )
    }
    logger.info(`Processed ${chunksLen} / ${totalEvents} events`)
    chunksLen += 2000
  }
}

if (import.meta.main) {
  main()
    .then(() => {
      logger.info('Volume updater finished for the entire period.')
      process.exit(0)
    })
    .catch((err) => {
      logger.error('Error encountered during volume updater for period', err)
      process.exit(1)
    })
}
