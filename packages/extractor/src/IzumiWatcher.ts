import { EventEmitter } from 'node:events'
import { Abi, Address, parseAbiItem } from 'abitype'
import { getLiquidities, getLimitOrders, getPointDelta, getPoolContract, getPoolState } from 'iziswap-sdk/lib/pool/funcs.js';
import { Token } from 'sushi/currency'
import { LiquidityProviders, PoolCode, IzumiPoolCode } from 'sushi/router'
import { CLTick, LimitOrder, RToken, IzumiPool } from 'sushi/tines'
import { Log, decodeEventLog } from 'viem'
import { Counter } from './Counter.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { warnLog } from './WarnLog.js'
import { WordLoadManager } from './IzumiWordLoadManager.js'
import Web3 from 'web3';
import { slippageAmount } from 'sushi';



interface IzumiPoolSelfState {
  blockNumber: number
  reserve0: bigint
  reserve1: bigint
  point: number
  liquidity: bigint
  sqrtPriceX96: bigint
  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]
  // limitOrdersLiquidity: bigint why don't we track it? need it in IzumiPoolCode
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

// TODO: more points and priority depending on resources
// TODO: gather statistics how often (blockNumber < this.latestEventBlockNumber)
export class IzumiWatcher extends EventEmitter {
  address: Address
  // pointHelperContract: Address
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
    // pointHelperContract: Address,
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
    // this.pointHelperContract = pointHelperContract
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
            returnValues: [State, pointSpacing],
          } = await this.client.callSameBlock([
            { address: this.address, abi: slot0Abi, functionName: 'state' },
            {
              address: this.address,
              abi: pointSpacingAbi,
              functionName: 'pointDelta',
            },
          ])
          if (blockNumber < this.latestEventBlockNumber) continue // later events already have came

          if (pointSpacing !== this.spacing)
            throw new Error(
              `Wrong spacing. Expected: ${this.spacing}. Real: ${pointSpacing}`,
            )

          const [sqrtPriceX96, point, , , , , liquidity,liquidityX  ] = State as [
            bigint,
            number,
            unknown,
            unknown,
            unknown,
            unknown,
            bigint,
            bigint
          ]

      const web3: Web3 = new Web3(new Web3.providers.HttpProvider('https://artio.rpc.berachain.com/')) 
          const poolContract = getPoolContract(this.address,web3 )
          const boundaryLeft = -799999;
          const boundaryRight = 799999;
          let leftPoint: number;
          let rightPoint: number;
         const batchsize = 2000

           // Process the pool only if it's within the desired range
           if (point > boundaryLeft && point < boundaryRight) {
            leftPoint = point - 5000;
            rightPoint = point + 5000;
          } else if (point <= boundaryLeft) {
            leftPoint = boundaryLeft;
            rightPoint = Math.min(point + 5000, boundaryRight);
         
          }
  
          else {
           rightPoint = boundaryRight
           leftPoint = point - 5000;
          }
          const limitOrders =await getLimitOrders(poolContract, leftPoint, rightPoint,  pointSpacing,batchsize)
          const OrdersX: LimitOrder[] = limitOrders.sellingXPoint.map((p: any, index: number) => ({
            index: p, 
            sellingToken: BigInt(limitOrders.sellingX[index].toString()), 
          }));

          const OrdersY: LimitOrder[] = limitOrders.sellingYPoint.map((p: any, index: number) => ({
            index: p, 
            sellingToken: BigInt(limitOrders.sellingY[index].toString()), 
          }));

      // const orders = this.wordLoadManager.getMaxOrderDiapason(point)

          this.state = {
            blockNumber,
            reserve0: liquidityX as bigint,
            reserve1: liquidity - liquidityX as bigint,
            point: point ,
            liquidity: liquidity as bigint,
            sqrtPriceX96: sqrtPriceX96 as bigint,
            limitOrdersX: OrdersX as LimitOrder[],
            limitOrdersY: OrdersY as LimitOrder[]
           
          }
          this.lastPoolCode = undefined
          console.log('limitOrders; ', this.state.limitOrdersX)
          const orderAt800 = this.state.limitOrdersX.findIndex(order => order.index === 800);
          console.log("First Order: ", this.state.limitOrdersX[orderAt800].sellingToken)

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
            const point = this.state.point
            if (leftPoint <= point && point < rightPoint)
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
      // proccessed in WordLoadManager: StartDownloadCycle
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
            this.state.point = Math.floor(currentPoint / this.spacing) * this.spacing
            this.wordLoadManager.onPoolTickChange(this.state.point, false)
          }
        }
        this.lastPoolCode = undefined
        break
      }

      //Cases for the Limit Orders

      case 'AddLimitOrder': {
        const { addAmount, acquireAmount, point, claimSold, claimEarn, sellXEarnY } = data.args;
        if (this.state !== undefined && l.blockNumber > this.state.blockNumber) {
             // const newLimitOrder = { index: point, sellingToken: addAmount }; // Convert addAmount to BigInt
          if (sellXEarnY) {
            const targetIndex = this.state.limitOrdersX.findIndex(order => order.index === point);
            // If the object with the specified index exists in the limitOrdersX array
               if (targetIndex !== -1) {
                this.state.limitOrdersX[targetIndex].sellingToken+=BigInt(addAmount)
               }else {
                const newOrder = { index: point, sellingToken: BigInt(addAmount) };
                this.state.limitOrdersX.push(newOrder);
               }
          
          }
          else {
            const targetIndex = this.state.limitOrdersX.findIndex(order => order.index === point);
            // If the object with the specified index exists in the limitOrdersX array
               if (targetIndex !== -1) {
                this.state.limitOrdersY[targetIndex].sellingToken+=BigInt(addAmount)
               }else {
                const newOrder = { index: point, sellingToken: BigInt(addAmount) };
                this.state.limitOrdersY.push(newOrder);
               }
          }
        }
        break
      }

      case 'DecLimitOrder': {
        const { decreaseAmount, point, claimSold, claimEarn, sellXEarnY } = data.args;
        if (this.state !== undefined && l.blockNumber > this.state.blockNumber) {

          if (sellXEarnY) {

            // Find the index of the object in limitOrdersX where the index matches the provided point
          const targetIndex = this.state.limitOrdersX.findIndex(order => order.index === point);
        // If the object with the specified index exists in the limitOrdersX array
           if (targetIndex !== -1) {
            // Decrease the sellingToken value of the object at the target index
            this.state.limitOrdersX[targetIndex].sellingToken -= BigInt(decreaseAmount);
        }          
        }
      
        else {
            // If limitOrdersY at the specified index exists, update the sellingToken
               // Find the index of the object in limitOrdersX where the index matches the provided point
        const targetIndex = this.state.limitOrdersY.findIndex(order => order.index === point);
        // If the object with the specified index exists in the limitOrdersX array
        if (targetIndex !== -1) {
            // Decrease the sellingToken value of the object at the target index
            this.state.limitOrdersY[targetIndex].sellingToken -= BigInt(decreaseAmount);
        }
        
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
      // Add a new method to update the pool state based on the point
   
      default:
    }

    return data.eventName
  }
  //To ensure the pool changes are recorded for the specific point
  private updatePoolStateBasedOnTick(point: number): void {
    if (this.state !== undefined) {
      const Point = Math.floor(point / this.spacing) * this.spacing;
      this.state.point = Point;
      this.wordLoadManager.onPoolTickChange(point, true);
    }
  }


  getPoolCode(): PoolCode | undefined {
    if (this.lastPoolCode) return this.lastPoolCode
    if (this.state === undefined) return
    const points = this.wordLoadManager.getMaxTickDiapason(this.state.point)
    if (points.length === 0) return
    const Orders = this.wordLoadManager.getMaxOrderDiapason(this.state.point)


  //const limitOrders = this.wordLoadManager.getMax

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
      0n,  // limit orders liquidity
      points,
      Orders[0],
      Orders[1]
    )
  
    const pc = new IzumiPoolCode(v3Pool, LiquidityProviders.Izumi, this.provider)
    this.lastPoolCode = pc
    return pc
  }

  getTicks(): CLTick[] {
    if (this.state === undefined) return []
    return this.wordLoadManager.getMaxTickDiapason(this.state.point)
  }
  getLimitOrders():[LimitOrder[],LimitOrder[]]{
    if (this.state === undefined) return [[],[]]
    return this.wordLoadManager.getMaxOrderDiapason(this.state.point)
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