import type { Token } from '@oogabooga/graph'
import {
  type Address,
  concatHex,
  encodeAbiParameters,
  encodePacked,
  getAddress,
  type Hex,
  hexToBytes,
  keccak256,
  numberToHex,
  toBytes,
} from 'viem'

export function computeTraderJoeAddress(
  factory: Address,
  implementation: Address,
  tokenA: Token,
  tokenB: Token,
  binStep: number, // uint16
) {
  const [tokenX, tokenY] = tokenA.sortsBefore(tokenB)
    ? [tokenA, tokenB]
    : [tokenB, tokenA]

  const salt: Hex = keccak256(
    encodeAbiParameters(
      [{ type: 'address' }, { type: 'address' }, { type: 'uint16' }],
      [tokenX.address, tokenY.address, binStep],
    ),
  )

  const initCodeHash = keccak256(
    buildImmutableCloneInitCode(
      implementation,
      encodePacked(
        ['address', 'address', 'uint16'],
        [tokenX.address, tokenY.address, binStep],
      ),
    ),
  )
  const packed = concatHex(['0xff', factory, salt, initCodeHash])
  return getAddress(`0x${keccak256(packed).slice(26)}`)
}

function buildImmutableCloneInitCode(implementation: Address, data: Hex): Hex {
  const dataBytes = toBytes(data)
  // extraLength = data.length + 2  (per the assembly)
  const extra = dataBytes.length + 2
  if (extra > 0xffca) throw new Error('ImmutableClone: data too big')

  // ---- RUNTIME (matches the opcodes laid out in the assembly comments) ----
  // Includes: copy calldata, push2 <extra>, copy extra from code at offset 0x35,
  // delegatecall to <implementation>, bubble return / revert.
  const runtime = concatHex([
    '0x',
    // ::: copy calldata
    '36',
    '3d',
    '3d',
    '37',
    // ::: keep some values
    '3d',
    '3d',
    '3d',
    '3d',
    '61',
    numberToHex(extra, { size: 2 }).slice(2), // PUSH2 <extra>
    // ::: copy extra data to memory
    '80',
    '60',
    '35',
    '36',
    '39',
    // ::: delegatecall to implementation
    '36',
    '01',
    '3d',
    '73',
    implementation.slice(2), // PUSH20 <implementation>
    '5a',
    'f4',
    // ::: copy return data & branch
    '3d',
    '3d',
    '93',
    '80',
    '3e',
    '60',
    '33',
    '57',
    // ::: revert / return
    'fd',
    '5b',
    'f3',
  ] as unknown as Hex[])

  // ---- CREATION (10 bytes): returns [runtime ++ data ++ be16(extra)] ----
  const runSize = hexToBytes(runtime).length + dataBytes.length + 2 // +2 for be16(extra)
  const creation = concatHex([
    '0x',
    '61',
    numberToHex(runSize, { size: 2 }).slice(2), // PUSH2 runSize
    '3d', // RETURNDATASIZE (0)
    '81', // DUP2
    '60',
    '0a', // PUSH1 0x0a (runtime starts right after these 10 bytes)
    '3d', // RETURNDATASIZE
    '39', // CODECOPY
    'f3', // RETURN
  ] as unknown as Hex[])

  // Append the big-endian 2-byte extraLength (the assembly does `mstore(dataEnd, shl(0xf0, extra))`)
  const extraBE2 = numberToHex(extra, { size: 2 }) // 0xHHHH (big-endian)
  return concatHex([creation, runtime, data, extraBE2])
}
