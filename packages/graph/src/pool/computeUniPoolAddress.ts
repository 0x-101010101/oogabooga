import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  encodeAbiParameters,
  encodePacked,
  getContractAddress,
  keccak256,
  parseAbiParameters,
} from 'viem'
import type { Token } from '../currency'

/**
 * Computes a pair address
 * @param factoryAddress The Uniswap V2 factory address
 * @param tokenA The first token of the pair, irrespective of sort order
 * @param tokenB The second token of the pair, irrespective of sort order
 * @param initCodeHashManualOverride Override the init code hash used to compute the pool address if necessary
 * @returns The pair address
 */
export const computeSushiSwapV2PoolAddress = ({
  factoryAddress,
  tokenA,
  tokenB,
  initCodeHashManualOverride,
}: {
  factoryAddress: string
  tokenA: Token
  tokenB: Token
  initCodeHashManualOverride: string
}): Address => {
  const [token0, token1] = tokenA.sortsBefore(tokenB)
    ? [tokenA, tokenB]
    : [tokenB, tokenA] // does safety checks
  invariant(token0.chainId === token1.chainId, 'CHAIN_ID')
  return getContractAddress({
    from: factoryAddress as Address,
    opcode: 'CREATE2',
    salt: keccak256(
      encodePacked(
        ['address', 'address'],
        [token0.address as Address, token1.address as Address],
      ),
    ),
    bytecodeHash: initCodeHashManualOverride as Hex,
  })
}

/**
 * The default factory enabled fee amounts, denominated in hundredths of bips.
 */

export enum SushiSwapV3FeeAmount {
  /** 0.01% */
  LOWEST = 100,
  /** 0.1% */
  LOW = 500,
  /** 0.3% */
  MEDIUM = 3000,
  /** 1% */
  HIGH = 10000,
}

/**
 * Computes a pool address
 * @param factoryAddress The Uniswap V3 factory address
 * @param tokenA The first token of the pair, irrespective of sort order
 * @param tokenB The second token of the pair, irrespective of sort order
 * @param fee The fee tier of the pool
 * @param initCodeHashManualOverride Override the init code hash used to compute the pool address if necessary
 * @returns The pool address
 */
export function computeSushiSwapV3PoolAddress({
  factoryAddress,
  tokenA,
  tokenB,
  fee,
  initCodeHashManualOverride,
}: {
  factoryAddress: string
  tokenA: Token
  tokenB: Token
  fee: SushiSwapV3FeeAmount
  initCodeHashManualOverride: string
}): Address {
  const [token0, token1] = tokenA.sortsBefore(tokenB)
    ? [tokenA, tokenB]
    : [tokenB, tokenA] // does safety checks
  const abiParams = parseAbiParameters('address,address,uint24')
  const params = encodeAbiParameters(abiParams, [
    token0.address as Address,
    token1.address as Address,
    fee,
  ])
  return getContractAddress({
    from: factoryAddress as Address,
    opcode: 'CREATE2',
    salt: keccak256(params),
    bytecodeHash: initCodeHashManualOverride as Hex,
  })
}
