import { EventEmitter } from 'node:events'
import { Abi, Address, parseAbiItem } from 'abitype'
import { erc20Abi } from 'sushi/abi'
import { Token } from 'sushi/currency'
import { LiquidityProviders, PoolCode, IzumiPoolCode } from 'sushi/router'
import { CLTick, LimitOrder, RToken, IzumiPool } from 'sushi/tines'
import { Log, decodeEventLog } from 'viem'
import { Counter } from './Counter.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { warnLog } from './WarnLog.js'
import { WordLoadManager } from './IzumiWordLoadManager.js'
import { getLimitOrders } from 'iziswap-sdk/lib/pool/funcs.js'

interface IzumiPoolSelfState {
  blockNumber: number
  reserve0: bigint
  reserve1: bigint
  tick: number
  liquidity: bigint
  sqrtPriceX96: bigint
  ordersLiquidity: bigint
  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]

}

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

const tickSpacingAbi: Abi = [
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
   //Add Limit Order Events
  parseAbiItem(
    'event AddLimitOrder(address indexed owner, uint128 addAmount, uint128 acquireAmount, int24 indexed point, uint128 claimSold, uint128 claimEarn, bool sellXEarnY)',
  ),
  parseAbiItem(
    'event DecLimitOrder(address indexed owner, uint128 decreaseAmount, int24 indexed point, uint128 claimSold, uint128 claimEarn, bool sellXEarnY)',
  ),
  parseAbiItem(
    'event CollectLimitOrder(address indexed owner,address recipient, int24 indexed point,uint128 collectDec, uint128 collectEarn, bool sellXEarnY)',
  ),
 

  // parseAbiItem(
  //   'event CollectProtocol(address indexed sender, address indexed recipient, uint128 amount0, uint128 amount1)',
  // ),
]

export enum IzumiPoolWatcherStatus {
  Nothing = 'Nothing',
  Something = 'Something',
  All = 'All',
}

// TODO: more ticks and priority depending on resources
// TODO: gather statistics how often (blockNumber < this.latestEventBlockNumber)
export class IzumiWatcher extends EventEmitter {
  address: Address
  tickHelperContract: Address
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
    tickHelperContract: Address,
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
    this.tickHelperContract = tickHelperContract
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
    this.wordLoadManager.on('ticksChanged', () => {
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
            returnValues: [State, tickSpacing, balance0, balance1],
          } = await this.client.callSameBlock([
            { address: this.address, abi: slot0Abi, functionName: 'state' },
            {
              address: this.address,
              abi: tickSpacingAbi,
              functionName: 'pointDelta',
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
          ])
          if (blockNumber < this.latestEventBlockNumber) continue // later events already have came

          if (tickSpacing !== this.spacing)
            throw new Error(
              `Wrong spacing. Expected: ${this.spacing}. Real: ${tickSpacing}`,
            )

          const [sqrtPriceX96, tick, , , , , liquidity,ordersLiquidity,limitOrdersX, limitOrdersY  ] = State as [
            bigint,
            number,
            unknown,
            unknown,
            unknown,
            unknown,
            bigint,
            bigint,
            LimitOrder[],
            LimitOrder[]
          ]
          this.state = {
            blockNumber,
            reserve0: balance0 as bigint,
            reserve1: balance1 as bigint,
            tick: Math.floor(tick / this.spacing) * this.spacing,
            liquidity: liquidity as bigint,
            sqrtPriceX96: sqrtPriceX96 as bigint,
            ordersLiquidity: ordersLiquidity as bigint,
            limitOrdersX: limitOrdersX as LimitOrder[],
            limitOrdersY: limitOrdersY as LimitOrder[]
           
          }
          this.lastPoolCode = undefined

          this.wordLoadManager.onPoolTickChange(this.state.tick, true)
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
      abi: IzumiEventsAbi,
      data: l.data,
      topics: l.topics,
    })
    switch (data.eventName) {
      case 'Mint': {
        const { liquidity, amountX, amountY } = data.args
        const { leftPoint, rightPoint } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
            const tick = this.state.tick
            if (leftPoint <= tick && tick < rightPoint)
              this.state.liquidity += liquidity
          }
          if (amountX !== undefined && amountY !== undefined) {
            this.state.reserve0 += amountX
            this.state.reserve1 += amountY
          }
        }
        if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
          this.wordLoadManager.addTick(l.blockNumber, leftPoint, liquidity)
          this.wordLoadManager.addTick(l.blockNumber, rightPoint, -liquidity)
        }
        this.lastPoolCode = undefined
        break
      }
      case 'Burn': {
        const { liquidity } = data.args
        const { leftPoint, rightPoint } = data.args
        if (
          this.state !== undefined &&
          l.blockNumber > this.state.blockNumber
        ) {
          if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
            const tick = this.state.tick
            if (leftPoint <= tick && tick < rightPoint)
              this.state.liquidity -= liquidity
          }
        }
        if (leftPoint !== undefined && rightPoint !== undefined && liquidity) {
          this.wordLoadManager.addTick(l.blockNumber, leftPoint, -liquidity)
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
          const { amountX, amountY, currentPoint } = data.args
          if (amountX !== undefined && amountY !== undefined) {
            this.state.reserve0 += amountX
            this.state.reserve1 += amountY
          }
          //  if (a !== undefined) this.state.sqrtPriceX96 = sqrtPriceX96
          // if (liquidity !== undefined) this.state.liquidity = liquidity
          if (currentPoint !== undefined) {
            this.state.tick = Math.floor(currentPoint / this.spacing) * this.spacing
            this.wordLoadManager.onPoolTickChange(this.state.tick, false)
          }
        }
        this.lastPoolCode = undefined
        break
      }

      //Cases for the Limit Orders

      case 'AddLimitOrder': {
        const { addAmount, acquireAmount, point, claimSold, claimEarn, sellXEarnY } = data.args;
        if (this.state !== undefined && l.blockNumber > this.state.blockNumber) {
              const newLimitOrder = { index: point, sellingToken: BigInt(addAmount) }; // Convert addAmount to BigInt
          if (sellXEarnY) {
            if (this.state.limitOrdersX && this.state.limitOrdersX[point]) {
              // If limitOrdersX at the specified index exists, update the sellingToken
              this.state.limitOrdersX[point].sellingToken += BigInt(addAmount);
            } else {
              // If limitOrdersX at the specified index doesn't exist, create a new one
              this.state.limitOrdersX[point] = newLimitOrder;
            } 
          }
          else {
            if (this.state.limitOrdersY && this.state.limitOrdersY[point]) {
              // If limitOrdersY at the specified index exists, update the sellingToken
              this.state.limitOrdersY[point].sellingToken += BigInt(addAmount);
            } else {
              // If limitOrdersY at the specified index doesn't exist, create a new one
              this.state.limitOrdersY[point] = newLimitOrder;
            }
          }
        }
        break
      }

      case 'DecLimitOrder': {
        const { decreaseAmount, point, claimSold, claimEarn, sellXEarnY } = data.args;
        if (this.state !== undefined && l.blockNumber > this.state.blockNumber) {
          const newLimitOrder = { index: point, sellingToken: BigInt(decreaseAmount) }; // Convert addAmount to BigInt
          if (sellXEarnY) {
              // If limitOrdersX at the specified index exists, update the sellingToken
              this.state.limitOrdersX[point].sellingToken -= BigInt(decreaseAmount);
        }
      
        else {
            // If limitOrdersY at the specified index exists, update the sellingToken
            this.state.limitOrdersY[point].sellingToken -= BigInt(decreaseAmount);
        
          }
        }
        break;
      }

       case 'CollectLimitOrder': {
        const {  point, collectDec, collectEarn, sellXEarnY } = data.args;
        if (this.state !== undefined && l.blockNumber > this.state.blockNumber) {

          //   if (x > 0) {
          //     TokenTransfer.transferToken(tokenX, recipient, x);
          // }
          // if (y > 0) {
          //     TokenTransfer.transferToken(tokenY, recipient, y);
          // }
          //transfers tokens to recepient, so we take away from reserves
          if(sellXEarnY){
            this.state.reserve0-= collectDec
            this.state.reserve1-= collectEarn
          }
          else {
            this.state.reserve0-= collectEarn
            this.state.reserve1-= collectDec
          }

          this.updatePoolStateBasedOnTick(point);
          break;
        }
       }
      // Add a new method to update the pool state based on the tick
   
      default:
    }

    return data.eventName
  }
  //To ensure the pool changes are recorded for the specific point
  private updatePoolStateBasedOnTick(point: number): void {
    if (this.state !== undefined) {
      const tick = Math.floor(point / this.spacing) * this.spacing;
      this.state.tick = tick;
      this.wordLoadManager.onPoolTickChange(tick, true);
    }
  }
 

  


  getPoolCode(): PoolCode | undefined {
    if (this.lastPoolCode) return this.lastPoolCode
    if (this.state === undefined) return
    const ticks = this.wordLoadManager.getMaxTickDiapason(this.state.tick)
    if (ticks.length === 0) return
    const Orders = this.wordLoadManager.getMaxOrderDiapason(this.state.tick)


  //const limitOrders = this.wordLoadManager.getMax

    const v3Pool = new IzumiPool(
      this.address,
      this.token0 as RToken,
      this.token1 as RToken,
      this.fee / 1_000_000,
      this.state.reserve0,
      this.state.reserve1,
      this.state.tick,
      this.state.liquidity,
      this.state.sqrtPriceX96,
      this.state.ordersLiquidity,
      ticks,
      Orders[0],
      Orders[1]
    )
    const pc = new IzumiPoolCode(v3Pool, LiquidityProviders.UniswapV3, this.provider)
    this.lastPoolCode = pc
    return pc
  }

  getTicks(): CLTick[] {
    if (this.state === undefined) return []
    return this.wordLoadManager.getMaxTickDiapason(this.state.tick)
  }
  getLimitOrders():[LimitOrder[],LimitOrder[]]{
    if (this.state === undefined) return [[],[]]
    return this.wordLoadManager.getMaxOrderDiapason(this.state.tick)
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
    if (this.wordLoadManager.hasSomeTicksAround(this.state.tick))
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