import { ponder } from 'ponder:registry'
import { obRouterSwap, swapFeeQuotes } from 'ponder:schema'

ponder.on('OBExecutor:Fee', async ({ event, context }) => {
  await context.db.insert(swapFeeQuotes).values({
    id: event.log.id,
    fee: event.args.fee,
    quote: event.args.quote,
    bexQuote: event.args.bexQuote,
    kodiakQuote: event.args.kodiakQuote,
    blockNumber: Number(event.block.number),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('OBRouterV1:Swap', async ({ event, context }) => {
  await context.db.insert(obRouterSwap).values({
    id: event.log.id,
    sender: event.args.sender,
    to: event.args.to,
    inputToken: event.args.inputToken,
    outputToken: event.args.outputToken,
    inputAmount: event.args.inputAmount,
    amountOut: event.args.amountOut,
    slippage: event.args.slippage,
    referralCode: event.args.referralCode,
    chainId: context.network.chainId,
    contract: event.log.address,
    blockNumber: Number(event.block.number),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})
