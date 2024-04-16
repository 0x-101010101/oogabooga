import { EventEmitter } from 'node:events'
import { Abi, Address, parseAbiItem } from 'abitype'
// import { getLimitOrders, getPoolContract } from 'iziswap-sdk/lib/pool/funcs.js'
import { Token } from 'sushi/currency'
import { IzumiPoolCode, LiquidityProviders, PoolCode } from 'sushi/router'
import { CLTick, IzumiPool, RToken } from 'sushi/tines'
import { Log, decodeEventLog } from 'viem'
// import Web3 from 'web3'
import { Counter } from './Counter.js'
import {
  getLimitOrders,
  pointDeltaRoundingDown,
  pointDeltaRoundingUp,
} from './IzumiLiquidityFunctions.js'
import { WordLoadManager } from './IzumiWordLoadManager.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { warnLog } from './WarnLog.js'

export interface IzumiPoolSelfState {
  blockNumber: number
  reserve0: bigint
  reserve1: bigint
  point: number
  liquidity: bigint
  sqrtPriceX96: bigint
}

const MIN_POINT = -800000
const MAX_POINT = 800000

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

// interface LimitOrderStruct {
//   sellingX: bigint
//   earnY: bigint
//   accEarnY: bigint
//   sellingY: bigint
//   earnX: bigint
//   accEarnX: bigint
// }

// const limitOrderDataAbi: Abi = [
//   {
//     inputs: [
//       { internalType: 'int24', name: 'point', type: 'int24' },
//     ],
//     name: 'limitOrderData',
//     outputs: [
//       { internalType: 'uint128', name: 'sellingX', type: 'uint128' },
//       { internalType: 'uint128', name: 'earnY', type: 'uint128' },
//       {
//         internalType: 'uint256',
//         name: 'accEarnY',
//         type: 'uint256',
//       },
//       {
//         internalType: 'uint256',
//         name: 'legacyAccEarnY',
//         type: 'uint256',
//       },
//       {
//         internalType: 'uint128',
//         name: 'legacyEarnY',
//         type: 'uint128',
//       },
//       {
//         internalType: 'uint128',
//         name: 'sellingY',
//         type: 'uint128',
//       },
//       { internalType: 'uint128', name: 'earnX', type: 'uint128' },
//       {
//         internalType: 'uint128',
//         name: 'legacyEarnX',
//         type: 'uint128',
//       },
//       {
//         internalType: 'uint256',
//         name: 'accEarnX',
//         type: 'uint256',
//       },
//       {
//         internalType: 'uint256',
//         name: 'legacyAccEarnX',
//         type: 'uint256',
//       },
//     ],
//     stateMutability: 'view',
//     type: 'function',
//   },
// ]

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
            _blockNumber,
            returnValues: [State, pointSpacing],
          } = await this.client.callSameBlock([
            { address: this.address, abi: slot0Abi, functionName: 'state' },
            {
              address: this.address,
              abi: pointSpacingAbi,
              functionName: 'pointDelta',
            },
          ])
          if (_blockNumber < this.latestEventBlockNumber) continue // later events already have came

          if (pointSpacing !== this.spacing)
            throw new Error(
              `Wrong spacing. Expected: ${this.spacing}. Real: ${pointSpacing}`,
            )

          const [sqrtPriceX96, point, , , , , liquidity, liquidityX] =
            State as [
              bigint,
              number,
              unknown,
              unknown,
              unknown,
              unknown,
              bigint,
              bigint,
            ]

          const blockNumber = _blockNumber as number
          this.state = {
            blockNumber,
            reserve0: liquidityX as bigint,
            reserve1: (liquidity - liquidityX) as bigint,
            point: point,
            liquidity: liquidity as bigint,
            sqrtPriceX96: sqrtPriceX96 as bigint,
          }
          this.lastPoolCode = undefined
          this.wordLoadManager.updateState(this.state, blockNumber)
          this.wordLoadManager.onPoolTickChange(this.state.point, true)
          this.wordLoadManager.once('isUpdated', () => this.emit('isUpdated'))
          break
        }
      } catch (_e) {
        warnLog(this.client.chainId, `Pool ${this.address} update failed ${_e}`)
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
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          const { sellXEarnY, amountX, amountY, currentPoint } = data.args
          const _amountX = amountX
          const _amountY = amountY
          if (!this.updatePoolStateGuard) {
            this.updatePoolStateGuard = true
            if (this.busyCounter) this.busyCounter.inc()
            try {
              for (;;) {
                let limitOrdersArray
                let blockNumber: number
                let state: any
                if (sellXEarnY) {
                  const preferredLPoint = pointDeltaRoundingDown(
                    this.state.point - 1000,
                    this.spacing,
                  )
                  const preferredRPoint = pointDeltaRoundingUp(
                    this.state.point + 1000,
                    this.spacing,
                  )
                  const leftpoint = Math.max(preferredLPoint, MIN_POINT)
                  const rightpoint = Math.min(preferredRPoint, MAX_POINT)
                  console.log('Points: ', leftpoint, rightpoint)
                  currentPoint
                  const {
                    _blockNumber,
                    returnValues: [State],
                  } = await this.client.callSameBlock([
                    {
                      address: this.address,
                      abi: slot0Abi,
                      functionName: 'state',
                    },
                  ])
                  // if (_blockNumber < this.latestEventBlockNumber) continue // later events already have came

                  limitOrdersArray = await getLimitOrders(
                    this.client,
                    this.address,
                    leftpoint,
                    rightpoint,
                    this.spacing,
                    1000,
                  )
                  console.log('limitOrdersArray:', limitOrdersArray)
                  blockNumber = _blockNumber as number
                  state = State
                } else {
                  const preferredLPoint = this.state.point - 1000
                  const preferredRPoint = this.state.point + 1000
                  const leftpoint = Math.max(preferredLPoint, MIN_POINT)
                  const rightpoint = Math.min(preferredRPoint, MAX_POINT)
                  const {
                    _blockNumber,
                    returnValues: [State],
                  } = await this.client.callSameBlock([
                    {
                      address: this.address,
                      abi: slot0Abi,
                      functionName: 'state',
                    }, // slot0 is state
                  ])

                  limitOrdersArray = await getLimitOrders(
                    this.client,
                    this.address,
                    leftpoint,
                    rightpoint,
                    this.spacing,
                    1000,
                  )
                  console.log('limitOrdersArray:', limitOrdersArray)
                  blockNumber = _blockNumber as number
                  state = State
                }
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
                  reserve0: liquidityX as bigint,
                  reserve1: (liquidity - liquidityX) as bigint,
                  point: point,
                  liquidity: liquidity as bigint,
                  sqrtPriceX96: sqrtPriceX96 as bigint,
                }
                this.lastPoolCode = undefined
                this.wordLoadManager.updateState(this.state, blockNumber)
                if (Array.isArray(limitOrdersArray)) {
                  limitOrdersArray.forEach((limitOrder: any, index: number) => {
                    if (sellXEarnY) {
                      this.wordLoadManager.resetAndSetSpecificLimitOrder(
                        blockNumber as unknown as bigint,
                        currentPoint + this.spacing * index, // point,
                        limitOrder.sellingY,
                        sellXEarnY,
                      )
                    } else {
                      this.wordLoadManager.addLimitOrder(
                        blockNumber as unknown as bigint,
                        this.state!.point + this.spacing * index, // point,
                        limitOrder.sellingX,
                        sellXEarnY,
                      )
                    }
                  })
                }
                this.wordLoadManager.onPoolTickChange(this.state.point, true)
                this.wordLoadManager.once('isUpdated', () =>
                  this.emit('isUpdated'),
                )
                break
              }
            } catch (_e) {
              warnLog(
                this.client.chainId,
                `Pool ${this.address} update failed ${_e}`,
              )
            }
            console.log(this.state)
            if (this.busyCounter) this.busyCounter.dec()
            this.updatePoolStateGuard = false
          }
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
    if (this.lastPoolCode) return this.lastPoolCode
    if (this.state === undefined) return
    const points = this.wordLoadManager.getMaxTickDiapason(this.state.point)
    if (points.length === 0) return
    const orders = this.wordLoadManager.getMaxOrderDiapason(this.state.point)

    const v3Pool = new IzumiPool(
      this.address,
      this.token0 as RToken,
      this.token1 as RToken,
      this.fee,
      this.state.reserve0,
      this.state.reserve1,
      this.state.point,
      this.state.liquidity,
      this.state.sqrtPriceX96,
      points,
      this.spacing,
      orders[0],
      orders[1],
    )

    const pc = new IzumiPoolCode(
      v3Pool,
      LiquidityProviders.Izumi,
      this.provider,
    )
    this.lastPoolCode = pc
    return pc
  }

  getTicks(): CLTick[] {
    if (this.state === undefined) return []
    return this.wordLoadManager.getMaxTickDiapason(this.state.point)
  }

  isStable(): boolean {
    return (
      this.state !== undefined && !this.wordLoadManager.downloadCycleIsStared
    )
  }

  getStatus(): IzumiPoolWatcherStatus {
    if (this.state === undefined) return IzumiPoolWatcherStatus.Nothing
    if (!this.wordLoadManager.downloadCycleIsStared)
      return IzumiPoolWatcherStatus.All
    if (this.wordLoadManager.hasSomeTicksAround(this.state.point))
      return IzumiPoolWatcherStatus.Something
    return IzumiPoolWatcherStatus.Nothing
  }

  statusPromise?: Promise<void>
  async statusAll(): Promise<void> {
    if (this.state !== undefined && !this.wordLoadManager.downloadCycleIsStared)
      return Promise.resolve()
    if (this.statusPromise !== undefined) return this.statusPromise
    this.statusPromise = new Promise((resolve) => {
      this.wordLoadManager.once('isUpdated', () => resolve())
    })
    await this.statusPromise
    this.statusPromise = undefined
  }
}
