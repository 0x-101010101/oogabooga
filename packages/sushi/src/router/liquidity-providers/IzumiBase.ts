import {
  getLimitOrders,
  getPointDelta,
  getPoolContract,
  getPoolState,
} from 'iziswap-sdk/lib/pool/funcs.js'
import { Address, PublicClient } from 'viem'
import Web3 from 'web3'
import { erc20Abi, pointLensAbi } from '../../abi/index.js'
import { ChainId } from '../../chain/index.js'
import { IzumiFeeAmount, SPACINGS } from '../../config/index.js'
import { Currency, Token, Type } from '../../currency/index.js'
import { computeIzumiPoolAddress } from '../../pool/index.js'
import { IzumiPool, LimitOrder, RToken } from '../../tines/index.js'
import { getCurrencyCombinations } from '../get-currency-combinations.js'
import { IzumiPoolCode, type PoolCode } from '../pool-codes/index.js'
import { LiquidityProvider } from './LiquidityProvider.js'

interface StaticPool {
  address: Address
  token0: Token
  token1: Token
  fee: IzumiFeeAmount
}

interface IPool {
  address: Address
  token0: Token
  token1: Token
  fee: IzumiFeeAmount
  sqrtPriceX96: bigint
  nearestTick: number
  ordersLiquidity: any

  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]
}

export const NUMBER_OF_SURROUNDING_TICKS = 1000 // 10% price impact

const getActiveTick = (pointCurrent: number, feeAmount: IzumiFeeAmount) =>
  typeof pointCurrent === 'number' && feeAmount
    ? Math.floor(pointCurrent / SPACINGS[feeAmount]) * SPACINGS[feeAmount]
    : undefined

const bitmapIndex = (point: number, pointSpacing: number) => {
  return Math.floor(point / pointSpacing / 256)
}

type PoolFilter = { has: (arg: string) => boolean }

export abstract class IzumiBaseProvider extends LiquidityProvider {
  poolsByTrade: Map<string, string[]> = new Map()
  pools: Map<string, PoolCode> = new Map()

  blockListener?: (() => void) | undefined
  unwatchBlockNumber?: () => void

  isInitialized = false
  factory: Record<number, Address> = {}
  initCodeHash: Record<number, string> = {}
  pointLens: Record<number, string> = {}

  constructor(
    chainId: ChainId,
    web3Client: PublicClient,
    factory: Record<number, Address>,
    initCodeHash: Record<number, string>,
    pointLens: Record<number, string>,
    isTest = false,
  ) {
    super(chainId, web3Client, isTest)
    this.factory = factory
    this.initCodeHash = initCodeHash
    this.pointLens = pointLens
    if (
      !(chainId in this.factory) ||
      !(chainId in this.initCodeHash) ||
      !(chainId in pointLens)
    ) {
      throw new Error(
        `${this.getType()} cannot be instantiated for chainid ${chainId}, no factory or initCodeHash`,
      )
    }
  }

  async getLimitsandLiquidities(
    poolAddress: Address,
  ): Promise<[LimitOrder[], LimitOrder[]]> {
    let state
    let pointDelta
    // let liquidityData: { point: any; liquidities: any; }
    const web3: Web3 = new Web3(
      new Web3.providers.HttpProvider('https://artio.rpc.berachain.com/'),
    )
    const poolContract = getPoolContract(poolAddress, web3)
    state = await getPoolState(poolContract)

    pointDelta = await getPointDelta(poolContract)
    const boundaryLeft = -799999
    const boundaryRight = 799999
    let leftPoint
    let rightPoint
    if (
      state.currentPoint > boundaryLeft &&
      state.currentPoint < boundaryRight
    ) {
      // Adjust leftPoint based on the current point
      leftPoint = state.currentPoint - 5000 // Ensure leftPoint doesn't go below boundaryLeft

      // Adjust rightPoint based on the current point
      rightPoint = state.currentPoint + 5000 // Ensure rightPoint doesn't exceed boundaryRight
    } else if (state.currentPoint <= boundaryLeft) {
      // If the current point is less than oƒr equal to boundaryLeft, set leftPoint to boundaryLeft
      leftPoint = boundaryLeft

      // Adjust rightPoint based on the current point
      rightPoint = Math.min(state.currentPoint + 5000, boundaryRight) // Ensure rightPoint doesn't exceed boundaryRight
    } else {
      // If the current point is greater than or equal to boundaryRight, set rightPoint to boundaryRight
      rightPoint = 799999

      // Adjust leftPoint based on the current point
      leftPoint = Math.max(state.currentPoint - 5000, boundaryLeft) // Ensure leftPoint doesn't go below boundaryLeft
    }

    const batchsize = 2000
    // const blockNumber = await web3.eth.getBlockNumber()
    //const liquidityData = await getLiquidities(poolContract, leftPoint, rightPoint, state.currentPoint, pointDelta, state.liquidity, batchsize)

    const orderData = await getLimitOrders(
      poolContract,
      leftPoint,
      rightPoint,
      pointDelta,
      batchsize,
    )

    //   const lPoints = liquidityData.point.map((p: any, index: string | number) => ({
    //   index: p,
    //   DLiquidity: BigInt(liquidityData.liquidities[index].toString()), // Convert JSBI to bigint and access by index
    // }));
    const limitOrdersX: LimitOrder[] = orderData.sellingXPoint.map(
      (p, index) => ({
        index: p,
        sellingToken: BigInt(orderData.sellingX[index]!.toString()),
      }),
    )

    const limitOrdersY: LimitOrder[] = orderData.sellingYPoint.map(
      (p, index) => ({
        index: p,
        sellingToken: BigInt(orderData.sellingY[index]!.toString()),
      }),
    )

    return [limitOrdersX, limitOrdersY]
  }

  async fetchPoolsForToken(
    t0: Token,
    t1: Token,
    excludePools?: Set<string> | PoolFilter,
  ): Promise<void> {
    let staticPools = this.getStaticPools(t0, t1)
    if (excludePools)
      staticPools = staticPools.filter((p) => !excludePools.has(p.address))

    const slot0 = await this.client
      .multicall({
        multicallAddress: this.client.chain?.contracts?.multicall3
          ?.address as Address,
        allowFailure: true,
        contracts: staticPools.map(
          (pool) =>
            ({
              address: pool.address as Address,
              chainId: this.chainId,
              abi: [
                {
                  inputs: [],
                  name: 'state',
                  outputs: [
                    {
                      internalType: 'uint160',
                      name: 'sqrtPrice_96',
                      type: 'uint160',
                    },
                    {
                      internalType: 'int24',
                      name: 'currentPoint',
                      type: 'int24',
                    },
                    {
                      internalType: 'uint16',
                      name: 'observationCurrentIndex',
                      type: 'uint16',
                    },
                    {
                      internalType: 'uint16',
                      name: 'observationQueueLen',
                      type: 'uint16',
                    },
                    {
                      internalType: 'uint16',
                      name: 'observationNextQueueLen',
                      type: 'uint16',
                    },
                    { internalType: 'bool', name: 'locked', type: 'bool' },
                    {
                      internalType: 'uint128',
                      name: 'liquidity',
                      type: 'uint128',
                    },
                    {
                      internalType: 'uint128',
                      name: 'liquidityX',
                      type: 'uint128',
                    },
                  ],
                  stateMutability: 'view',
                  type: 'function',
                },
              ],

              functionName: 'state',
            }) as const,
        ),
      })
      .catch((e) => {
        console.warn(
          `${this.getLogPrefix()} - INIT: multicall failed, message: ${
            e.message
          }`,
        )
        return undefined
      })

    const existingPools: IPool[] = []

    staticPools.forEach((pool, i) => {
      if (slot0 === undefined || !slot0[i]) return
      const sqrtPriceX96 = slot0[i]!.result?.[0]
      const point = slot0[i]!.result?.[1]
      if (!sqrtPriceX96 || sqrtPriceX96 === 0n || typeof point !== 'number')
        return
      const nearestTick = getActiveTick(point, pool.fee)
      if (typeof nearestTick !== 'number') return
      const ordersLiquidity = undefined
      //call Liquidities

      this.getLimitsandLiquidities(pool.address)
        .then(([limitOrdersX, limitOrdersY]) => {
          // Use limitOrdersX and limitOrdersY here

          existingPools.push({
            ...pool,
            sqrtPriceX96,
            nearestTick,
            ordersLiquidity,
            limitOrdersX,
            limitOrdersY,
          })
        })
        .catch((error) => {
          // Handle any errors that occur during the promise execution
          console.error(error)
        })
    })
    if (existingPools.length === 0) return

    const liquidityContracts = this.client.multicall({
      multicallAddress: this.client.chain?.contracts?.multicall3
        ?.address as Address,
      allowFailure: true,
      contracts: existingPools.map(
        (pool) =>
          ({
            chainId: this.chainId,
            address: pool.address as Address,
            abi: [
              {
                inputs: [],
                name: 'liquidity',
                outputs: [
                  { internalType: 'uint128', name: '', type: 'uint128' },
                ],
                stateMutability: 'view',
                type: 'function',
              },
            ],
            functionName: 'liquidity',
          }) as const,
      ),
    })

    const token0Contracts = this.client.multicall({
      multicallAddress: this.client.chain?.contracts?.multicall3
        ?.address as Address,
      allowFailure: true,
      contracts: existingPools.map(
        (pool) =>
          ({
            chainId: this.chainId,
            address: pool.token0.wrapped.address as Address,
            args: [pool.address as Address],
            abi: erc20Abi,
            functionName: 'balanceOf',
          }) as const,
      ),
    })

    const token1Contracts = this.client.multicall({
      multicallAddress: this.client.chain?.contracts?.multicall3
        ?.address as Address,
      allowFailure: true,
      contracts: existingPools.map(
        (pool) =>
          ({
            chainId: this.chainId,
            address: pool.token1.wrapped.address as Address,
            args: [pool.address as Address],
            abi: erc20Abi,
            functionName: 'balanceOf',
          }) as const,
      ),
    })

    const minIndexes = existingPools.map((pool) =>
      bitmapIndex(
        pool.nearestTick - NUMBER_OF_SURROUNDING_TICKS,
        SPACINGS[pool.fee],
      ),
    )
    const maxIndexes = existingPools.map((pool) =>
      bitmapIndex(
        pool.nearestTick + NUMBER_OF_SURROUNDING_TICKS,
        SPACINGS[pool.fee],
      ),
    )

    const wordList = existingPools.flatMap((pool, i) => {
      const minIndex = minIndexes[i]!
      const maxIndex = maxIndexes[i]!

      return Array.from(
        { length: maxIndex - minIndex + 1 },
        (_, i) => minIndex + i,
      ).flatMap((j) => ({
        chainId: this.chainId,
        address: this.pointLens[
          this.chainId as keyof typeof this.pointLens
        ] as Address,
        args: [pool.address, j] as const,
        abi: pointLensAbi,
        functionName: 'getPopulatedPointsInWord' as const,
        index: i,
      }))
    })

    const pointsContracts = this.client.multicall({
      multicallAddress: this.client.chain?.contracts?.multicall3
        ?.address as Address,
      allowFailure: true,
      contracts: wordList,
    })

    const [liquidityResults, token0Balances, token1Balances, pointResults] =
      await Promise.all([
        liquidityContracts,
        token0Contracts,
        token1Contracts,
        pointsContracts,
      ])

    const points: NonNullable<(typeof pointResults)[number]['result']>[] = []
    pointResults.forEach((t, i) => {
      const index = wordList[i]!.index
      points[index] = (points[index] || []).concat(t.result || [])
    })

    const transformedV3Pools: PoolCode[] = []
    existingPools.forEach((pool, i) => {
      if (
        !liquidityResults?.[i] ||
        !token0Balances?.[i]!.result ||
        !token1Balances?.[i]!.result
      )
        return
      const balance0 = token0Balances[i]!.result
      const balance1 = token1Balances[i]!.result
      const liquidity = liquidityResults[i]!.result
      if (
        balance0 === undefined ||
        balance1 === undefined ||
        liquidity === undefined
      )
        return

      const poolTicks = points[i]!.map((point) => ({
        index: point.point,
        DLiquidity: point.liquidityNet,
      })).sort((a, b) => a.index - b.index)

      const lowerUnknownTick =
        minIndexes[i]! * SPACINGS[pool.fee] * 256 - SPACINGS[pool.fee]
      console.assert(
        poolTicks.length === 0 || lowerUnknownTick < poolTicks[0]!.index,
        'Error 236: unexpected min point index',
      )
      poolTicks.unshift({
        index: lowerUnknownTick,
        DLiquidity: 0n,
      })
      const upperUnknownTick = (maxIndexes[i]! + 1) * SPACINGS[pool.fee] * 256
      console.assert(
        poolTicks[poolTicks.length - 1]!.index < upperUnknownTick,
        'Error 244: unexpected max point index',
      )
      poolTicks.push({
        index: upperUnknownTick,
        DLiquidity: 0n,
      })
      //console.log(pool.fee, SPACINGS[pool.fee], pool.activeTick, minIndexes[i], maxIndexes[i], poolTicks)

      const v3Pool = new IzumiPool(
        pool.address,
        pool.token0 as RToken,
        pool.token1 as RToken,
        pool.fee / 1_000_000,
        balance0,
        balance1,
        pool.nearestTick,
        liquidity,
        pool.sqrtPriceX96,
        poolTicks,
        SPACINGS[pool.fee],
        pool.limitOrdersX,
        pool.limitOrdersY,
      )

      const pc = new IzumiPoolCode(
        v3Pool,
        this.getType(),
        this.getPoolProviderName(),
      )
      transformedV3Pools.push(pc)
      this.pools.set(pool.address.toLowerCase(), pc)
    })

    this.poolsByTrade.set(
      this.getTradeId(t0, t1),
      transformedV3Pools.map((pc) => pc.pool.address.toLowerCase()),
    )
  }

  getStaticPools(t1: Token, t2: Token): StaticPool[] {
    const currencyCombinations = getCurrencyCombinations(this.chainId, t1, t2)

    const allCurrencyCombinationsWithAllFees: [Type, Type, IzumiFeeAmount][] =
      currencyCombinations.reduce<[Currency, Currency, IzumiFeeAmount][]>(
        (list, [tokenA, tokenB]) => {
          if (tokenA !== undefined && tokenB !== undefined) {
            return list.concat([
              [tokenA, tokenB, IzumiFeeAmount.LOWEST],
              [tokenA, tokenB, IzumiFeeAmount.LOW],
              [tokenA, tokenB, IzumiFeeAmount.MEDIUM],
              [tokenA, tokenB, IzumiFeeAmount.HIGH],
            ])
          }
          return []
        },
        [],
      )

    const filtered: [Token, Token, IzumiFeeAmount][] = []
    allCurrencyCombinationsWithAllFees.forEach(
      ([currencyA, currencyB, feeAmount]) => {
        if (currencyA && currencyB && feeAmount) {
          const tokenA = currencyA.wrapped
          const tokenB = currencyB.wrapped
          if (tokenA.equals(tokenB)) return
          filtered.push(
            tokenA.sortsBefore(tokenB)
              ? [tokenA, tokenB, feeAmount]
              : [tokenB, tokenA, feeAmount],
          )
        }
      },
    )
    return filtered.map(([currencyA, currencyB, fee]) => ({
      address: computeIzumiPoolAddress({
        factoryAddress:
          this.factory[this.chainId as keyof typeof this.factory]!,
        tokenA: currencyA.wrapped,
        tokenB: currencyB.wrapped,
        fee,
        initCodeHashManualOverride:
          this.initCodeHash[this.chainId as keyof typeof this.initCodeHash],
      }) as Address,
      token0: currencyA,
      token1: currencyB,
      fee,
    }))
  }

  startFetchPoolsData() {
    this.stopFetchPoolsData()
    // this.topPools = new Map()
    this.unwatchBlockNumber = this.client.watchBlockNumber({
      onBlockNumber: (blockNumber) => {
        this.lastUpdateBlock = Number(blockNumber)
        // if (!this.isInitialized) {
        //   this.initialize()
        // } else {
        //   this.updatePools()
        // }
      },
      onError: (error) => {
        console.error(
          `${this.getLogPrefix()} - Error watching block number: ${
            error.message
          }`,
        )
      },
    })
  }

  getCurrentPoolList(): PoolCode[] {
    // const tradeId = this.getTradeId(t0, t1)
    // const poolsByTrade = this.poolsByTrade.get(tradeId) ?? []
    // return poolsByTrade
    //   ? Array.from(this.pools)
    //       .filter(([poolAddress]) => poolsByTrade.includes(poolAddress))
    //       .map(([, p]) => p)
    //   : []
    return Array.from(this.pools.values())
  }

  stopFetchPoolsData() {
    if (this.unwatchBlockNumber) this.unwatchBlockNumber()
    this.blockListener = undefined
  }
}
