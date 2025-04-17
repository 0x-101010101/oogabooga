import { type Address, encodePacked, keccak256, pad } from 'viem'

export enum HoneySwapSlots {
  COLLECTED_FEES = 7,
  LOWER_PEG_OFFSET = 61,
  UPPER_PEG_OFFSET = 62,
}

export function getSlotForHoneySwapFeesMap(address: Address) {
  const slot = BigInt(HoneySwapSlots.COLLECTED_FEES)
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

export function getSlotForHoneySwapLowerPegOffset(address: Address) {
  const slot = BigInt(HoneySwapSlots.LOWER_PEG_OFFSET)
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

export function getSlotForHoneySwapUpperPegOffset(address: Address) {
  const slot = BigInt(HoneySwapSlots.UPPER_PEG_OFFSET)
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}
