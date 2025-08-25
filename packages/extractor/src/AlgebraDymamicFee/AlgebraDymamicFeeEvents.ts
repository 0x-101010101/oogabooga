import { parseAbiItem } from 'abitype'

// For v1.2 & v1.2.1
const AlgebraEventsV1_2AndV1_2_1 = [
  parseAbiItem(
    'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 price, uint128 liquidity, int24 tick, uint24 overrideFee, uint24 pluginFee)',
  ),
  parseAbiItem(
    'event Burn(address indexed owner, int24 indexed bottomTick, int24 indexed topTick, uint128 liquidityAmount, uint256 amount0, uint256 amount1, uint24 pluginFee)',
  ),
]

// For >=v1.2.2, separates fee from burn and swap events
const AlgebraEventsV1_2_2 = [
  parseAbiItem(
    'event Burn(address indexed owner, int24 indexed bottomTick, int24 indexed topTick, uint128 liquidityAmount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 price, uint128 liquidity, int24 tick)',
  ),
  parseAbiItem(
    'event SwapFee(address indexed sender, uint24 overrideFee, uint24 pluginFee)',
  ),
  parseAbiItem('event BurnFee(address indexed owner, uint24 pluginFee)'),
]

export const AlgebraDymamicFeePoolEventsAbi = [
  // Common events
  parseAbiItem(
    'event Mint(address sender, address indexed owner, int24 indexed bottomTick, int24 indexed topTick, uint128 liquidityAmount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Collect(address indexed owner, address recipient, int24 indexed bottomTick, int24 indexed topTick, uint128 amount0, uint128 amount1)',
  ),
  parseAbiItem(
    'event Flash(address indexed sender, address indexed recipient, uint256 amount0, uint256 amount1, uint256 paid0, uint256 paid1)',
  ),
  parseAbiItem('event Fee(uint16 fee)'),
  ...AlgebraEventsV1_2AndV1_2_1,
  ...AlgebraEventsV1_2_2,
]
