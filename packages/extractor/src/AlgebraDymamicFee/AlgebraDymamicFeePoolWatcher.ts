import { EventEmitter } from 'node:events'
import { safeReliableTry, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph/currency'
import { type PoolCode, UniV3PoolCode } from '@oogabooga/graph/router'
import {
  type CLTick,
  STEP_GAS_CONSUMPTION,
  UniV3DirectionalFeesPool,
  UniV3Pool,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import { decodeEventLog, erc20Abi, type Log, zeroAddress } from 'viem'
import { UniV3DirectionalFeesPoolCode } from '../../../graph/src/router/pool-codes/UniV3Pool.js'
import type { Counter } from '../Counter.js'
import type { MultiCallAggregator } from '../MulticallAggregator.js'
import { WordLoadManager } from '../WordLoadManager.js'
import { AlgebraDymamicFeePoolAbi } from './AlgebraDymamicFee.abi.js'
import { AlgebraDymamicFeePoolEventsAbi } from './AlgebraDymamicFeeEvents.js'
import { AlgebraFeePluginAbi } from './AlgebraFeePlugin.abi.js'
import {
  type AlgebraDymamicFeePoolSelfState,
  AlgebraDymamicFeePoolWatcherStatus,
  type AlgebraDynamicFee,
  type FactoryAlgebraDymamicFee,
} from './types.js'

export class AlgebraDymamicFeePoolWatcher extends EventEmitter {
  address: Address
  tickHelperContract: Address
  token0: Token
  token1: Token
  spacing = 1
  latestEventBlockNumber = 0
  plugin?: Address
  /** Defaults to adaptive since most are dexes handle them this way */
  fee: AlgebraDynamicFee = {
    feeType: 'adaptive',
    overrideFee: 0,
    pluginFee: 0,
  }

  factory: FactoryAlgebraDymamicFee
  client: MultiCallAggregator
  wordLoadManager: WordLoadManager
  state?: AlgebraDymamicFeePoolSelfState
  updatePoolStateGuard = false
  busyCounter?: Counter
  private lastPoolCode?: PoolCode
  status: AlgebraDymamicFeePoolWatcherStatus =
    AlgebraDymamicFeePoolWatcherStatus.Nothing

  constructor(
    factory: FactoryAlgebraDymamicFee,
    address: Address,
    tickHelperContract: Address,
    token0: Token,
    token1: Token,
    client: MultiCallAggregator,
    busyCounter?: Counter,
  ) {
    super()
    this.factory = factory
    this.address = address
    this.tickHelperContract = tickHelperContract
    this.token0 = token0
    this.token1 = token1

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
          const {
            blockNumber,
            returnValues: [
              globalState,
              liquidity,
              balance0,
              balance1,
              baseFee,
              plugin,
            ],
          } = await this.client.callSameBlock([
            {
              address: this.address,
              abi: AlgebraDymamicFeePoolAbi,
              functionName: 'globalState',
            },
            {
              address: this.address,
              abi: AlgebraDymamicFeePoolAbi,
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
              address: this.address,
              abi: AlgebraDymamicFeePoolAbi,
              functionName: 'fee',
              args: [],
            },
            {
              address: this.address,
              abi: AlgebraDymamicFeePoolAbi,
              functionName: 'plugin',
              args: [],
            },
          ])
          if (blockNumber < this.latestEventBlockNumber) continue

          const [price, tick] = globalState as [bigint, number, number, number]

          this.state = {
            blockNumber,
            fee: Number(baseFee),
            reserve0: balance0 as bigint,
            reserve1: balance1 as bigint,
            tick: Math.floor(tick / this.spacing) * this.spacing,
            liquidity: liquidity as bigint,
            sqrtPriceX96: price,
          }
          this.plugin = plugin as Address

          if (await this.isSlidingFeePool(this.plugin)) {
            this.updateSlidingFee(this.plugin)
          }

          this._poolWasChanged()

          if (this.getStatus() === AlgebraDymamicFeePoolWatcherStatus.Nothing) {
            this.wordLoadManager.once('ticksChanged', () => {
              if (
                this.getStatus() === AlgebraDymamicFeePoolWatcherStatus.Nothing
              )
                this.setStatus(AlgebraDymamicFeePoolWatcherStatus.Something)
            })
          }
          this.wordLoadManager.once('isUpdated', () => {
            this.setStatus(AlgebraDymamicFeePoolWatcherStatus.All)
            this.emit('isUpdated')
          })
          this.wordLoadManager.onPoolTickChange(this.state.tick, true)
          break
        }
      } catch (e) {
        logger.extractorError(`Alg Pool ${this.address} update failed`, e)
        this.setStatus(AlgebraDymamicFeePoolWatcherStatus.Failed)
      }
      if (this.busyCounter) this.busyCounter.dec()
      this.updatePoolStateGuard = false
    }
  }

  private async isSlidingFeePool(plugin: Address): Promise<boolean> {
    const [, baseFee] = await safeTry(
      this.client.callValue(plugin, AlgebraFeePluginAbi, 's_baseFee'),
    )
    return baseFee !== undefined
  }

  async updateSlidingFee(plugin: Address) {
    const [errBuyFee, resultBuy] = await safeReliableTry(() =>
      this.client.client.simulateContract({
        abi: AlgebraFeePluginAbi,
        address: plugin,
        functionName: 'beforeSwap',
        args: [zeroAddress, zeroAddress, true, 0n, 0n, false, '0x0'],
        account: this.address,
      }),
    )
    if (errBuyFee) return

    const [errSellFee, resultSell] = await safeReliableTry(() =>
      this.client.client.simulateContract({
        abi: AlgebraFeePluginAbi,
        address: plugin,
        functionName: 'beforeSwap',
        args: [zeroAddress, zeroAddress, false, 0n, 0n, false, '0x0'],
        account: this.address,
      }),
    )
    if (errSellFee) return

    const [, sellOverrideFee, sellPluginFee] = resultBuy.result
    const [_, buyOverrideFee, buyPluginFee] = resultSell.result

    this.fee = {
      feeType: 'sliding',
      buyPluginFee: buyPluginFee,
      sellPluginFee: sellPluginFee,
      buyOverrideFee: buyOverrideFee,
      sellOverrideFee: sellOverrideFee,
    }
  }

  processLog(l: Log) {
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
      abi: AlgebraDymamicFeePoolEventsAbi,
      data: l.data,
      topics: l.topics,
    })
    switch (data.eventName) {
      case 'Mint': {
        const { liquidityAmount, amount0, amount1 } = data.args
        const { bottomTick, topTick } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (
            bottomTick !== undefined &&
            topTick !== undefined &&
            liquidityAmount
          ) {
            const tick = this.state.tick
            if (bottomTick <= tick && tick < topTick)
              this.state.liquidity += liquidityAmount
          }
          if (amount1 !== undefined && amount0 !== undefined) {
            this.state.reserve0 += amount0
            this.state.reserve1 += amount1
          }
        }
        if (
          bottomTick !== undefined &&
          topTick !== undefined &&
          liquidityAmount
        ) {
          this.wordLoadManager.addTick(
            l.blockNumber,
            bottomTick,
            liquidityAmount,
          )
          this.wordLoadManager.addTick(l.blockNumber, topTick, -liquidityAmount)
        }
        this._poolWasChanged()
        break
      }
      case 'Burn': {
        const { liquidityAmount } = data.args
        const { bottomTick, topTick } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (
            bottomTick !== undefined &&
            topTick !== undefined &&
            liquidityAmount
          ) {
            const tick = this.state.tick
            if (bottomTick <= tick && tick < topTick)
              this.state.liquidity -= liquidityAmount
          }
        }
        if (
          bottomTick !== undefined &&
          topTick !== undefined &&
          liquidityAmount
        ) {
          this.wordLoadManager.addTick(
            l.blockNumber,
            bottomTick,
            -liquidityAmount,
          )
          this.wordLoadManager.addTick(l.blockNumber, topTick, liquidityAmount)
        }
        if ('pluginFee' in data.args) {
          this.setPluginFee(data.args.pluginFee)
        }
        this._poolWasChanged()
        break
      }
      case 'Collect': {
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
      case 'SwapFee': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          this.setPluginFee(data.args.pluginFee)
          switch (this.fee.feeType) {
            case 'adaptive':
              this.fee.overrideFee = data.args.overrideFee
              break
            case 'sliding':
              if (this.plugin !== undefined) this.updateSlidingFee(this.plugin)
              break
            default:
              throw this.fee satisfies never
          }
        }
        this._poolWasChanged()
        break
      }
      case 'BurnFee': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          this.setPluginFee(data.args.pluginFee)
        }
        this._poolWasChanged()
        break
      }
      case 'Swap': {
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const {
            amount0,
            amount1,
            price: sqrtPriceX96,
            liquidity,
            tick,
          } = data.args
          if ('pluginFee' in data.args) {
            this.setPluginFee(data.args.pluginFee)
          }
          if ('overrideFee' in data.args) {
            switch (this.fee.feeType) {
              case 'adaptive':
                this.fee.overrideFee = data.args.overrideFee
                break
              case 'sliding':
                if (data.args.amount0 > 0 && data.args.amount1 < 0) {
                  this.fee.buyOverrideFee = data.args.overrideFee
                } else {
                  this.fee.sellOverrideFee = data.args.overrideFee
                }
                break
              default:
                throw this.fee satisfies never
            }
          }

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
      case 'Fee': {
        if (this.state !== undefined) {
          const { fee } = data.args
          this.state.fee = fee
        }
        this._poolWasChanged()
        break
      }
      default:
        throw data satisfies never
    }

    return data.eventName
  }

  private setPluginFee(pluginFee: number) {
    switch (this.fee.feeType) {
      case 'adaptive':
        this.fee.pluginFee = pluginFee
        break
      case 'sliding':
        this.fee.buyPluginFee = pluginFee
        this.fee.sellPluginFee = pluginFee
        break
      default:
        throw this.fee satisfies never
    }
  }

  getPoolCode(): PoolCode | undefined {
    if (this.state === undefined) return
    const ticks = this.wordLoadManager.getMaxTickDiapason(this.state.tick)
    if (ticks.length === 0) return

    switch (this.fee.feeType) {
      case 'adaptive': {
        const totalFee =
          Number(
            (this.fee.overrideFee === 0
              ? this.state.fee
              : this.fee.overrideFee) + this.fee.pluginFee,
          ) / 1_000_000
        const v3Pool = new UniV3Pool({
          address: this.address,
          token0: this.token0.toRToken,
          token1: this.token1.toRToken,
          fee: totalFee,
          reserve0: this.state.reserve0,
          reserve1: this.state.reserve1,
          tick: this.state.tick,
          liquidity: this.state.liquidity,
          sqrtPriceX96: this.state.sqrtPriceX96,
          ticks,
          swapGasCostBuy: this.factory.buyGasCost,
          swapGasCostSell: this.factory.sellGasCost,
          stepGasCost: STEP_GAS_CONSUMPTION,
          nearestTick: 0, // Will be calculated in constructor
        })
        this.lastPoolCode = new UniV3PoolCode(v3Pool, this.factory.provider)
        break
      }
      case 'sliding': {
        const buyFee =
          Number(
            (this.fee.buyOverrideFee === 0
              ? this.state.fee
              : this.fee.buyOverrideFee) + this.fee.buyPluginFee,
          ) / 1_000_000
        const sellFee =
          Number(
            (this.fee.sellOverrideFee === 0
              ? this.state.fee
              : this.fee.sellOverrideFee) + this.fee.sellPluginFee,
          ) / 1_000_000
        const pool = new UniV3DirectionalFeesPool({
          address: this.address,
          token0: this.token0.toRToken,
          token1: this.token1.toRToken,
          buyFee,
          sellFee,
          reserve0: this.state.reserve0,
          reserve1: this.state.reserve1,
          tick: this.state.tick,
          liquidity: this.state.liquidity,
          sqrtPriceX96: this.state.sqrtPriceX96,
          ticks,
          swapGasCostBuy: this.factory.buyGasCost,
          swapGasCostSell: this.factory.sellGasCost,
          nearestTick: 0, // Will be calculated in constructor
        })
        this.lastPoolCode = new UniV3DirectionalFeesPoolCode(
          pool,
          this.factory.provider,
        )
        break
      }
      default:
        throw this.fee satisfies never
    }
    return this.lastPoolCode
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

  getStatus(): AlgebraDymamicFeePoolWatcherStatus {
    return this.status
  }

  setStatus(status: AlgebraDymamicFeePoolWatcherStatus) {
    if (status === this.status) return
    this.status = status
    if (
      status === AlgebraDymamicFeePoolWatcherStatus.Failed &&
      this.downloadFinishedPromiseReject
    )
      this.downloadFinishedPromiseReject()
    if (
      status === AlgebraDymamicFeePoolWatcherStatus.All &&
      this.downloadFinishedPromiseResolve
    )
      this.downloadFinishedPromiseResolve()
  }

  downloadFinishedPromise?: Promise<void>
  downloadFinishedPromiseResolve?: () => void
  downloadFinishedPromiseReject?: () => void
  async downloadFinished(): Promise<void> {
    if (this.status === AlgebraDymamicFeePoolWatcherStatus.All)
      return Promise.resolve()
    if (this.status === AlgebraDymamicFeePoolWatcherStatus.Failed)
      return Promise.reject()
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
