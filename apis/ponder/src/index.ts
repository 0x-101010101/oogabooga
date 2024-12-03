import { ponder } from '@/generated'
import { oogaBuck, swapFeeQuotes } from '@oogabooga/ponder/schema'
import { zeroAddress } from 'viem'

ponder.on('OogaBucks:Transfer', async ({ event, context }) => {
  if (event.args.from === zeroAddress) {
    await context.db.insert(oogaBuck).values({
      action: 'mint',
      address: event.args.to,
      amount: event.args.amount,
      id: event.log.id,
      blockNumber: Number(event.log.blockNumber),
      timestamp: new Date(Number(event.block.timestamp) * 1000),
      txnHash: event.log.transactionHash,
    })
  } else if (event.args.to === zeroAddress) {
    await context.db.insert(oogaBuck).values({
      action: 'burn',
      address: event.args.from,
      amount: event.args.amount,
      id: event.log.id,
      blockNumber: Number(event.log.blockNumber),
      timestamp: new Date(Number(event.block.timestamp) * 1000),
      txnHash: event.log.transactionHash,
    })
  } else {
    // Usually impossible to happen
    throw new Error('Invalid OogaBucks:Transfer event')
  }
})

ponder.on('OBExecutor:Fee', async ({ event, context }) => {
  await context.db.insert(swapFeeQuotes).values({
    id: event.log.id,
    fee: event.args.fee,
    quote: event.args.quote,
    bexQuote: event.args.bexQuote,
    kodiakQuote: event.args.kodiakQuote,
    blockNumber: Number(event.log.blockNumber),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.log.transactionHash,
  })
})
