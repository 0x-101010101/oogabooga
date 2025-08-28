import { type Address, encodePacked, maxUint128, numberToHex, pad } from 'viem'
import { SlotEncoder } from '../src/slot-encoder'

const DEFAULT_USER = '0x009aB009A009Ab009A009aB009a009ab009A009a'
const OB_ROUTER = '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411'

// const client = createPublicClient({
//   chain: hyperEvm,
//   transport: http(),
// })

const deriveSlotsForStHype = (user: Address) => {
  const baseSlot =
    '0xe8b26c30fad74198956032a3533d903385d56dd795af560196f9c78d4af40d00'
  const delegateCheckpointsSlot = 1n

  const checkpointLengthSlot = SlotEncoder.fromHex(baseSlot)
    .incrementSlot(delegateCheckpointsSlot)
    .encodeSlotAddress(user).slot
  const lengthValue = pad(numberToHex(1), { size: 32 })

  const firstCheckpointSlot = SlotEncoder.fromHex(baseSlot)
    .incrementSlot(delegateCheckpointsSlot)
    .encodeSlotAddress(user)
    .keccak().slot
  const checkpointValue = encodePacked(
    ['uint208', 'uint48'],
    [
      maxUint128,
      // Random value works, it is a timestamp
      100000,
    ],
  )

  const allowance = SlotEncoder.fromNumber(3)
    .encodeSlotAddress(user)
    .encodeSlotAddress(OB_ROUTER).slot
  const allowanceValue = pad(numberToHex(maxUint128))

  return {
    checkpointLengthSlot,
    lengthValue,
    firstCheckpointSlot,
    checkpointValue,
    allowance,
    allowanceValue,
  }
}

const deriveSlotsForWStHype = (user: Address) => {
  const allowanceSlot = SlotEncoder.fromNumber(4)
    .encodeSlotAddress(user)
    // Obrouter
    .encodeSlotAddress(OB_ROUTER).slot
  const allowanceValue = pad(numberToHex(maxUint128))

  return { allowanceSlot, allowanceValue }
}

/**
  StHype {
    checkpointLengthSlot: "0x2b3b44d1355335c61fd4f35515d657456b87537df1754884f917a39874726e96",
    lengthValue: "0x0000000000000000000000000000000000000000000000000000000000000001",
    firstCheckpointSlot: "0x0d4abc24ae6d53d8ad7b6c24bc381d97122344d64f19d9222382d1b8332bafcc",
    checkpointValue: "0x00000000000000000000ffffffffffffffffffffffffffffffff0000000186a0",
    allowance: "0xea72ea17ef4e67097093bb68dd3fa272becc3591cf99767ec49101262c1f774c",
    allowanceValue: "0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff",
  }
 */
const stHypeSlots = deriveSlotsForStHype(DEFAULT_USER)
console.log('StHype', stHypeSlots)

/**
  WStHype {
    allowanceSlot: "0xeeb57b05493db92b957eff674cf62fd8c550b3050318b4531bff397a8c9dba39",
    allowanceValue: "0x00000000000000000000000000000000ffffffffffffffffffffffffffffffff",
  }
 */
const wStHypeSlots = deriveSlotsForWStHype(DEFAULT_USER)
console.log('WStHype', wStHypeSlots)
