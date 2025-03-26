import { parseAbiItem } from 'viem'

export const BalancerV2EventAbiBase = [
  parseAbiItem(
    `event Swap( bytes32 indexed poolId, address indexed tokenIn, address indexed tokenOut, uint256 amountIn, uint256 amountOut )`,
  ),
  parseAbiItem(
    `event PoolBalanceChanged( bytes32 indexed poolId, address indexed liquidityProvider, address[] tokens, int256[] deltas, uint256[] protocolFeeAmounts )`,
  ),
]

export const BasePoolAbi = [
  parseAbiItem(`event SwapFeePercentageChanged(uint256 swapFeePercentage)`),
]

export const ComposableStablePoolAbi = [
  ...BasePoolAbi,
  // Composable Stable Pool
  parseAbiItem(
    `event AmpUpdateStarted(uint256 startValue, uint256 endValue, uint256 startTime, uint256 endTime)`,
  ),
  parseAbiItem(`event AmpUpdateStopped(uint256 currentValue)`),
  parseAbiItem(
    `event TokenRateCacheUpdated(uint256 indexed tokenIndex, uint256 rate)`,
  ),
]

export const WeightedPoolAbi = [
  ...BasePoolAbi,
  // Weighted Pool
]

export const FxPoolAbi = [
  // Fx Pool
  /*
    IMPORTANT:
    This does not implement the FX pool as a stand alone pool type. 
    It implements it in the context of BalancerV2 usage.
  */

  // emitted by pool
  parseAbiItem(
    'event ParametersSet(uint256 alpha, uint256 beta, uint256 delta, uint256 epsilon, uint256 lambda)',
  ),
  // emitted by oracle's aggregator
]

export const FxAggregatorAbi = [
  parseAbiItem(
    'event AnswerUpdated(int256 indexed current, uint256 indexed roundId, uint256 timestamp)',
  ),
]
