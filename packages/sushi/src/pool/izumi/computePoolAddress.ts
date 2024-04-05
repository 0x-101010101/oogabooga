import { defaultAbiCoder } from '@ethersproject/abi'
import { getCreate2Address } from '@ethersproject/address'
import { keccak256 } from '@ethersproject/solidity'
import {
  IzumiChainId,
  IzumiFeeAmount,
  Izumi_INIT_CODE_HASH,
} from '../../config/index.js'
import { Token } from '../../currency/index.js'

/**
 * Computes a pool address
 * @param factoryAddress The Uniswap V3 factory address
 * @param tokenA The first token of the pair, irrespective of sort order
 * @param tokenB The second token of the pair, irrespective of sort order
 * @param fee The fee tier of the pool
 * @param initCodeHashManualOverride Override the init code hash used to compute the pool address if necessary
 * @returns The pool address
 */
export function computeIzumiPoolAddress({
  factoryAddress,
  tokenA,
  tokenB,
  fee,
  initCodeHashManualOverride,
}: {
  factoryAddress: string
  tokenA: Token | string
  tokenB: Token | string
  fee: IzumiFeeAmount
  initCodeHashManualOverride?: string | undefined
}): string {
  if (typeof tokenA !== 'string' && typeof tokenB !== 'string') {
    const [token0, token1] = tokenA.sortsBefore(tokenB)
      ? [tokenA, tokenB]
      : [tokenB, tokenA] // does safety checks
    return getCreate2Address(
      factoryAddress,
      keccak256(
        ['bytes'],
        [
          defaultAbiCoder.encode(
            ['address', 'address', 'uint24'],
            [token0.address, token1.address, fee],
          ),
        ],
      ),
      initCodeHashManualOverride ??
        Izumi_INIT_CODE_HASH[token0.chainId as IzumiChainId],
    )
  }

  // FIXME: We shouldn't even allow sending strings into here, this means we have to assume init code hash is always the same for every chain
  return getCreate2Address(
    factoryAddress,
    keccak256(
      ['bytes'],
      [
        defaultAbiCoder.encode(
          ['address', 'address', 'uint24'],
          [tokenA, tokenB, fee],
        ),
      ],
    ),
    initCodeHashManualOverride ??
      '0xbe0bfe068cdd78cafa3ddd44e214cfa4e412c15d7148e932f8043fe883865e40',
  )
}
