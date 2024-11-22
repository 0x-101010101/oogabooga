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
]

export const WeightedPoolAbi = [
  ...BasePoolAbi,
  // Weighted Pool
]
