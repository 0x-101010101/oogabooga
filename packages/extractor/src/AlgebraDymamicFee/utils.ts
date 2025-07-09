import type { Address } from 'abitype'
import { encodeAbiParameters, getAddress, type Hex, keccak256 } from 'viem'

export function getAlgebraDymamicFeePoolAddress(
  PoolDeployerAddress: string,
  tokenA: Address,
  tokenB: Address,
  POOL_INIT_CODE_HASH: Hex,
): Address {
  const [token0, token1] =
    tokenA.toLowerCase() < tokenB.toLowerCase()
      ? [tokenA, tokenB]
      : [tokenB, tokenA]
  const constructorArgumentsEncoded = encodeAbiParameters(
    [
      { name: 'TokenA', type: 'address' },
      { name: 'TokenB', type: 'address' },
    ],
    [token0, token1],
  )
  const create2Inputs = [
    '0xff',
    PoolDeployerAddress,
    keccak256(constructorArgumentsEncoded as Hex),
    POOL_INIT_CODE_HASH,
  ]
  const sanitizedInputs = `0x${create2Inputs
    .map((i) => i.slice(2))
    .join('')}` as Hex
  return getAddress(`0x${keccak256(sanitizedInputs).slice(-40)}`)
}
