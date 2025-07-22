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

export function computeRamsesPoolAddress({
  deployer,
  tokenA,
  tokenB,
  tickSpacing,
}: {
  deployer: Address
  tokenA: Token
  tokenB: Token
  tickSpacing: number
}) {
  const [token0, token1] = tokenA.sortsBefore(tokenB)
    ? [tokenA, tokenB]
    : [tokenB, tokenA] // does safety checks
  // Step 1: Calculate the salt exactly as the contract does
  // salt = keccak256(abi.encode(token0, token1, tickSpacing))
  const encodedParams = encodeAbiParameters(
    parseAbiParameters('address, address, int24'),
    [token0.address, token1.address, tickSpacing],
  )

  const salt = keccak256(encodedParams)

  // Step 2: Reconstruct the exact 55-byte bytecode from the assembly
  // Let's break down the assembly operations more carefully:

  // mstore(0x00, 0x638a3f6b0460e01b60005260006000600460006000335af16000600060006000)
  const part1 =
    '0x638a3f6b0460e01b60005260006000600460006000335af16000600060006000'

  // mstore(0x20, shl(72, 0x60003d600060003e6000515af43d600060003e3d6000f3))
  // shl(72, x) means shift left by 72 bits (9 bytes)
  // Original: 0x60003d600060003e6000515af43d600060003e3d6000f3
  // This is 23 bytes, when shifted left by 72 bits (9 bytes), the result fills a 32-byte slot

  // Let me reconstruct this step by step:
  // Original value: 60003d600060003e6000515af43d600060003e3d6000f3
  // Shift left by 72 bits means: 60003d600060003e6000515af43d600060003e3d6000f3000000000000000000
  // But we only need the first 23 bytes for our 55-byte total (32 + 23 = 55)

  const originalPart2 = '60003d600060003e6000515af43d600060003e3d6000f3'
  // The shl(72, ...) operation shifts left by 9 bytes, so we get:
  const part2 = `${originalPart2}000000000000000000` /* Add 9 bytes of zeros*/

  // Now we take exactly what we need for 55 bytes total
  // part1 is 32 bytes, we need 23 more bytes
  const part2Truncated = part2.slice(0, 46) // 23 bytes = 46 hex characters

  // Combine to form the complete 55-byte bytecode
  const bytecode: Hex = `0x${part1.slice(2)}${part2Truncated}`

  // Step 3: Calculate CREATE2 address using viem
  const poolAddress = getContractAddress({
    bytecode,
    from: deployer,
    opcode: 'CREATE2',
    salt,
  })

  return poolAddress
}
