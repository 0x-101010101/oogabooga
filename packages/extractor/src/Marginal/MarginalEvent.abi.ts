import { parseAbiItem } from 'viem'

export const MarginalEventAbi = [
  parseAbiItem(
    `event Open(address sender,address indexed owner,uint256 indexed id,uint128 liquidityAfter,uint160 sqrtPriceX96After,uint128 margin)`,
  ),
  parseAbiItem(
    `event Settle(address indexed owner,uint256 indexed id,address recipient,uint128 liquidityAfter,uint160 sqrtPriceX96After,int256 amount0,int256 amount1,uint256 rewards)`,
  ),
  parseAbiItem(
    `event Liquidate(address indexed owner,uint256 indexed id,address recipient,uint128 liquidityAfter,uint160 sqrtPriceX96After,uint256 rewards)`,
  ),
  parseAbiItem(
    `event Swap(address indexed sender,address indexed recipient,int256 amount0,int256 amount1,uint160 sqrtPriceX96,uint128 liquidity,int24 tick)`,
  ),
  parseAbiItem(
    `event Mint(address sender,address indexed owner,uint128 liquidityDelta,uint256 amount0,uint256 amount1)`,
  ),
  parseAbiItem(
    `event Burn(address indexed owner,address recipient,uint128 liquidityDelta,uint256 amount0,uint256 amount1)`,
  ),
]
