import { Abi, Address } from 'abitype'
import { PoolErrCode, poolInvariant } from 'iziswap-sdk/src/pool/error.js'
import { MultiCallAggregator } from './MulticallAggregator.js'

const poolAbi: Abi = [
  {
    inputs: [
      {
        internalType: 'int24',
        name: 'leftPoint',
        type: 'int24',
      },
      {
        internalType: 'int24',
        name: 'rightPoint',
        type: 'int24',
      },
    ],
    name: 'liquiditySnapshot',
    outputs: [
      {
        internalType: 'int128[]',
        name: 'deltaLiquidities',
        type: 'int128[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'int24',
        name: 'leftPoint',
        type: 'int24',
      },
      {
        internalType: 'int24',
        name: 'rightPoint',
        type: 'int24',
      },
    ],
    name: 'limitOrderSnapshot',
    outputs: [
      {
        components: [
          {
            internalType: 'uint128',
            name: 'sellingX',
            type: 'uint128',
          },
          {
            internalType: 'uint128',
            name: 'earnY',
            type: 'uint128',
          },
          {
            internalType: 'uint256',
            name: 'accEarnY',
            type: 'uint256',
          },
          {
            internalType: 'uint128',
            name: 'sellingY',
            type: 'uint128',
          },
          {
            internalType: 'uint128',
            name: 'earnX',
            type: 'uint128',
          },
          {
            internalType: 'uint256',
            name: 'accEarnX',
            type: 'uint256',
          },
        ],
        internalType: 'struct IiZiSwapPool.LimitOrderStruct[]',
        name: 'limitOrders',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
]

const getRawDeltaLiquidities = async (
  client: MultiCallAggregator,
  contractAddress: Address,
  leftPoint: number,
  rightPoint: number,
  pointDelta: number,
): Promise<{ deltaLiquidities: bigint[]; point: number[] }> => {
  const leftPointRoundDown = pointDeltaRoundingDown(leftPoint, pointDelta)
  const rightPointRoundUp = pointDeltaRoundingUp(rightPoint, pointDelta)

  const MIN_POINT = -800000
  const MAX_POINT = 800000
  // check on the natural boundaries
  leftPoint = Math.max(leftPointRoundDown, MIN_POINT)
  rightPoint = Math.min(rightPointRoundUp, MAX_POINT)
  // check on the non-natural boundaries
  leftPoint = Math.min(leftPoint, MAX_POINT - pointDelta)
  rightPoint = Math.max(rightPoint, MIN_POINT + pointDelta)
  console.log('leftPoint ', leftPoint, ' rightPoint ', rightPoint)
  const {
    _blockNumber,
    returnValues: [rawDeltaLiquidities],
  } = await client.callSameBlock([
    {
      address: contractAddress,
      abi: poolAbi,
      functionName: 'liquiditySnapshot',
      args: [leftPoint, rightPoint],
    },
  ])

  const deltaLiquidities = [] as bigint[]
  const point = [] as number[]

  const rawDLiquidities = rawDeltaLiquidities as any[]
  for (const i in rawDLiquidities) {
    const idx = Number(i)
    const liquidityStr = rawDLiquidities[idx].toString()
    if (liquidityStr !== '0') {
      deltaLiquidities.push(BigInt(liquidityStr))
      point.push(leftPointRoundDown + Number(idx * pointDelta))
    }
  }

  return { deltaLiquidities, point }
}

export const getLiquidities = async (
  client: MultiCallAggregator,
  poolAddress: Address,
  leftPoint: number,
  rightPoint: number,
  targetPoint: number,
  pointDelta: number,
  targetLiquidity: string,
  batchSize: number,
): Promise<{ liquidities: bigint[]; point: number[] }> => {
  poolInvariant(
    leftPoint <= targetPoint,
    PoolErrCode.LEFTPT_GREATER_THAN_CURRENTPT_ERROR,
  )
  poolInvariant(
    rightPoint >= targetPoint,
    PoolErrCode.RIGHTPT_LESS_THAN_CURRENTPT_ERROR,
  )

  const leftPointRoundDown = pointDeltaRoundingDown(leftPoint, pointDelta)
  const rightPointRoundUp =
    pointDeltaRoundingUp(rightPoint, pointDelta) + pointDelta
  const realRightRoundUp = rightPointRoundUp - pointDelta

  const batchSizeRoundingDown = Math.max(
    pointDeltaRoundingDown(batchSize, pointDelta),
    pointDelta,
  )

  const ZERO = BigInt(0)
  let preSum = ZERO

  const allLiquidities = [preSum] as bigint[]
  const allPoint = [leftPointRoundDown] as number[]

  for (
    let i = leftPointRoundDown;
    i < rightPointRoundUp;
    i += batchSizeRoundingDown
  ) {
    const start = i
    const end = Math.min(start + batchSizeRoundingDown, rightPointRoundUp)
    const { deltaLiquidities, point } = await getRawDeltaLiquidities(
      client,
      poolAddress,
      start,
      end,
      pointDelta,
    )

    for (let idx = 0; idx < deltaLiquidities.length; idx++) {
      if (point[idx] > leftPointRoundDown) {
        preSum = preSum + deltaLiquidities[idx]
        allLiquidities.push(preSum)
        allPoint.push(point[idx])
      }
    }
  }

  if (allPoint[allPoint.length - 1] < realRightRoundUp) {
    allPoint.push(realRightRoundUp)
    allLiquidities.push(preSum)
  }

  const currentLiquidity = BigInt(targetLiquidity)
  let currentDeltaLiquidity = BigInt(0)

  for (let i = 0; i < allPoint.length; i++) {
    if (
      allPoint[i] <= targetPoint &&
      (i + 1 === allPoint.length || allPoint[i + 1] > targetPoint)
    ) {
      currentDeltaLiquidity = currentLiquidity - allLiquidities[i]
    }
  }

  for (let i = 0; i < allPoint.length; i++) {
    allLiquidities[i] = allLiquidities[i] + currentDeltaLiquidity
  }

  return { liquidities: allLiquidities, point: allPoint }
}

export const getLimitOrders = async (
  client: MultiCallAggregator,
  poolAddress: Address,
  leftPoint: number,
  rightPoint: number,
  pointDelta: number,
  batchSize: number,
): Promise<{
  sellingX: bigint[]
  sellingXPoint: number[]
  sellingY: bigint[]
  sellingYPoint: number[]
}> => {
  const leftPointRoundDown = pointDeltaRoundingDown(leftPoint, pointDelta)
  const rightPointRoundUp =
    pointDeltaRoundingUp(rightPoint, pointDelta) + pointDelta
  const realRightRoundUp = rightPointRoundUp - pointDelta
  const batchSizeRoundingDown = Math.max(
    pointDeltaRoundingDown(batchSize, pointDelta),
    pointDelta,
  )

  const sellingX = [] as bigint[]
  const sellingY = [] as bigint[]
  const sellingXPoint = [] as number[]
  const sellingYPoint = [] as number[]

  for (
    let i = leftPointRoundDown;
    i < rightPointRoundUp;
    i += batchSizeRoundingDown
  ) {
    const start = i
    const end = Math.min(start + batchSizeRoundingDown, rightPointRoundUp)

    const MIN_POINT = -800000
    const MAX_POINT = 800000
    //
    // check on the natural boundaries
    leftPoint = Math.max(start, MIN_POINT)
    rightPoint = Math.min(end, MAX_POINT)
    // check on the non-natural boundaries
    leftPoint = Math.min(leftPoint, MAX_POINT - pointDelta)
    rightPoint = Math.max(rightPoint, MIN_POINT + pointDelta)

    const {
      _blockNumber,
      returnValues: [rawData],
    } = await client.callSameBlock([
      {
        address: poolAddress,
        abi: poolAbi,
        functionName: 'limitOrderSnapshot',
        args: [leftPoint, rightPoint],
      },
    ])

    const data = rawData as any[]
    for (let j = 0; j < data.length; j++) {
      const sellingXStr = data[j].sellingX.toString()
      const sellingYStr = data[j].sellingY.toString()

      if (sellingYStr !== '0' || (i === leftPointRoundDown && j === 0)) {
        sellingY.push(BigInt(sellingYStr))
        sellingYPoint.push(start + j * pointDelta)
      }
      if (sellingXStr !== '0') {
        sellingX.push(BigInt(sellingXStr))
        sellingXPoint.push(start + j * pointDelta)
      }
    }
  }

  if (sellingXPoint[sellingXPoint.length - 1] < realRightRoundUp) {
    sellingX.push(BigInt(0))
    sellingXPoint.push(realRightRoundUp)
  }

  return {
    sellingX,
    sellingXPoint,
    sellingY,
    sellingYPoint,
  }
}

const pointDeltaRoundingUp = (point: number, pointDelta: number): number => {
  let mod = point % pointDelta
  if (mod < 0) {
    mod += pointDelta
  }
  if (mod === 0) {
    return point
  } else {
    return point + pointDelta - mod
  }
}

const pointDeltaRoundingDown = (point: number, pointDelta: number): number => {
  let mod = point % pointDelta
  if (mod < 0) {
    mod += pointDelta
  }
  if (mod === 0) {
    return point
  } else {
    return point - mod
  }
}
