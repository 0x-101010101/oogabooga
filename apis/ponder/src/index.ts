import { ponder } from 'ponder:registry'
import { oogaBuck } from 'ponder:schema'
import { zeroAddress } from 'viem'

// ponder.on('OBTradingLedger:PlayerSwap', async ({ event, context }) => {
//   await context.db.insert(obTradingLedgerSwap).values({
//     id: event.id,
//     player: event.args.player,
//     inputToken: event.args.inputToken,
//     inputAmount: event.args.inputAmount,
//     inputTokenBalance: event.args.inputTokenBalance,
//     outputToken: event.args.outputToken,
//     outputAmount: event.args.outputAmount,
//     outputTokenBalance: event.args.outputTokenBalance,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//     contract: event.log.address,
//   })
//   await context.db
//     .insert(obTradingLedgerBalance)
//     .values({
//       player: event.args.player,
//       token: event.args.inputToken,
//       balance: event.args.inputTokenBalance,
//       blockNumberUpdated: Number(event.block.number),
//       timestampUpdated: new Date(Number(event.block.timestamp) * 1000),
//       txnHashUpdated: event.transaction.hash,
//       contract: event.log.address,
//     })
//     .onConflictDoUpdate({
//       balance: event.args.inputTokenBalance,
//       blockNumberUpdated: Number(event.block.number),
//       timestampUpdated: new Date(Number(event.block.timestamp) * 1000),
//       txnHashUpdated: event.transaction.hash,
//     })
//   await context.db
//     .insert(obTradingLedgerBalance)
//     .values({
//       player: event.args.player,
//       token: event.args.outputToken,
//       balance: event.args.outputTokenBalance,
//       blockNumberUpdated: Number(event.block.number),
//       timestampUpdated: new Date(Number(event.block.timestamp) * 1000),
//       txnHashUpdated: event.transaction.hash,
//       contract: event.log.address,
//     })
//     .onConflictDoUpdate({
//       balance: event.args.outputTokenBalance,
//       blockNumberUpdated: Number(event.block.number),
//       timestampUpdated: new Date(Number(event.block.timestamp) * 1000),
//       txnHashUpdated: event.transaction.hash,
//     })
// })

// ponder.on('OBTradingLedger:PlayerRegistered', async ({ event, context }) => {
//   await context.db.insert(obTradingLedgerRegistration).values({
//     id: event.id,
//     player: event.args.player,
//     twitterUsername: event.args.twitterUsername,
//     startingAmount: event.args.startingAmount,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//     contract: event.log.address,
//   })

//   await context.db
//     .insert(obTradingLedgerBalance)
//     .values({
//       player: event.args.player,
//       // Default to zero address balance
//       token: zeroAddress,
//       balance: event.args.startingAmount,
//       blockNumberUpdated: Number(event.block.number),
//       timestampUpdated: new Date(Number(event.block.timestamp) * 1000),
//       txnHashUpdated: event.transaction.hash,
//       contract: event.log.address,
//     })
//     .onConflictDoNothing()
// })

ponder.on('OogaBucks:Transfer', async ({ event, context }) => {
  if (event.args.from === zeroAddress) {
    await context.db.insert(oogaBuck).values({
      action: 'mint',
      address: event.args.to,
      amount: event.args.amount,
      id: event.id,
      blockNumber: Number(event.block.number),
      timestamp: new Date(Number(event.block.timestamp) * 1000),
      txnHash: event.transaction.hash,
    })
  } else if (event.args.to === zeroAddress) {
    await context.db.insert(oogaBuck).values({
      action: 'burn',
      address: event.args.from,
      amount: event.args.amount,
      id: event.id,
      blockNumber: Number(event.block.number),
      timestamp: new Date(Number(event.block.timestamp) * 1000),
      txnHash: event.transaction.hash,
    })
  } else {
    // Usually impossible to happen
    throw new Error('Invalid OogaBucks:Transfer event')
  }
})

// ponder.on('OBExecutor:Fee', async ({ event, context }) => {
//   await context.db.insert(swapFeeQuotes).values({
//     id: event.id,
//     fee: event.args.fee,
//     quote: event.args.quote,
//     bexQuote: event.args.bexQuote,
//     kodiakQuote: event.args.kodiakQuote,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//   })
// })

// ponder.on('Router:Route', async ({ event, context }) => {
//   await context.db.insert(obRouterSwap).values({
//     id: event.id,
//     sender: event.args.from,
//     to: event.args.to,
//     inputToken: event.args.tokenIn,
//     outputToken: event.args.tokenOut,
//     inputAmount: event.args.amountIn,
//     amountOut: event.args.amountOut,
//     slippage: undefined,
//     referralCode: undefined,
//     chainId: context.network.chainId,
//     contract: event.log.address,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//   })
// })

// ponder.on('OBRouterV0:Swap', async ({ event, context }) => {
//   await context.db.insert(obRouterSwap).values({
//     id: event.id,
//     sender: event.args.sender,
//     to: undefined,
//     inputToken: event.args.inputToken,
//     outputToken: event.args.outputToken,
//     inputAmount: event.args.inputAmount,
//     amountOut: event.args.amountOut,
//     slippage: event.args.slippage,
//     referralCode: event.args.referralCode,
//     chainId: context.network.chainId,
//     contract: event.log.address,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//   })
// })

// ponder.on('OBRouterV1:Swap', async ({ event, context }) => {
//   await context.db.insert(obRouterSwap).values({
//     id: event.id,
//     sender: event.args.sender,
//     to: event.args.to,
//     inputToken: event.args.inputToken,
//     outputToken: event.args.outputToken,
//     inputAmount: event.args.inputAmount,
//     amountOut: event.args.amountOut,
//     slippage: event.args.slippage,
//     referralCode: event.args.referralCode,
//     chainId: context.network.chainId,
//     contract: event.log.address,
//     blockNumber: Number(event.block.number),
//     timestamp: new Date(Number(event.block.timestamp) * 1000),
//     txnHash: event.transaction.hash,
//   })
// })
