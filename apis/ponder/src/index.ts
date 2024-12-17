import { ponder } from '@/generated'
import { obRouterSwap, oogaBuck, swapFeeQuotes } from '@oogabooga/ponder/schema'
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

ponder.on('Router:Route', async ({ event, context }) => {
  await context.db.insert(obRouterSwap).values({
    id: event.log.id,
    sender: event.args.from,
    to: event.args.to,
    inputToken: event.args.tokenIn,
    outputToken: event.args.tokenOut,
    inputAmount: event.args.amountIn,
    amountOut: event.args.amountOut,
    slippage: undefined,
    referralCode: undefined,
    chainId: context.network.chainId,
    contract: event.log.address,
    blockNumber: Number(event.log.blockNumber),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.log.transactionHash,
  })
})

ponder.on('OBRouterV0:Swap', async ({ event, context }) => {
  await context.db.insert(obRouterSwap).values({
    id: event.log.id,
    sender: event.args.sender,
    to: undefined,
    inputToken: event.args.inputToken,
    outputToken: event.args.outputToken,
    inputAmount: event.args.inputAmount,
    amountOut: event.args.amountOut,
    slippage: event.args.slippage,
    referralCode: event.args.referralCode,
    chainId: context.network.chainId,
    contract: event.log.address,
    blockNumber: Number(event.log.blockNumber),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.log.transactionHash,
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
    blockNumber: Number(event.log.blockNumber),
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.log.transactionHash,
  })
})
