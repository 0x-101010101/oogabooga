import { EventEmitter } from 'node:events'
import { logger } from '@oogabooga/core/logger'
import { slot0Abi, slot0KittenSwapV3PoolAbi } from '@oogabooga/graph/abi'
import { ChainId } from '@oogabooga/graph/chain'
import type { Token } from '@oogabooga/graph/currency'
import { UniV3PoolCode } from '@oogabooga/graph/router'
import {
  type CLTick,
  STEP_GAS_CONSUMPTION,
  UniV3Pool,
} from '@oogabooga/graph/tines'
import { type Address, parseAbiItem } from 'abitype'
import { decodeEventLog, erc20Abi, type Log } from 'viem'
import type { Counter } from '../Counter.js'
import type { MultiCallAggregator } from '../MulticallAggregator.js'
import { WordLoadManager } from '../WordLoadManager.js'
import type { FactoryV3 } from './UniV3Extractor.js'
import { UniV3PoolAbi } from './UniV3Pool.abi.js'

interface UniV3PoolSelfState {
  blockNumber: number
  reserve0: bigint
  reserve1: bigint
  tick: number
  liquidity: bigint
  sqrtPriceX96: bigint
  fee: number
}

export const UniV3EventsAbi = [
  parseAbiItem(
    'event Mint(address sender, address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Collect(address indexed owner, address recipient, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount0, uint128 amount1)',
  ),
  parseAbiItem(
    'event Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)',
  ),
  parseAbiItem(
    // For Pancake
    'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint128 protocolFeesToken0, uint128 protocolFeesToken1)',
  ),
  parseAbiItem(
    'event Flash(address indexed sender, address indexed recipient, uint256 amount0, uint256 amount1, uint256 paid0, uint256 paid1)',
  ),
  parseAbiItem(
    'event CollectProtocol(address indexed sender, address indexed recipient, uint128 amount0, uint128 amount1)',
  ),
  // Specific for Ramses
  parseAbiItem('event FeeAdjustment(uint24 oldFee, uint24 newFee)'),
]

enum UniV3PoolWatcherStatus {
  Failed = 'Failed',
  Nothing = 'Nothing',
  Something = 'Something',
  All = 'All',
}

export const UniV3SupportedChainIds = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.BOTANIX,
  ChainId.MONAD,
] as const

export type UniV3SupportedChainIds = (typeof UniV3SupportedChainIds)[number]

// TODO: more ticks and priority depending on resources
// TODO: gather statistics how often (blockNumber < this.latestEventBlockNumber)
// event PoolCodeWasChanged is emitted each time getPoolCode() returns another pool (lastPoolCode changed)
export class UniV3PoolWatcher extends EventEmitter {
  address: Address
  tickHelperContract: Address
  token0: Token
  token1: Token
  spacing: number
  latestEventBlockNumber = 0

  factory: FactoryV3
  client: MultiCallAggregator
  wordLoadManager: WordLoadManager
  state?: UniV3PoolSelfState
  updatePoolStateGuard = false
  busyCounter?: Counter
  private lastPoolCode?: UniV3PoolCode
  status: UniV3PoolWatcherStatus = UniV3PoolWatcherStatus.Nothing

  constructor(
    factory: FactoryV3,
    address: Address,
    tickHelperContract: Address,
    token0: Token,
    token1: Token,
    spacing: number,
    client: MultiCallAggregator,
    busyCounter?: Counter,
  ) {
    super()
    this.factory = factory
    this.address = address
    this.tickHelperContract = tickHelperContract
    this.token0 = token0
    this.token1 = token1
    this.spacing = spacing

    this.client = client
    this.wordLoadManager = new WordLoadManager(
      address,
      this.spacing,
      tickHelperContract,
      client,
      busyCounter,
    )
    this.wordLoadManager.on('ticksChanged', () => {
      this._poolWasChanged()
    })
    this.busyCounter = busyCounter
  }

  async updatePoolState() {
    if (!this.updatePoolStateGuard) {
      this.updatePoolStateGuard = true
      if (this.busyCounter) this.busyCounter.inc()
      try {
        for (;;) {
          const abi = this.factory.useAlternativeSlot0Abi
            ? slot0KittenSwapV3PoolAbi
            : slot0Abi
          const {
            blockNumber,
            returnValues: [
              slot0,
              tickSpacing,
              liquidity,
              balance0,
              balance1,
              fee,
            ],
          } = await this.client.callSameBlock([
            { address: this.address, abi: abi, functionName: 'slot0' },
            {
              address: this.address,
              abi: UniV3PoolAbi,
              functionName: 'tickSpacing',
            },
            {
              address: this.address,
              abi: UniV3PoolAbi,
              functionName: 'liquidity',
            },
            {
              address: this.token0.address as Address,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [this.address],
            },
            {
              address: this.token1.address as Address,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [this.address],
            },
            {
              address: this.address as Address,
              abi: UniV3PoolAbi,
              functionName: 'fee',
              args: [],
            },
          ])
          if (blockNumber < this.latestEventBlockNumber) continue // later events already have came

          if (tickSpacing !== this.spacing)
            throw new Error(
              `Wrong spacing. Expected: ${this.spacing}. Real: ${tickSpacing}`,
            )

          const [sqrtPriceX96, tick] = slot0 as [bigint, number]
          this.state = {
            blockNumber,
            reserve0: balance0 as bigint,
            reserve1: balance1 as bigint,
            tick: Math.floor(tick / this.spacing) * this.spacing,
            liquidity: liquidity as bigint,
            sqrtPriceX96: sqrtPriceX96 as bigint,
            fee: fee as number,
          }
          this._poolWasChanged()

          if (this.getStatus() === UniV3PoolWatcherStatus.Nothing) {
            this.wordLoadManager.once('ticksChanged', () => {
              if (this.getStatus() === UniV3PoolWatcherStatus.Nothing)
                this.setStatus(UniV3PoolWatcherStatus.Something)
            })
          }
          this.wordLoadManager.once('isUpdated', () => {
            this.setStatus(UniV3PoolWatcherStatus.All)
            this.emit('isUpdated')
          })
          this.wordLoadManager.onPoolTickChange(this.state.tick, true)
          break
        }
      } catch (e) {
        logger.extractorError(`V3 Pool ${this.address} update failed`, e)
        this.setStatus(UniV3PoolWatcherStatus.Failed)
      }
      if (this.busyCounter) this.busyCounter.dec()
      this.updatePoolStateGuard = false
    }
  }

  processLog(l: Log): string {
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
      abi: UniV3EventsAbi,
      data: l.data,
      topics: l.topics,
    })
    switch (data.eventName) {
      case 'Mint': {
        const { amount, amount0, amount1 } = data.args
        const { tickLower, tickUpper } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (tickLower !== undefined && tickUpper !== undefined && amount) {
            const tick = this.state.tick
            if (tickLower <= tick && tick < tickUpper)
              this.state.liquidity += amount
          }
          if (amount1 !== undefined && amount0 !== undefined) {
            this.state.reserve0 += amount0
            this.state.reserve1 += amount1
          }
        }
        if (tickLower !== undefined && tickUpper !== undefined && amount) {
          this.wordLoadManager.addTick(l.blockNumber, tickLower, amount)
          this.wordLoadManager.addTick(l.blockNumber, tickUpper, -amount)
        }
        this._poolWasChanged()
        break
      }
      case 'Burn': {
        const { amount } = data.args
        const { tickLower, tickUpper } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (tickLower !== undefined && tickUpper !== undefined && amount) {
            const tick = this.state.tick
            if (tickLower <= tick && tick < tickUpper)
              this.state.liquidity -= amount
          }
        }
        if (tickLower !== undefined && tickUpper !== undefined && amount) {
          this.wordLoadManager.addTick(l.blockNumber, tickLower, -amount)
          this.wordLoadManager.addTick(l.blockNumber, tickUpper, amount)
        }
        this._poolWasChanged()
        break
      }
      case 'Collect':
      case 'CollectProtocol': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { amount0, amount1 } = data.args
          if (amount0 !== undefined && amount1 !== undefined) {
            this.state.reserve0 -= amount0
            this.state.reserve1 -= amount1
          }
        }
        this._poolWasChanged()
        break
      }
      case 'Flash': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { paid0, paid1 } = data.args
          if (paid0 !== undefined && paid1 !== undefined) {
            this.state.reserve0 += paid0
            this.state.reserve1 += paid1
          }
        }
        this._poolWasChanged()
        break
      }
      case 'Swap': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { amount0, amount1, sqrtPriceX96, liquidity, tick } = data.args
          if (amount0 !== undefined && amount1 !== undefined) {
            this.state.reserve0 += amount0
            this.state.reserve1 += amount1
          }
          if (sqrtPriceX96 !== undefined) this.state.sqrtPriceX96 = sqrtPriceX96
          if (liquidity !== undefined) this.state.liquidity = liquidity
          if (tick !== undefined) {
            this.state.tick = Math.floor(tick / this.spacing) * this.spacing
            this.wordLoadManager.onPoolTickChange(this.state.tick, false)
          }
        }
        this._poolWasChanged()
        break
      }
      // Support for fees specific for ramses
      case 'FeeAdjustment': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          this.state.fee = data.args.newFee
        }
        this._poolWasChanged()
        break
      }
      default:
    }

    return data.eventName
  }

  getPoolCode(): UniV3PoolCode | undefined {
    if (this.lastPoolCode) return this.lastPoolCode
    if (this.state === undefined) return
    const ticks = this.wordLoadManager.getMaxTickDiapason(this.state.tick)
    if (ticks.length === 0) return

    const v3Pool = new UniV3Pool({
      address: this.address,
      token0: this.token0.toRToken,
      token1: this.token1.toRToken,
      fee: this.state.fee / 1_000_000,
      reserve0: this.state.reserve0,
      reserve1: this.state.reserve1,
      tick: this.state.tick,
      liquidity: this.state.liquidity,
      sqrtPriceX96: this.state.sqrtPriceX96,
      ticks,
      swapGasCostBuy: this.factory.buyGasCost,
      swapGasCostSell: this.factory.sellGasCost,
      stepGasCost: this.factory.stepGasCost ?? STEP_GAS_CONSUMPTION,
      nearestTick: 0, // Will be calculated in constructor
    })
    const pc = new UniV3PoolCode(v3Pool, this.factory.provider)
    this.lastPoolCode = pc
    return pc
  }

  getTicks(): CLTick[] {
    if (this.state === undefined) return []
    return this.wordLoadManager.getMaxTickDiapason(this.state.tick)
  }

  isStable(): boolean {
    return (
      this.state !== undefined && !this.wordLoadManager.downloadCycleIsStared
    )
  }

  getStatus(): UniV3PoolWatcherStatus {
    return this.status
  }

  setStatus(status: UniV3PoolWatcherStatus) {
    if (status === this.status) return
    this.status = status
    if (
      status === UniV3PoolWatcherStatus.Failed &&
      this.downloadFinishedPromiseReject
    )
      this.downloadFinishedPromiseReject()
    if (
      status === UniV3PoolWatcherStatus.All &&
      this.downloadFinishedPromiseResolve
    )
      this.downloadFinishedPromiseResolve()
  }

  downloadFinishedPromise?: Promise<void>
  downloadFinishedPromiseResolve?: () => void
  downloadFinishedPromiseReject?: () => void
  async downloadFinished(): Promise<void> {
    if (this.status === UniV3PoolWatcherStatus.All) return Promise.resolve()
    if (this.status === UniV3PoolWatcherStatus.Failed) return Promise.reject()
    if (this.downloadFinishedPromise !== undefined)
      return this.downloadFinishedPromise
    this.downloadFinishedPromise = new Promise((resolve, reject) => {
      this.downloadFinishedPromiseResolve = resolve
      this.downloadFinishedPromiseReject = reject
    })
    await this.downloadFinishedPromise
    this.downloadFinishedPromise = undefined
    this.downloadFinishedPromiseResolve = undefined
    this.downloadFinishedPromiseReject = undefined
  }

  private _poolWasChanged() {
    if (this.lastPoolCode !== undefined) {
      this.lastPoolCode = undefined
      this.emit('PoolCodeWasChanged', this)
    }
  }
}
