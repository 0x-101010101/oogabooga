import { ponder } from 'ponder:registry'
import {
  algebraPool,
  BalancerPoolType,
  balancerFactoryPoolCreation,
  balancerPoolToken,
  bondingRedemptionCancellations,
  bondingRedemptionCreations,
  bondingRedemptionFinalizations,
  obRewards,
  obRouterSwap,
  swapFeeQuotes,
  uniV3Pool,
} from 'ponder:schema'
import {
  BalancerV2PoolBaseAbi,
  BalancerV2PoolFactoryBaseAbi,
  BalancerVaultAbi,
  KittenSwapV3FactoryAbi,
} from '@oogabooga/ponder/abis'

ponder.on('OBExecutor:Fee', async ({ event, context }) => {
  await context.db.insert(swapFeeQuotes).values({
    id: event.id,
    fee: event.args.fee,
    quote: event.args.quote,
    bexQuote: event.args.bexQuote,
    kodiakQuote: event.args.kodiakQuote,
    blockNumber: Number(event.block.number),
    chainId: context.chain.id,
    contract: event.log.address,
    logIndex: event.log.logIndex,
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('OBRouterV1:Swap', async ({ event, context }) => {
  await context.db
    .insert(obRouterSwap)
    .values({
      id: event.id,
      sender: event.args.sender,
      origin: event.transaction.from,
      to: event.args.to,
      inputToken: event.args.inputToken,
      outputToken: event.args.outputToken,
      inputAmount: event.args.inputAmount,
      amountOut: event.args.amountOut,
      slippage: event.args.slippage,
      referralCode: event.args.referralCode,
      chainId: context.chain.id,
      logIndex: event.log.logIndex,
      contract: event.log.address,
      blockNumber: Number(event.block.number),
      timestamp: new Date(Number(event.block.timestamp) * 1000),
      txnHash: event.transaction.hash,
    })
    .onConflictDoNothing()
})

ponder.on(
  'ComposableStablePoolFactory:PoolCreated',
  async ({ event, context }) => {
    const vault = await context.client.readContract({
      abi: BalancerV2PoolFactoryBaseAbi,
      functionName: 'getVault',
      address: event.log.address,
    })
    await context.db.insert(balancerFactoryPoolCreation).values({
      id: event.id,
      address: event.args.pool,
      factory: event.log.address,
      vault,
      poolType: BalancerPoolType.ComposableStable,
    })

    const poolId = await context.client.readContract({
      abi: BalancerV2PoolBaseAbi,
      functionName: 'getPoolId',
      address: event.args.pool,
    })

    const [poolTokens] = await context.client.readContract({
      abi: BalancerVaultAbi,
      functionName: 'getPoolTokens',
      args: [poolId],
      address: vault,
    })

    await context.db.insert(balancerPoolToken).values(
      poolTokens.map((address) => ({
        address,
        pool: event.args.pool,
        id: `${poolId}-${address}`,
      })),
    )
  },
)

ponder.on('WeightedPoolFactory:PoolCreated', async ({ event, context }) => {
  const vault = await context.client.readContract({
    abi: BalancerV2PoolFactoryBaseAbi,
    functionName: 'getVault',
    address: event.log.address,
  })

  await context.db.insert(balancerFactoryPoolCreation).values({
    id: event.id,
    address: event.args.pool,
    factory: event.log.address,
    vault,
    poolType: BalancerPoolType.Weighted,
  })

  const poolId = await context.client.readContract({
    abi: BalancerV2PoolBaseAbi,
    functionName: 'getPoolId',
    address: event.args.pool,
  })

  const [poolTokens] = await context.client.readContract({
    abi: BalancerVaultAbi,
    functionName: 'getPoolTokens',
    args: [poolId],
    address: vault,
  })

  await context.db.insert(balancerPoolToken).values(
    poolTokens.map((address) => ({
      address,
      pool: event.args.pool,
      id: `${poolId}-${address}`,
    })),
  )
})

ponder.on('bOOGA:FinalizeRedeem', async ({ event, context }) => {
  await context.db.insert(bondingRedemptionFinalizations).values({
    id: event.id,
    address: event.args.userAddress,
    bOogaAmount: event.args.bOOGAAmount,
    oogaAmount: event.args.OOGAAmount,
    blockNumber: Number(event.block.number),
    contract: event.log.address,
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('bOOGA:Redeem', async ({ event, context }) => {
  await context.db.insert(bondingRedemptionCreations).values({
    id: event.id,
    address: event.args.userAddress,
    duration: event.args.duration,
    bOogaAmount: event.args.bOOGAAmount,
    oogaAmount: event.args.OOGAAmount,
    blockNumber: Number(event.block.number),
    contract: event.log.address,
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('bOOGA:CancelRedeem', async ({ event, context }) => {
  await context.db.insert(bondingRedemptionCancellations).values({
    id: event.id,
    address: event.args.userAddress,
    bOogaAmount: event.args.bOOGAAmount,
    blockNumber: Number(event.block.number),
    contract: event.log.address,
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('OogaRewards:RewardsAddedToPending', async ({ event, context }) => {
  await context.db.insert(obRewards).values({
    id: event.id,
    amount: event.args.amount,
    token: event.args.token,
    timestamp: new Date(Number(event.block.timestamp) * 1000),
    txnHash: event.transaction.hash,
  })
})

ponder.on('KittenSwapV3Factory:PoolCreated', async ({ event, context }) => {
  const fee = await context.client.readContract({
    abi: KittenSwapV3FactoryAbi,
    address: event.log.address,
    functionName: 'getSwapFee',
    args: [event.args.pool],
  })
  await context.db.insert(uniV3Pool).values({
    factory: event.log.address,
    chainId: context.chain.id,
    address: event.args.pool,
    token0: event.args.token0,
    token1: event.args.token1,
    fee: fee, // will find in extractor
    tickSpacing: event.args.tickSpacing,
  })
})

ponder.on('UniV3Factory:PoolCreated', async ({ event, context }) => {
  await context.db.insert(uniV3Pool).values({
    factory: event.log.address,
    chainId: context.chain.id,
    address: event.args.pool,
    token0: event.args.token0,
    token1: event.args.token1,
    fee: event.args.fee,
    tickSpacing: event.args.tickSpacing,
  })
})

ponder.on('AlgebraFactory:Pool', async ({ event, context }) => {
  await context.db.insert(algebraPool).values({
    factory: event.log.address,
    chainId: context.chain.id,
    address: event.args.pool,
    token0: event.args.token0,
    token1: event.args.token1,
  })
})
