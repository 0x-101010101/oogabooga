import invariant from 'tiny-invariant'
import {
  type Address,
  encodeAbiParameters,
  encodePacked,
  getAddress,
  getContractAddress,
  type Hex,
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

export const computeVelodromePoolAddress = ({
  factoryAddress,
  tokenA,
  tokenB,
  isStable,
  initCodeHashManualOverride,
}: {
  factoryAddress: Address
  tokenA: Token
  tokenB: Token
  isStable: boolean
  initCodeHashManualOverride: Hex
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
        ['address', 'address', 'bool'],
        [token0.address, token1.address, isStable],
      ),
    ),
    bytecodeHash: initCodeHashManualOverride,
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

export function computeUniV3ClonePoolAddress({
  factoryAddress,
  poolImplementation,
  tokenA,
  tokenB,
  tickSpacing,
}: {
  factoryAddress: Address
  poolImplementation: Address
  tokenA: Token
  tokenB: Token
  tickSpacing: number
}): Address {
  const [token0, token1] = tokenA.sortsBefore(tokenB)
    ? [tokenA, tokenB]
    : [tokenB, tokenA] // does safety checks
  const abiParams = parseAbiParameters('address,address,int24')
  const params = encodeAbiParameters(abiParams, [
    token0.address as Address,
    token1.address as Address,
    tickSpacing,
  ])
  return computeCloneDeterministicAddress(
    poolImplementation,
    keccak256(params),
    factoryAddress,
  )
}

/**
 * Computes the address of a clone deployed using @openzeppelin/contracts/proxy/Clones.sol
 * https://github.com/OpenZeppelin/openzeppelin-contracts/blob/release-v3.4/contracts/proxy/Clones.sol
 * Taken from https://github.com/LuKks/predict-deterministic-address
 *
 * @param implementation the address of the master contract
 * @param salt integer or string value of salt
 * @param deployer the address of the factory contract
 */
function computeCloneDeterministicAddress(
  implementation: Address,
  salt: Hex,
  deployer: Address,
) {
  const creationCode =
    `0x3d602d80600a3d3981f3363d3d373d3d3d363d73${implementation.toLowerCase().slice(2)}5af43d82803e903d91602b57fd5bf3` satisfies Hex
  const bytecode = keccak256(creationCode)

  return getAddress(
    `0x${keccak256(
      `0xff${[deployer, salt, bytecode].map((x) => x.toLowerCase().slice(2)).join('')}`,
    ).slice(-40)}`,
  )
}
