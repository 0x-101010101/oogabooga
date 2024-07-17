import { EventEmitter } from 'node:events'

import { logger } from '@oogabooga/utils'
import { type Abi, type Address, parseAbiItem } from 'abitype'
import JSBI from 'jsbi'
import { _1e6 } from 'sushi'
import type { Token } from 'sushi/currency'
import { IzumiPoolCode, LiquidityProviders, type PoolCode } from 'sushi/router'
import { type CLTick, IzumiPool } from 'sushi/tines'
import { type Log, decodeEventLog, erc20Abi } from 'viem'
import type { Counter } from './Counter.js'
import { WordLoadManager } from './IzumiWordLoadManager.js'
import { swapX2Y } from './IzumiX2YSwap.js'
import { swapY2X } from './IzumiY2XSwap.js'
import type { MultiCallAggregator } from './MulticallAggregator.js'

export interface IzumiPoolSelfState {
  blockNumber: number
  reserve0: bigint
  reserve1: bigint
  point: number
  liquidity: bigint
  liquidityX: bigint
  sqrtPriceX96: bigint
}

// const MIN_POINT = -800000
// const MAX_POINT = 800000
export const Pow96 = BigInt('0x1000000000000000000000000')

const slot0Abi: Abi = [
  {
    inputs: [],
    name: 'state',
    outputs: [
      { internalType: 'uint160', name: 'sqrtPrice_96', type: 'uint160' },
      { internalType: 'int24', name: 'currentPoint', type: 'int24' },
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
      { internalType: 'uint128', name: 'liquidity', type: 'uint128' },
      { internalType: 'uint128', name: 'liquidityX', type: 'uint128' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
]

const pointSpacingAbi: Abi = [
  {
    inputs: [],
    name: 'pointDelta',
    outputs: [{ internalType: 'int24', name: '', type: 'int24' }],
    stateMutability: 'view',
    type: 'function',
  },
]

export const IzumiEventsAbi = [
  parseAbiItem(
    'event Mint(address sender, address indexed owner, int24 indexed leftPoint, int24 indexed rightPoint, uint128 liquidity, uint256 amountX, uint256 amountY)',
  ),
  parseAbiItem(
    'event CollectLiquidity(address indexed owner, address recipient, int24 indexed leftPoint, int24 indexed rightPoint, uint256 amountX, uint256 amountY)',
  ),
  parseAbiItem(
    'event Burn(address indexed owner, int24 indexed leftPoint, int24 indexed rightPoint, uint128 liquidity, uint256 amountX, uint256 amountY)',
  ),
  parseAbiItem(
    'event Swap(address indexed tokenX, address indexed tokenY, uint24 indexed fee, bool sellXEarnY, uint256 amountX, uint256 amountY, int24 currentPoint)',
  ),
  parseAbiItem(
    'event Flash(address indexed sender, address indexed recipient, uint256 amountX, uint256 amountY, uint256 paidX, uint256 paidY)',
  ),
  // Limit Order Events
  parseAbiItem(
    'event AddLimitOrder(address indexed owner, uint128 addAmount, uint128 acquireAmount, int24 indexed point, uint128 claimSold, uint128 claimEarn, bool sellXEarnY)',
  ),
  parseAbiItem(
    'event DecLimitOrder(address indexed owner, uint128 decreaseAmount, int24 indexed point, uint128 claimSold, uint128 claimEarn, bool sellXEarnY)',
  ),
  parseAbiItem(
    'event CollectLimitOrder(address indexed owner,address recipient, int24 indexed point,uint128 collectDec, uint128 collectEarn, bool sellXEarnY)',
  ),
]

export enum IzumiPoolWatcherStatus {
  Nothing = 'Nothing',
  Something = 'Something',
  All = 'All',
}

// TODO: more points and priority depending on resources
// TODO: gather statistics how often (blockNumber < this.latestEventBlockNumber)
export class IzumiWatcher extends EventEmitter {
  address: Address
  token0: Token
  token1: Token
  fee: number
  spacing: number
  latestEventBlockNumber = 0

  provider: LiquidityProviders
  client: MultiCallAggregator
  wordLoadManager: WordLoadManager
  state?: IzumiPoolSelfState
  updatePoolStateGuard = false
  busyCounter?: Counter
  private lastPoolCode?: PoolCode

  constructor(
    provider: LiquidityProviders,
    address: Address,
    token0: Token,
    token1: Token,
    fee: number,
    spacing: number,
    client: MultiCallAggregator,
    busyCounter?: Counter,
  ) {
    super()
    this.provider = provider
    this.address = address
    this.token0 = token0
    this.token1 = token1
    this.fee = fee
    this.spacing = spacing

    this.client = client
    this.wordLoadManager = new WordLoadManager(
      address,
      this.spacing,
      client,
      busyCounter,
    )
    this.wordLoadManager.on('pointsChanged', () => {
      this.lastPoolCode = undefined
    })
    this.busyCounter = busyCounter
  }

  async updatePoolState() {
    if (!this.updatePoolStateGuard) {
      this.updatePoolStateGuard = true
      if (this.busyCounter) this.busyCounter.inc()
      try {
        for (;;) {
          const {
            blockNumber,
            returnValues: [state, pointSpacing, reserve0, reserve1],
          } = await this.client.callSameBlock([
            { address: this.address, abi: slot0Abi, functionName: 'state' },
            {
              address: this.address,
              abi: pointSpacingAbi,
              functionName: 'pointDelta',
            },
            {
              address: this.token0.address,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [this.address],
            },
            {
              address: this.token1.address,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [this.address],
            },
          ])
          if (blockNumber < this.latestEventBlockNumber) continue // later events already have came

          if (pointSpacing !== this.spacing)
            throw new Error(
              `Wrong spacing. Expected: ${this.spacing}. Real: ${pointSpacing}`,
            )

          const [sqrtPriceX96, point, , , , , liquidity, liquidityX] =
            state as [
              bigint,
              number,
              unknown,
              unknown,
              unknown,
              unknown,
              bigint,
              bigint,
            ]

          this.state = {
            blockNumber,
            reserve0: reserve0 as bigint,
            reserve1: reserve1 as bigint,
            point: point,
            liquidity: liquidity,
            liquidityX: liquidityX,
            sqrtPriceX96: sqrtPriceX96,
          }

          this.lastPoolCode = undefined
          this.wordLoadManager.onPoolTickChange(
            point,
            {
              blockNumber,
              liquidity,
              point,
            },
            true,
          )
          this.wordLoadManager.once('isUpdated', () => this.emit('isUpdated'))
          break
        }
      } catch (_e) {
        logger.extractorWarning(`Pool ${this.address} update failed ${_e}`)
      }
      if (this.busyCounter) this.busyCounter.dec()
      this.updatePoolStateGuard = false
    }
  }

  async processLog(l: Log): Promise<string> {
    this.latestEventBlockNumber = Math.max(
      this.latestEventBlockNumber,
      Number(l.blockNumber || 0),
    )
    if (l.removed) {
      this.updatePoolState()
      return 'Removed'
    }

    if (l.blockNumber == null) return 'Error!'
    const data = decodeEventLog({
      abi: IzumiEventsAbi,
      data: l.data,
      topics: l.topics,
    })
    switch (data.eventName) {
      case 'Mint': {
        const { liquidity, amountX, amountY, leftPoint, rightPoint } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (
            leftPoint !== undefined &&
            rightPoint !== undefined &&
            liquidity
          ) {
            const point = this.state.point
            if (leftPoint <= point && point < rightPoint)
              this.state.liquidity += liquidity
          }
          if (amountX !== undefined && amountY !== undefined) {
            this.state.reserve0 += amountX
            this.state.reserve1 += amountY
          }
        }
        if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
          this.wordLoadManager.addTick(l.blockNumber, leftPoint, liquidity)
          this.wordLoadManager.addTick(
            l.blockNumber,
            rightPoint,
            -BigInt(liquidity),
          )
        }
        this.lastPoolCode = undefined
        break
      }
      case 'Burn': {
        const { liquidity, leftPoint, rightPoint } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (
            leftPoint !== undefined &&
            rightPoint !== undefined &&
            liquidity
          ) {
            const point = this.state.point
            if (leftPoint <= point && point < rightPoint)
              this.state.liquidity -= liquidity
          }
        }
        if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
          this.wordLoadManager.addTick(
            l.blockNumber,
            leftPoint,
            -BigInt(liquidity),
          )
          this.wordLoadManager.addTick(l.blockNumber, rightPoint, liquidity)
        }
        this.lastPoolCode = undefined
        break
      }
      // case 'Collect':
      case 'CollectLiquidity': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { amountX, amountY } = data.args
          if (amountX !== undefined && amountY !== undefined) {
            this.state.reserve0 -= amountX
            this.state.reserve1 -= amountY
          }
        }
        this.lastPoolCode = undefined
        break
      }
      case 'Flash': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { paidX, paidY } = data.args
          if (paidX !== undefined && paidY !== undefined) {
            this.state.reserve0 += paidX
            this.state.reserve1 += paidY
          }
        }
        this.lastPoolCode = undefined
        break
      }
      case 'Swap': {
        if (this.state === undefined || l.blockNumber <= this.state.blockNumber)
          break

        const { amountX, amountY, sellXEarnY, fee } = data.args

        if (sellXEarnY) {
          const ticks = this.wordLoadManager.getAllTicks()
          const orders = this.wordLoadManager.getAllLimitOrders()
          const finalSt = swapX2Y(
            this.state,
            this.wordLoadManager,
            JSBI.BigInt(l.blockNumber.toString()),
            JSBI.BigInt(amountX.toString()),
            -800000,
            fee,
            this.spacing,
            ticks,
            orders[0],
            orders[1],
          )
          this.state.point = finalSt.point
          this.state.liquidity = finalSt.liquidity
          this.state.liquidityX = finalSt.liquidityX
          this.state.sqrtPriceX96 = finalSt.sqrtPriceX96
          this.state.reserve0 += amountX
          this.state.reserve1 -= amountY
        } else {
          const ticks = this.wordLoadManager.getAllTicks()
          const orders = this.wordLoadManager.getAllLimitOrders()
          const finalSt = swapY2X(
            this.state,
            this.wordLoadManager,
            JSBI.BigInt(l.blockNumber.toString()),
            JSBI.BigInt(amountY.toString()),
            800000,
            fee,
            this.spacing,
            ticks,
            orders[0],
            orders[1],
          )
          this.state.point = finalSt.point
          this.state.liquidity = finalSt.liquidity
          this.state.liquidityX = finalSt.liquidityX
          this.state.sqrtPriceX96 = finalSt.sqrtPriceX96
          this.state.reserve0 -= amountX
          this.state.reserve1 += amountY
        }
        break
      }

      //Cases for the Limit Orders
      case 'AddLimitOrder': {
        const { addAmount, point, sellXEarnY } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          this.wordLoadManager.addLimitOrder(
            l.blockNumber,
            point,
            addAmount,
            sellXEarnY,
          )
        }
        break
      }

      case 'DecLimitOrder': {
        const { decreaseAmount, point, sellXEarnY } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          this.wordLoadManager.addLimitOrder(
            l.blockNumber,
            point,
            -BigInt(decreaseAmount),
            sellXEarnY,
          )
        }
        break
      }
      default:
    }

    return data.eventName
  }

  getPoolCode(): PoolCode | undefined {
    if (this.state === undefined) return

    const points = this.wordLoadManager.getAllTicks()
    if (points.length === 0) return

    const orders = this.wordLoadManager.getAllLimitOrders()

    const izPool = new IzumiPool(
      this.address,
      this.token0.toRToken,
      this.token1.toRToken,
      this.fee,
      this.state.reserve0,
      this.state.reserve1,
      this.state.point,
      this.state.liquidity,
      this.state.liquidityX,
      this.state.sqrtPriceX96,
      points,
      this.spacing,
      orders[0],
      orders[1],
    )

    const pc = new IzumiPoolCode(
      izPool,
      LiquidityProviders.Izumi,
      this.provider,
    )
    this.lastPoolCode = pc
    return pc
  }

  getTicks(): CLTick[] {
    if (this.state === undefined) return []
    return this.wordLoadManager.getAllTicks()
  }

  isStable(): boolean {
    return (
      this.state !== undefined && !this.wordLoadManager.downloadCycleIsStarted
    )
  }

  getStatus(): IzumiPoolWatcherStatus {
    if (this.state === undefined) return IzumiPoolWatcherStatus.Nothing
    if (!this.wordLoadManager.downloadCycleIsStarted)
      return IzumiPoolWatcherStatus.All
    if (this.wordLoadManager.hasSomeTicksAround(this.state.point))
      return IzumiPoolWatcherStatus.Something
    return IzumiPoolWatcherStatus.Nothing
  }

  statusPromise?: Promise<void>
  async statusAll(): Promise<void> {
    if (
      this.state !== undefined &&
      !this.wordLoadManager.downloadCycleIsStarted
    )
      return Promise.resolve()
    if (this.statusPromise !== undefined) return this.statusPromise
    this.statusPromise = new Promise((resolve) => {
      this.wordLoadManager.once('isUpdated', () => resolve())
    })
    await this.statusPromise
    this.statusPromise = undefined
  }
}
