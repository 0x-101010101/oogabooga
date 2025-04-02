import { logger } from '@oogabooga/core/logger'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { OBExecutorAbi } from '@oogabooga/ponder/abis'
import { type Hex, decodeEventLog } from 'viem'
import type { UserFeesEvent } from '../../types'

logger.init('parse-logger', 'N/A', '', '')

// make this directory with the requred data files
const path = `./scripts/fees/chain-data/user-swap-fee-events.csv`
const uniqueCsvPath = './scripts/fees/chain-data/unique-events.csv'

const file = Bun.file(path)
const text = await file.text()

let total = 0
const finalEvents: UserFeesEvent[] = []

const BLACK_LIST = ['0x3887251eb209590a7515417efe8af637f8135326']

function generateCsvContent(events: UserFeesEvent[]): string {
  const headers =
    'sender,inputAmount,inputToken,amountOut,outputToken,slippage,referralCode,fee,executorFee,positiveSlippage,to,swapIndex,feeIndex,blockNumber,blockTime,txFrom,txHash'
  const rows = events.map((event) =>
    [
      event.sender,
      event.inputAmount.toString(),
      event.inputToken,
      event.amountOut.toString(),
      event.outputToken,
      event.slippage.toString(),
      event.referralCode.toString(),
      event.fee,
      event.executorFee,
      event.positiveSlippage,
      event.to,
      event.swapIndex,
      event.feeIndex,
      event.blockNumber,
      event.blockTime,
      event.txFrom,
      event.txHash,
    ].join(','),
  )
  return [headers, ...rows].join('\n')
}

async function main() {
  for (const line of text.split('\n').slice(1, -1)) {
    const [
      blockTime,
      blockNumber,
      swapTxData,
      feeTxData,
      txHash,
      swapIndex,
      feeIndex,
      txFrom,
      topic1,
      topic2,
      topic3,
    ] = line.split(',')

    const feeEvent = decodeEventLog({
      abi: OBExecutorAbi,
      eventName: 'Fee',
      data: feeTxData as Hex,
      topics: [
        '0x48b09ff26de49c6dfb086a28888f39d8954ae734fa818411eff3051bc315783a',
      ],
    })

    const swapEvent = decodeEventLog({
      abi: OBRouterAbi,
      eventName: 'Swap',
      data: swapTxData as Hex,
      topics: [
        '0xbe8d53b75ac1d2225422895f1bbce48684ecdb57a7c77e0a89982bee7674f7c5',
        topic1 as Hex,
        topic2 as Hex,
        topic3 as Hex,
      ],
    })

    let fee = 0n
    let executorFee = 0n
    let positiveSlippage = 0n

    if (feeEvent.args?.fee && feeEvent.args.fee > 0) {
      fee += feeEvent.args.fee
      executorFee = feeEvent.args.fee
    }
    if (swapEvent.args.slippage < 0) {
      fee -= swapEvent.args.slippage
      positiveSlippage = -swapEvent.args.slippage
    }

    if (
      fee > 0n &&
      !BLACK_LIST.includes(swapEvent.args.outputToken.toLowerCase())
    ) {
      finalEvents.push({
        ...swapEvent.args,
        ...feeEvent.args,
        fee,
        executorFee,
        positiveSlippage,
        swapIndex,
        feeIndex,
        blockNumber,
        blockTime: blockTime as any,
        txFrom,
        txHash: `${txHash}-${feeIndex}-${swapIndex}`,
      })
    }
    logger.info(`${total}`)
    total++
  }

  const uniqueCsvContent = generateCsvContent(finalEvents)
  await Bun.write(uniqueCsvPath, uniqueCsvContent)

  logger.info(`Number of events: ${finalEvents.length}`)

  return {
    total,
    finalEventsCount: finalEvents.length,
  }
}

if (import.meta.main) {
  main()
    .then(async ({ total, finalEventsCount }) => {
      logger.info('Volume updater finished for the entire period.')
      logger.info(
        `Processed ${total} lines, found ${finalEventsCount} valid events.`,
      )
      process.exit(0)
    })
    .catch((err) => {
      logger.error('Error encountered during volume updater for period', err)
      process.exit(1)
    })
}
